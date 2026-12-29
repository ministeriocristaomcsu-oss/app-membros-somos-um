-- 2026-12-23 · Meu propósito 2027 na Minha Somos Um (2027, o Ano do Propósito · 2 Timóteo 1:9)
-- Cada membro registra um alvo para o ano, muda quando quiser e marca uma vez por mês como está indo.
-- Só a própria pessoa vê, pelo link pessoal: a equipe não tem acesso à tabela (sem policy e sem permissão).
-- Aparece de 01/01/2027 a 31/01/2028; dá para escrever até 31/12/2027.
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.propositos (
  membro_id uuid not null references public.membros(id) on delete cascade,
  ano int not null,
  area text not null check (area in ('deus', 'familia', 'caminhada', 'servir', 'alcancar', 'outro')),
  alvo text not null check (length(btrim(alvo)) between 3 and 300),
  passo text not null default '' check (length(passo) <= 200),
  meses jsonb not null default '{}'::jsonb, -- {"3": {"como": "avancei", "nota": "..."}}
  alcancado_em date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (membro_id, ano)
);
alter table public.propositos enable row level security;
revoke all on public.propositos from public, anon, authenticated; -- ninguém lê direto

-- Nulo = não mostrar o bloco. "aberto" = ainda dá para escrever. "mes" = mês atual do ano de 2027.
create or replace function public.meu_proposito(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  mid uuid;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null or hoje not between date '2027-01-01' and date '2028-01-31' then return null; end if;
  return json_build_object('aberto', hoje <= date '2027-12-31',
    'mes', case when hoje <= date '2027-12-31' then extract(month from hoje)::int else 12 end,
    'proposito', (select json_build_object('area', p.area, 'alvo', p.alvo, 'passo', p.passo, 'meses', p.meses, 'alcancado_em', p.alcancado_em)
      from public.propositos p where p.membro_id = mid and p.ano = 2027));
end $$;

create or replace function public.meu_proposito_salvar(p_token uuid, p_area text, p_alvo text, p_passo text default '') returns json
language plpgsql security definer set search_path = public as $$
declare
  mid uuid;
  a text := btrim(coalesce(p_alvo, ''), E' \n\r\t');
  s text := btrim(coalesce(p_passo, ''), E' \n\r\t');
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null then return json_build_object('erro', 'link'); end if;
  if extract(year from now() at time zone 'America/Sao_Paulo') <> 2027 then return json_build_object('erro', 'prazo'); end if;
  if coalesce(p_area, '') not in ('deus', 'familia', 'caminhada', 'servir', 'alcancar', 'outro') or length(a) not between 3 and 300 or length(s) > 200 then
    return json_build_object('erro', 'texto'); end if;
  insert into public.propositos (membro_id, ano, area, alvo, passo) values (mid, 2027, p_area, a, s)
  on conflict (membro_id, ano) do update set area = excluded.area, alvo = excluded.alvo, passo = excluded.passo, atualizado_em = now(),
    alcancado_em = case when propositos.alvo = excluded.alvo then propositos.alcancado_em end; -- alvo novo começa de novo
  return json_build_object('ok', true);
end $$;

-- Marca como está indo no mês atual (os meses passados não são cobrados nem alterados)
create or replace function public.meu_proposito_mes(p_token uuid, p_como text, p_nota text default '') returns json
language plpgsql security definer set search_path = public as $$
declare
  mid uuid;
  agora timestamp := now() at time zone 'America/Sao_Paulo';
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null then return json_build_object('erro', 'link'); end if;
  if extract(year from agora) <> 2027 then return json_build_object('erro', 'prazo'); end if;
  if coalesce(p_como, '') not in ('avancei', 'firme', 'recomecar') then return json_build_object('erro', 'como'); end if;
  update public.propositos set atualizado_em = now(),
    meses = meses || jsonb_build_object(extract(month from agora)::int::text, jsonb_build_object('como', p_como, 'nota', left(btrim(coalesce(p_nota, '')), 500)))
    where membro_id = mid and ano = 2027;
  if not found then return json_build_object('erro', 'nada'); end if;
  return json_build_object('ok', true);
end $$;

create or replace function public.meu_proposito_alcancado(p_token uuid, p_sim boolean) returns json
language plpgsql security definer set search_path = public as $$
declare
  mid uuid;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null then return json_build_object('erro', 'link'); end if;
  if extract(year from hoje) <> 2027 then return json_build_object('erro', 'prazo'); end if;
  update public.propositos set alcancado_em = case when p_sim then hoje end, atualizado_em = now() where membro_id = mid and ano = 2027;
  if not found then return json_build_object('erro', 'nada'); end if;
  return json_build_object('ok', true);
end $$;

revoke all on function public.meu_proposito(uuid), public.meu_proposito_salvar(uuid, text, text, text), public.meu_proposito_mes(uuid, text, text), public.meu_proposito_alcancado(uuid, boolean) from public;
grant execute on function public.meu_proposito(uuid), public.meu_proposito_salvar(uuid, text, text, text), public.meu_proposito_mes(uuid, text, text), public.meu_proposito_alcancado(uuid, boolean) to anon, authenticated;
