-- Inscrições somem da Minha Somos Um depois do dia do evento (pedido do Anderson, 19/12/2026).
-- Nova coluna "data_evento" (o dia em que o evento acontece). À meia-noite do dia seguinte, o evento
-- sai de "Minhas inscrições" e de "Inscrições abertas". Sem data, vale a regra antiga (30 dias depois do prazo).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

alter table public.eventos_inscricao add column if not exists data_evento date;
update public.eventos_inscricao set data_evento = '2026-12-17' where codigo = 'jantar-2026' and data_evento is null;
update public.eventos_inscricao set data_evento = '2026-12-06' where codigo = 'celula-2026' and data_evento is null;
update public.eventos_inscricao set data_evento = '2026-12-19' where codigo = 'natal-kids-2026' and data_evento is null;

create or replace function public.minha_somos_um(p_token uuid) returns json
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
       and (case when e.data_evento is not null then e.data_evento >= hoje   -- some à meia-noite depois do dia do evento
                 else (e.ativo or e.prazo > now() - interval '30 days') end);
  end if;
  select coalesce(json_agg(json_build_object('evento', e.codigo, 'titulo', e.titulo, 'quando', e.quando, 'prazo', e.prazo) order by e.prazo), '[]'::json) into abertos
    from public.eventos_inscricao e
   where e.ativo and (e.prazo is null or e.prazo > now()) and (e.data_evento is null or e.data_evento >= hoje)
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
