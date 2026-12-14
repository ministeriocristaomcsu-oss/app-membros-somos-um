-- Ofertas (arrecadação) para um evento: quem prometeu ofertar, quanto, e se já entregou.
-- Primeiro uso: Festa de Natal das Crianças (19/12/2026). Aparece na aba "Inscrições", no evento.
-- Só a equipe com acesso ao app vê e mexe (o público não vê nada).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.ofertas_evento (
  id uuid primary key default gen_random_uuid(),
  evento text not null references public.eventos_inscricao (codigo) on update cascade on delete cascade,
  criado_em timestamptz not null default now(),
  nome text not null,
  telefone text not null default '',
  valor numeric(10,2) not null,
  pago boolean not null default false,
  pago_em timestamptz,
  observacoes text not null default '',
  constraint ofertas_evento_check check (
    length(nome) between 2 and 120 and length(telefone) <= 20 and length(observacoes) <= 500
    and valor > 0 and valor <= 100000)
);
create index if not exists ofertas_evento_evento_idx on public.ofertas_evento (evento);

alter table public.ofertas_evento enable row level security;
drop policy if exists "equipe cuida das ofertas" on public.ofertas_evento;
create policy "equipe cuida das ofertas" on public.ofertas_evento for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));

revoke all on public.ofertas_evento from anon;
grant select, insert, update, delete on public.ofertas_evento to authenticated;
