-- Quem recebe o e-mail das 7h (além do Anderson). Administradores mudam em Ajustes → "E-mail das 7h".
-- A pessoa NÃO precisa ter login no app para receber.
create table if not exists public.resumo_destinatarios (
  email text primary key check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and email = lower(email)),
  nome text not null default '' check (length(nome) <= 120),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
alter table public.resumo_destinatarios enable row level security;
drop policy if exists "administradores destinatarios" on public.resumo_destinatarios;
create policy "administradores destinatarios" on public.resumo_destinatarios for all to authenticated
  using ((select public.usuario_administrador())) with check ((select public.usuario_administrador()));
grant select, insert, update, delete on public.resumo_destinatarios to authenticated;
