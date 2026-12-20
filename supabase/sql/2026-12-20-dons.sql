-- 2026-12-20 · Banco de dons e talentos (Anderson: "vamos fazer todas")
-- O membro marca o que sabe fazer na Minha Somos Um (função minha_dons pelo link pessoal).
-- A equipe procura em Membros → "🎁 Banco de dons" (quem toca violão, quem é eletricista...).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.membros_dons (
  membro_id uuid primary key references public.membros(id) on delete cascade,
  dons text[] not null default '{}' check (cardinality(dons) <= 40),
  outro text not null default '' check (length(outro) <= 200),
  atualizado_em timestamptz not null default now()
);
alter table public.membros_dons enable row level security;
drop policy if exists "equipe dons" on public.membros_dons;
create policy "equipe dons" on public.membros_dons for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
revoke all on public.membros_dons from anon;
grant select, insert, update, delete on public.membros_dons to authenticated;

-- Sem p_dons: só lê. Com p_dons: grava (cada dom até 40 letras) e devolve o que ficou.
create or replace function public.minha_dons(p_token uuid, p_dons text[] default null, p_outro text default null) returns json
language plpgsql security definer set search_path = public as $$
declare
  mid uuid;
  r public.membros_dons;
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null then return null; end if;
  if p_dons is not null then
    insert into public.membros_dons (membro_id, dons, outro, atualizado_em)
    values (mid,
            (select coalesce(array_agg(distinct left(trim(d), 40)), '{}') from unnest(p_dons[1:40]) d where trim(d) <> ''),
            left(trim(coalesce(p_outro, '')), 200), now())
    on conflict (membro_id) do update set dons = excluded.dons, outro = excluded.outro, atualizado_em = now();
  end if;
  select * into r from public.membros_dons where membro_id = mid;
  return json_build_object('dons', coalesce(r.dons, '{}'), 'outro', coalesce(r.outro, ''), 'atualizado_em', r.atualizado_em);
end $$;
revoke all on function public.minha_dons(uuid, text[], text) from public;
grant execute on function public.minha_dons(uuid, text[], text) to anon, authenticated;
