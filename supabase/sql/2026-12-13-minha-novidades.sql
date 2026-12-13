-- 2026-12-13 · Minha Somos Um: 8 novidades (caminhada, célula, inscrições, escalas, família,
-- oração, presença e convite). Tudo pela mesma função minha_somos_um (link pessoal),
-- sem abrir nenhuma tabela para o público.
-- Pode rodar mais de uma vez.

-- 1. Recados que a pessoa manda pela página (quero me batizar, não vou poder na escala...).
--    Só a liderança lê (aba Hoje do app e e-mail das 7h). O público não lê nem grava direto.
create table if not exists public.minha_recados (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references public.membros (id) on delete cascade,
  tipo text not null check (tipo in ('batismo', 'discipulado', 'membro', 'servir', 'celula', 'escala_falta', 'oracao_respondida')),
  texto text not null default '' check (length(texto) <= 1000),
  criado_em timestamptz not null default now(),
  situacao text not null default 'novo' check (situacao in ('novo', 'resolvido')),
  resolvido_em timestamptz,
  resolvido_por text not null default ''
);
create index if not exists minha_recados_novos on public.minha_recados (situacao, criado_em desc);
alter table public.minha_recados enable row level security;
drop policy if exists "lideranca le recados" on public.minha_recados;
create policy "lideranca le recados" on public.minha_recados for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
revoke all on public.minha_recados from anon;
grant select, insert, update, delete on public.minha_recados to authenticated;

-- Hora "19:00" em minutos (texto fora do padrão vira null, sem erro)
create or replace function public.minha_hora_min(h text) returns int language sql immutable set search_path = '' as $$
  select case when h ~ '^\d{1,2}:\d{2}' then split_part(h, ':', 1)::int * 60 + left(split_part(h, ':', 2), 2)::int end
$$;

