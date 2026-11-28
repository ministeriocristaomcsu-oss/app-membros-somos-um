-- Pedidos de oração: link público oracao.html (qualquer pessoa envia, sem login)
-- e aba "Oração" no app, onde a equipe acompanha. O público só ENVIA, não lê nada.
create table if not exists public.pedidos_oracao (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome text not null default '',
  telefone text not null default '',
  pedido text not null,
  sigilo boolean not null default false,       -- true: só o pastor/liderança, não ler em público
  quer_contato boolean not null default false, -- quer que alguém da igreja ligue/mande mensagem
  situacao text not null default 'novo',
  observacoes text not null default '',
  atualizado_em timestamptz not null default now(),
  constraint pedidos_oracao_situacao_check check (situacao in ('novo', 'orando', 'respondido', 'arquivado')),
  constraint pedidos_oracao_tamanho_check check (length(nome) <= 120 and length(telefone) <= 20 and length(pedido) between 3 and 2000 and length(observacoes) <= 2000)
);

alter table public.pedidos_oracao enable row level security;

drop policy if exists "publico envia pedido de oracao" on public.pedidos_oracao;
create policy "publico envia pedido de oracao" on public.pedidos_oracao for insert to anon, authenticated
  with check (situacao = 'novo' and observacoes = '');

drop policy if exists "lideranca acompanha pedidos de oracao" on public.pedidos_oracao;
create policy "lideranca acompanha pedidos de oracao" on public.pedidos_oracao for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));

grant insert on public.pedidos_oracao to anon;
grant select, insert, update, delete on public.pedidos_oracao to authenticated;

create index if not exists pedidos_oracao_criado_idx on public.pedidos_oracao (criado_em desc);
