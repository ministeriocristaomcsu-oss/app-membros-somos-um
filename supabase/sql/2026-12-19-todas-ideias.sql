-- 2026-12-19 · Todas as ideias (Anderson: "vamos fazer todas as ideias")
-- 1. Mural da semana + Palavra de domingo + testemunhos (secretaria e Mídia publicam; membro vê na Minha Somos Um)
-- 2. Novos pedidos "Quero...": apresentar filho, conversar com o pastor, visita, testemunho
-- 3. Plano de leitura FRUTIFICAR (1 capítulo por vez, a pessoa marca o que leu)
-- 4. Check-in Kids com código de retirada para os pais
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

-- ============ 1. MURAL ============
create table if not exists public.mural (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'aviso' check (tipo in ('aviso', 'palavra', 'testemunho')),
  titulo text not null check (length(titulo) between 2 and 120),
  texto text not null default '' check (length(texto) <= 3000),
  versiculos text not null default '' check (length(versiculos) <= 300),
  topicos text[] not null default '{}',
  imagem text not null default '',
  link text not null default '' check (link = '' or link ~ '^https://'),
  membro_id uuid references public.membros(id) on delete set null,
  inicio date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  fim date,
  ativo boolean not null default true,
  criado_por text not null default coalesce(auth.jwt()->>'email', ''),
  criado_em timestamptz not null default now()
);
create index if not exists mural_ativos on public.mural (ativo, inicio desc);
alter table public.mural enable row level security;
drop policy if exists "equipe mural" on public.mural;
create policy "equipe mural" on public.mural for all to authenticated
  using ((select public.usuario_autorizado()) or (select public.usuario_midia()))
  with check ((select public.usuario_autorizado()) or (select public.usuario_midia()));
revoke all on public.mural from anon;
grant select, insert, update, delete on public.mural to authenticated;

-- O que os membros veem (sem login): avisos no prazo, a Palavra mais recente e testemunhos (só o primeiro nome)
create or replace function public.mural_publico() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
      'id', x.id, 'tipo', x.tipo, 'titulo', x.titulo, 'texto', x.texto, 'versiculos', x.versiculos, 'topicos', x.topicos,
      'imagem', x.imagem, 'link', x.link, 'inicio', x.inicio, 'fim', x.fim,
      'autor', case when x.tipo = 'testemunho' then (select split_part(trim(m.nome), ' ', 1) from public.membros m where m.id = x.membro_id) end)
    order by (x.tipo = 'palavra') desc, x.inicio desc, x.criado_em desc), '[]'::json)
  from (
    select * from public.mural
     where ativo and inicio <= (now() at time zone 'America/Sao_Paulo')::date
       and (fim is null or fim >= (now() at time zone 'America/Sao_Paulo')::date)
       and (tipo <> 'palavra' or id = (select p.id from public.mural p where p.ativo and p.tipo = 'palavra'
                                         and p.inicio <= (now() at time zone 'America/Sao_Paulo')::date order by p.inicio desc, p.criado_em desc limit 1))
     order by inicio desc limit 20
  ) x;
$$;
revoke all on function public.mural_publico() from public;
grant execute on function public.mural_publico() to anon, authenticated;

-- Fotos/cartazes do mural: pasta pública (são artes para divulgar), até 3 MB, só imagem
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mural', 'mural', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
drop policy if exists "equipe envia mural" on storage.objects;
create policy "equipe envia mural" on storage.objects for insert to authenticated
  with check (bucket_id = 'mural' and ((select public.usuario_autorizado()) or (select public.usuario_midia())));
drop policy if exists "equipe apaga mural" on storage.objects;
create policy "equipe apaga mural" on storage.objects for delete to authenticated
  using (bucket_id = 'mural' and ((select public.usuario_autorizado()) or (select public.usuario_midia())));

-- ============ 2. NOVOS PEDIDOS "QUERO..." ============
alter table public.minha_recados drop constraint if exists minha_recados_tipo_check;
alter table public.minha_recados add constraint minha_recados_tipo_check
  check (tipo = any (array['batismo', 'discipulado', 'membro', 'servir', 'celula', 'escala_falta', 'oracao_respondida', 'acesso',
                           'apresentacao', 'conversa', 'visita', 'testemunho']));

create or replace function public.minha_recado(p_token uuid, p_tipo text, p_texto text default '', p_oracao uuid default null)
returns json language plpgsql volatile security definer set search_path = '' as $$
declare
  m public.membros;
  v_texto text := left(trim(coalesce(p_texto, '')), 1000);
begin
  select * into m from public.membros x where x.token_link = p_token and x.situacao = 'ativo';
  if m.id is null then return json_build_object('ok', false, 'motivo', 'link'); end if;
  if p_tipo not in ('batismo', 'discipulado', 'membro', 'servir', 'celula', 'escala_falta', 'oracao_respondida',
                    'apresentacao', 'conversa', 'visita', 'testemunho') then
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

