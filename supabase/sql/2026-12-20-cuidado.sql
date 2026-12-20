-- 2026-12-20 · Cuidado pastoral + linha do tempo da pessoa (Anderson: "vamos fazer todas")
-- Na ficha do membro: "🕊️ Cuidado e linha do tempo" junta tudo o que o banco já sabe da pessoa
-- e deixa registrar cada cuidado (ligação, visita, conversa, oração...). Só a equipe logada vê (Mídia não).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.cuidados (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references public.membros(id) on delete cascade,
  tipo text not null default 'conversa' check (tipo in ('ligacao', 'visita', 'conversa', 'oracao', 'whatsapp', 'outro')),
  nota text not null default '' check (length(nota) <= 1000),
  feito_em date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  feito_por text not null default coalesce(auth.jwt()->>'email', ''),
  criado_em timestamptz not null default now()
);
create index if not exists cuidados_membro on public.cuidados (membro_id, feito_em desc);
alter table public.cuidados enable row level security;
drop policy if exists "equipe cuidados" on public.cuidados;
create policy "equipe cuidados" on public.cuidados for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
revoke all on public.cuidados from anon;
grant select, insert, update, delete on public.cuidados to authenticated;
