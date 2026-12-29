-- 2026-12-22 · Carta do Propósito na Minha Somos Um (2027, o Ano do Propósito · 2 Timóteo 1:9)
-- Cada membro escreve a própria carta de 31/12/2026 a 31/01/2027. Depois de guardada, ela fica LACRADA:
-- a função não devolve o texto para ninguém (nem pelo link pessoal) até 31/12/2027, quando abre só para o dono.
-- A equipe não tem acesso à tabela (nenhuma policy, sem permissão para anon/authenticated).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.cartas_proposito (
  membro_id uuid not null references public.membros(id) on delete cascade,
  ano int not null,
  texto text not null check (length(btrim(texto)) between 3 and 4000),
  guardada_em timestamptz not null default now(),
  primary key (membro_id, ano)
);
alter table public.cartas_proposito enable row level security;
revoke all on public.cartas_proposito from public, anon, authenticated; -- ninguém lê as cartas direto

-- Situação da carta: 'escrever', 'lacrada' (sem o texto) ou 'aberta' (com o texto). Nulo = não mostrar o bloco.
create or replace function public.minha_carta(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  m record;
  c public.cartas_proposito;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  no_prazo boolean := hoje between date '2026-12-31' and date '2027-01-31';
begin
  select id, nome into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return null; end if;
  select * into c from public.cartas_proposito where membro_id = m.id and ano = 2027;
  if c.membro_id is null then
    if no_prazo then return json_build_object('situacao', 'escrever', 'nome', m.nome); end if;
    return null;
  end if;
  if hoje >= date '2027-12-31' then
    return json_build_object('situacao', 'aberta', 'nome', m.nome, 'guardada_em', c.guardada_em, 'texto', c.texto);
  end if;
  return json_build_object('situacao', 'lacrada', 'nome', m.nome, 'guardada_em', c.guardada_em, 'pode_refazer', no_prazo);
end $$;
revoke all on function public.minha_carta(uuid) from public;
grant execute on function public.minha_carta(uuid) to anon, authenticated;

-- Guarda (lacra) a carta. Só troca uma carta já guardada quando a pessoa pediu para escrever de novo.
create or replace function public.minha_carta_guardar(p_token uuid, p_texto text, p_trocar boolean default false) returns json
language plpgsql security definer set search_path = public as $$
declare
  mid uuid;
  n int;
  t text := btrim(coalesce(p_texto, ''), E' \n\r\t');
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null then return json_build_object('erro', 'link'); end if;
  if (now() at time zone 'America/Sao_Paulo')::date not between date '2026-12-31' and date '2027-01-31' then return json_build_object('erro', 'prazo'); end if;
  if length(t) not between 3 and 4000 then return json_build_object('erro', 'texto'); end if;
  insert into public.cartas_proposito as c (membro_id, ano, texto) values (mid, 2027, t)
  on conflict (membro_id, ano) do update set texto = excluded.texto, guardada_em = now() where p_trocar;
  get diagnostics n = row_count;
  if n = 0 then return json_build_object('erro', 'ja_tem'); end if;
  return json_build_object('ok', true);
end $$;
revoke all on function public.minha_carta_guardar(uuid, text, boolean) from public;
grant execute on function public.minha_carta_guardar(uuid, text, boolean) to anon, authenticated;