-- ============ 3. PLANO DE LEITURA ============
-- Cada linha = um capítulo lido (n = posição no plano, 1 a 365). A lista de capítulos fica em leitura.js.
create table if not exists public.leitura_marcas (
  membro_id uuid not null references public.membros(id) on delete cascade,
  n int not null check (n between 1 and 365),
  lido_em date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  primary key (membro_id, n)
);
alter table public.leitura_marcas enable row level security;
drop policy if exists "equipe le leitura" on public.leitura_marcas;
create policy "equipe le leitura" on public.leitura_marcas for select to authenticated using ((select public.usuario_autorizado()));
revoke all on public.leitura_marcas from anon;
grant select on public.leitura_marcas to authenticated;

create or replace function public.minha_leitura(p_token uuid, p_acao text default 'ver') returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id uuid;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_n int;
begin
  select id into v_id from public.membros where token_link = p_token and situacao = 'ativo';
  if v_id is null then return null; end if;
  select coalesce(max(n), 0) into v_n from public.leitura_marcas where membro_id = v_id;
  if p_acao = 'li' and v_n < 365 then
    insert into public.leitura_marcas (membro_id, n) values (v_id, v_n + 1);
  elsif p_acao = 'desfazer' and v_n > 0 then
    delete from public.leitura_marcas where membro_id = v_id and n = v_n and lido_em = v_hoje;
  end if;
  return (select json_build_object('lidos', count(*), 'hoje', count(*) filter (where lido_em = v_hoje),
                                   'dias', coalesce(json_agg(distinct lido_em), '[]'::json))
            from public.leitura_marcas where membro_id = v_id);
end $$;
revoke all on function public.minha_leitura(uuid, text) from public;
grant execute on function public.minha_leitura(uuid, text) to anon, authenticated;

-- ============ 4. CHECK-IN KIDS ============
create table if not exists public.kids_checkin (
  id uuid primary key default gen_random_uuid(),
  crianca_id uuid not null references public.membros(id) on delete cascade,
  responsavel_id uuid not null references public.membros(id) on delete cascade,
  data date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  codigo text not null check (codigo ~ '^\d{4}$'),
  entrada_em timestamptz not null default now(),
  saida_em timestamptz,
  saida_por text not null default '',
  unique (crianca_id, data)
);
alter table public.kids_checkin enable row level security;
drop policy if exists "equipe kids checkin" on public.kids_checkin;
create policy "equipe kids checkin" on public.kids_checkin for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
revoke all on public.kids_checkin from anon;
grant select, insert, update, delete on public.kids_checkin to authenticated;

-- O pai/mãe faz o check-in dos filhos (pelo link pessoal) e recebe o código de retirada
create or replace function public.minha_kids_checkin(p_token uuid, p_filhos uuid[] default null) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  m public.membros;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_codigo text;
begin
  select * into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return json_build_object('ok', false, 'motivo', 'link'); end if;
  select k.codigo into v_codigo from public.kids_checkin k where k.responsavel_id = m.id and k.data = v_hoje and k.saida_em is null limit 1;
  if p_filhos is not null and array_length(p_filhos, 1) > 0 then
    v_codigo := coalesce(v_codigo, lpad((floor(random() * 10000))::int::text, 4, '0'));
    insert into public.kids_checkin (crianca_id, responsavel_id, codigo)
    select f.id, m.id, v_codigo from public.membros f
     where f.token_link = any (p_filhos) and f.situacao = 'ativo' and (f.pai_id = m.id or f.mae_id = m.id)
       and f.nascimento > v_hoje - interval '12 years'
    on conflict (crianca_id, data) do nothing;
  end if;
  return json_build_object('ok', true, 'codigo', (select k.codigo from public.kids_checkin k where k.responsavel_id = m.id and k.data = v_hoje and k.saida_em is null limit 1),
    'criancas', (select coalesce(json_agg(json_build_object('token', f.token_link, 'nome', split_part(trim(f.nome), ' ', 1),
                   'entrou', k.id is not null and k.saida_em is null, 'saiu', k.saida_em is not null) order by f.nascimento desc), '[]'::json)
                 from public.membros f
                 left join public.kids_checkin k on k.crianca_id = f.id and k.data = v_hoje
                 where f.situacao = 'ativo' and (f.pai_id = m.id or f.mae_id = m.id) and f.nascimento > v_hoje - interval '12 years'));
end $$;
revoke all on function public.minha_kids_checkin(uuid, uuid[]) from public;
grant execute on function public.minha_kids_checkin(uuid, uuid[]) to anon, authenticated;

select 'PRONTO ✅' as resultado;
