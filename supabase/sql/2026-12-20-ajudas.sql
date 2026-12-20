-- 2026-12-20 · Rede de ajuda / ação social (Anderson: "vamos fazer todas")
-- Painel → "🤲 Rede de ajuda": registra cestas e outras ajudas entregues, ligadas ao cadastro (membro_id)
-- ou com nome e WhatsApp de quem ainda não é da igreja. Ajuda em dinheiro registra a forma de pagamento.
-- Só a equipe logada vê (Mídia não). Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.ajudas (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid references public.membros(id) on delete set null,
  nome text not null check (length(trim(nome)) between 2 and 120),
  telefone text not null default '' check (length(telefone) <= 20),
  tipo text not null default 'cesta' check (tipo in ('cesta', 'roupas', 'remedio', 'dinheiro', 'transporte', 'emprego', 'visita', 'outro')),
  quantidade int not null default 1 check (quantidade between 1 and 100),
  valor numeric(10,2) check (valor is null or valor >= 0),
  forma_pagamento text check (forma_pagamento is null or forma_pagamento in ('pix', 'dinheiro', 'debito', 'credito')),
  descricao text not null default '' check (length(descricao) <= 500),
  entregue_em date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  entregue_por text not null default coalesce(auth.jwt()->>'email', ''),
  criado_em timestamptz not null default now(),
  check (tipo <> 'dinheiro' or (valor is not null and forma_pagamento is not null))
);
create index if not exists ajudas_data on public.ajudas (entregue_em desc);
create index if not exists ajudas_membro on public.ajudas (membro_id);
alter table public.ajudas enable row level security;
drop policy if exists "equipe ajudas" on public.ajudas;
create policy "equipe ajudas" on public.ajudas for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
revoke all on public.ajudas from anon;
grant select, insert, update, delete on public.ajudas to authenticated;