-- 2. A página pessoal, agora com tudo
drop function if exists public.minha_somos_um(uuid);
create function public.minha_somos_um(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  m public.membros;
  v jsonb;
  nomes text[];
  tel8 text;
  hoje date := public.presenca_hoje();
  agora_min int := extract(hour from now() at time zone 'America/Sao_Paulo')::int * 60 + extract(minute from now() at time zone 'America/Sao_Paulo')::int;
  escalas json := '[]'::json;
  celula json; inscricoes json; abertos json; familia json; oracoes json; recados json; presenca json;
begin
  select * into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return null; end if;
  tel8 := right(regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g'), 8);
  if length(tel8) < 8 then tel8 := null; end if;

  -- Escalas (com quem serve junto: só o primeiro nome)
  select data into v from public.voluntarios
   where data->>'membro_id' = m.id::text and coalesce((data->>'ativo')::boolean, true) limit 1;
  if v is not null then
    select array_agg(public.minha_norm(x)) into nomes
      from (select v->>'nome' as x union select jsonb_array_elements_text(coalesce(v->'apelidos', '[]'::jsonb))) t;
    select coalesce(json_agg(json_build_object('data', c.data->>'date', 'culto', c.data->>'nome', 'hora', c.data->>'hora', 'funcao', a.key,
             'colegas', (select coalesce(json_agg(distinct split_part(trim(regexp_replace(n2, '^\s*(dc|dca|di[aá]c|pr|pra|pb|presb|ev|miss|ir|irm[aã]o?)\.?\s+', '', 'i')), ' ', 1)), '[]'::json)
                           from jsonb_each(c.data->'assign') a2
                           cross join lateral jsonb_array_elements_text(case when jsonb_typeof(a2.value) = 'array' then a2.value else '[]'::jsonb end) n2
                          where trim(n2) <> '' and not (public.minha_norm(n2) = any (nomes))))
             order by c.data->>'date'), '[]'::json) into escalas
      from public.cultos c
      cross join lateral jsonb_each(case when jsonb_typeof(c.data->'assign') = 'object' then c.data->'assign' else '{}'::jsonb end) a
      cross join lateral jsonb_array_elements_text(case when jsonb_typeof(a.value) = 'array' then a.value else '[]'::jsonb end) n
     where c.data->>'date' ~ '^\d{4}-\d{2}-\d{2}$'
       and (c.data->>'date')::date between hoje and hoje + 60
       and public.minha_norm(n) = any (nomes);
  end if;

  -- Célula (se a pessoa está em alguma)
  select json_build_object('nome', a.nome, 'dia_semana', a.dia_semana, 'horario', a.horario, 'local', a.local, 'lider', a.lider) into celula
    from public.celula_membros cm join public.atividades a on a.id = cm.atividade_id
   where cm.membro_id = m.id and a.ativa and a.tipo = 'celula' limit 1;

  -- Inscrições pelo WhatsApp do cadastro (eventos ainda abertos ou dos últimos 30 dias)
  if tel8 is not null then
    select coalesce(json_agg(json_build_object('evento', e.codigo, 'titulo', e.titulo, 'quando', e.quando, 'local', e.local,
             'pessoas', 1 + jsonb_array_length(i.acompanhantes), 'nome', i.nome, 'pago', i.pago,
             'comprovante', exists (select 1 from public.comprovantes_evento ce where ce.inscricao_id = i.id
                                     or (ce.evento = i.evento and right(regexp_replace(ce.telefone, '\D', '', 'g'), 8) = tel8)))
             order by e.prazo), '[]'::json) into inscricoes
      from public.inscricoes_evento i join public.eventos_inscricao e on e.codigo = i.evento
     where right(regexp_replace(i.telefone, '\D', '', 'g'), 8) = tel8
       and (e.ativo or e.prazo > now() - interval '30 days');
  end if;
  select coalesce(json_agg(json_build_object('evento', e.codigo, 'titulo', e.titulo, 'quando', e.quando, 'prazo', e.prazo) order by e.prazo), '[]'::json) into abertos
    from public.eventos_inscricao e
   where e.ativo and (e.prazo is null or e.prazo > now())
     and (tel8 is null or not exists (select 1 from public.inscricoes_evento i where i.evento = e.codigo
                                        and right(regexp_replace(i.telefone, '\D', '', 'g'), 8) = tel8));

  -- Família: filhos ligados no cadastro (pai ou mãe)
  select coalesce(json_agg(json_build_object('nome', split_part(trim(f.nome), ' ', 1), 'nascimento', f.nascimento, 'token', f.token_link,
             'falta', array_remove(array[case when f.nascimento is null then 'nascimento' end, case when coalesce(f.foto, '') = '' then 'foto' end], null))
             order by f.nascimento nulls last), '[]'::json) into familia
    from public.membros f
   where f.situacao = 'ativo' and f.id <> m.id and (f.pai_id = m.id or f.mae_id = m.id);

  -- Pedidos de oração pelo WhatsApp (só data e situação: o texto não volta, por sigilo)
  if tel8 is not null then
    select coalesce(json_agg(json_build_object('id', o.id, 'criado_em', o.criado_em, 'situacao', o.situacao) order by o.criado_em desc), '[]'::json) into oracoes
      from (select * from public.pedidos_oracao o
             where right(regexp_replace(o.telefone, '\D', '', 'g'), 8) = tel8 and o.situacao <> 'arquivado'
               and o.criado_em > now() - interval '120 days' order by o.criado_em desc limit 3) o;
  end if;

  -- Recados já mandados (para não pedir duas vezes)
  select coalesce(json_agg(json_build_object('tipo', r.tipo, 'texto', r.texto, 'situacao', r.situacao, 'criado_em', r.criado_em)), '[]'::json) into recados
    from public.minha_recados r where r.membro_id = m.id and r.criado_em > now() - interval '60 days';

  -- Presença: só a própria pessoa vê
  select json_build_object(
    'mes', (select count(distinct (p.atividade_id, p.data)) from public.presencas p
             where p.membro_id = m.id and date_trunc('month', p.data) = date_trunc('month', hoje)),
    'semanas', (select coalesce(json_agg(s.tem order by s.ini), '[]'::json) from (
                  select g::date as ini, exists (select 1 from public.presencas p where p.membro_id = m.id
                    and p.data between g::date and g::date + 6) as tem
                    from generate_series(date_trunc('week', hoje)::date - 49, date_trunc('week', hoje)::date, interval '7 days') g) s),
    'hoje', (select json_build_object('atividade', a.nome, 'marcado', exists (select 1 from public.presencas p where p.membro_id = m.id and p.atividade_id = a.id and p.data = hoje))
               from public.atividades a
              where a.ativa and a.tipo = 'culto' and a.dia_semana = extract(dow from hoje)
                and agora_min between public.minha_hora_min(a.horario) - 60 and public.minha_hora_min(a.horario) + 180
              order by a.horario limit 1)
  ) into presenca;

  return json_build_object(
    'nome', trim(m.nome),
    'aniversario', to_char(m.nascimento, 'DD/MM'),
    'voluntario', v is not null,
    'escalas', escalas,
    'falta', array_remove(array[
      case when m.nascimento is null then 'nascimento' end,
      case when m.estado_civil in ('casado', 'uniao_estavel') and m.casamento is null then 'casamento' end,
      case when coalesce(m.endereco, '') = '' or coalesce(m.numero, '') = '' then 'endereco' end,
      case when coalesce(m.foto, '') = '' then 'foto' end,
      case when m.autoriza_imagem_publica is null then 'imagem' end,
      case when coalesce(m.email, '') = '' then 'email' end
    ], null),
    'jornada', json_build_object('aceitou_jesus', m.aceitou_jesus, 'discipulado_inicio', m.discipulado_inicio, 'discipulado_fim', m.discipulado_fim,
      'batizado', coalesce(m.batizado, false), 'data_batismo', m.data_batismo,
      'membro', m.categoria in ('membro', 'obreiro', 'lider', 'pastor'), 'lideranca', m.categoria in ('obreiro', 'lider', 'pastor'), 'menor', m.nascimento > current_date - interval '12 years'),
    'celula', celula,
    'tem_celulas', exists (select 1 from public.atividades a where a.ativa and a.tipo = 'celula'),
    'inscricoes', coalesce(inscricoes, '[]'::json),
    'eventos_abertos', abertos,
    'familia', familia,
    'oracoes', coalesce(oracoes, '[]'::json),
    'recados', recados,
    'presenca', presenca
  );
end $$;
revoke all on function public.minha_somos_um(uuid) from public;
grant execute on function public.minha_somos_um(uuid) to anon, authenticated;

-- 3. Mandar um recado pela página (no máximo um igual por dia)
create or replace function public.minha_recado(p_token uuid, p_tipo text, p_texto text default '', p_oracao uuid default null)
returns json language plpgsql volatile security definer set search_path = '' as $$
declare
  m public.membros;
  v_texto text := left(trim(coalesce(p_texto, '')), 1000);
begin
  select * into m from public.membros x where x.token_link = p_token and x.situacao = 'ativo';
  if m.id is null then return json_build_object('ok', false, 'motivo', 'link'); end if;
  if p_tipo not in ('batismo', 'discipulado', 'membro', 'servir', 'celula', 'escala_falta', 'oracao_respondida') then
    return json_build_object('ok', false, 'motivo', 'tipo');
  end if;
  if exists (select 1 from public.minha_recados r where r.membro_id = m.id and r.tipo = p_tipo and r.texto = v_texto
               and r.criado_em > now() - interval '1 day') then
    return json_build_object('ok', true, 'repetido', true);
  end if;
  if (select count(*) from public.minha_recados r where r.membro_id = m.id and r.criado_em > now() - interval '1 day') >= 10 then
    return json_build_object('ok', false, 'motivo', 'limite');
  end if;
  insert into public.minha_recados (membro_id, tipo, texto) values (m.id, p_tipo, v_texto);
  -- "Deus respondeu": o pedido de oração (do mesmo WhatsApp) passa para Respondido
  if p_tipo = 'oracao_respondida' and p_oracao is not null and length(regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g')) >= 8 then
    update public.pedidos_oracao o set situacao = 'respondido', atualizado_em = now(),
           observacoes = left(trim(o.observacoes || E'\n' || to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM') || ' pela Minha Somos Um: ' || coalesce(nullif(v_texto, ''), 'Deus respondeu!')), 2000)
     where o.id = p_oracao
       and right(regexp_replace(o.telefone, '\D', '', 'g'), 8) = right(regexp_replace(m.telefone, '\D', '', 'g'), 8);
  end if;
  return json_build_object('ok', true);
end $$;
revoke all on function public.minha_recado(uuid, text, text, uuid) from public;
grant execute on function public.minha_recado(uuid, text, text, uuid) to anon, authenticated;

-- 4. "Cheguei no culto": marca presença do próprio membro, só no dia e no horário do culto
--    (de 1 hora antes até 3 horas depois do início)
create or replace function public.minha_checkin(p_token uuid) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  m public.membros;
  a public.atividades;
  v_dia date := public.presenca_hoje();
  v_min int := extract(hour from now() at time zone 'America/Sao_Paulo')::int * 60 + extract(minute from now() at time zone 'America/Sao_Paulo')::int;
begin
  select * into m from public.membros x where x.token_link = p_token and x.situacao = 'ativo';
  if m.id is null then return json_build_object('ok', false, 'motivo', 'link'); end if;
  select * into a from public.atividades x
   where x.ativa and x.tipo = 'culto' and x.dia_semana = extract(dow from v_dia) and v_min between public.minha_hora_min(x.horario) - 60 and public.minha_hora_min(x.horario) + 180
   order by x.horario limit 1;
  if a.id is null then return json_build_object('ok', false, 'motivo', 'horario'); end if;
  insert into public.presencas (atividade_id, data, membro_id, telefone_informado, origem, registrado_por)
    values (a.id, v_dia, m.id, left(regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g'), 15), 'qrcode', 'Minha Somos Um')
    on conflict do nothing;
  return json_build_object('ok', true, 'atividade', a.nome);
end $$;
revoke all on function public.minha_checkin(uuid) from public;
grant execute on function public.minha_checkin(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
