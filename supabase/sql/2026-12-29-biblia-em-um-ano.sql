-- 2026-12-29 · A Bíblia em um ano (2027), na Minha Somos Um
-- Guarda quais das 365 leituras cada pessoa marcou como lidas. O plano fica em biblia-plano.js.
-- Só a própria pessoa vê, pelo link pessoal: a equipe não tem acesso à tabela (sem policy e sem permissão).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.biblia_marcas (
  membro_id uuid not null references public.membros(id) on delete cascade,
  ano int not null default 2027,
  dia int not null check (dia between 1 and 365),
  lido_em date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  primary key (membro_id, ano, dia)
);
alter table public.biblia_marcas enable row level security;
revoke all on public.biblia_marcas from public, anon, authenticated; -- ninguém lê direto

-- Sem p_dia: só mostra. Com p_dia: marca (p_lido = true) ou desmarca. Devolve as marcas e as datas em que a pessoa leu.
create or replace function public.minha_biblia(p_token uuid, p_dia int default null, p_lido boolean default true) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  mid uuid;
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null then return null; end if;
  if p_dia between 1 and 365 then
    if p_lido then
      insert into public.biblia_marcas (membro_id, ano, dia) values (mid, 2027, p_dia) on conflict do nothing;
    else
      delete from public.biblia_marcas where membro_id = mid and ano = 2027 and dia = p_dia;
    end if;
  end if;
  return (select json_build_object('dias', coalesce(json_agg(dia order by dia), '[]'::json),
                                   'datas', coalesce(json_agg(distinct lido_em), '[]'::json))
            from public.biblia_marcas where membro_id = mid and ano = 2027);
end $$;
revoke all on function public.minha_biblia(uuid, int, boolean) from public;
grant execute on function public.minha_biblia(uuid, int, boolean) to anon, authenticated;
