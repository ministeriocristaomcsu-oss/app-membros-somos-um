-- 2026-12-23 · Inventário patrimonial (Anderson: "precisamos montar uma página de inventário patrimonial")
-- Aba Patrimônio: tudo o que é da igreja (som, móveis, instrumentos...), com foto, local, estado, valor e responsável.
-- A equipe logada vê, inclui e altera. Só administrador exclui de vez (o normal é "dar baixa", que guarda o histórico).
-- Mídia, líder de célula e público não veem. As fotos usam o bucket privado fotos-membros, pasta patrimonio/ (já entra no backup).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws). Só cria coisa nova, não mexe em nada que já existe.

create table if not exists public.patrimonio (
  id uuid primary key default gen_random_uuid(),
  numero int generated always as identity unique, -- número da etiqueta (SU-0001)
  nome text not null check (length(trim(nome)) between 2 and 120),
  categoria text not null default 'outros' check (categoria in ('som', 'instrumentos', 'video', 'moveis', 'cozinha', 'kids', 'climatizacao', 'informatica', 'ferramentas', 'veiculos', 'imoveis', 'outros')),
  quantidade int not null default 1 check (quantidade between 1 and 10000),
  local text not null default '' check (length(local) <= 80),
  estado text not null default 'bom' check (estado in ('novo', 'bom', 'regular', 'ruim')),
  situacao text not null default 'em_uso' check (situacao in ('em_uso', 'guardado', 'emprestado', 'manutencao', 'baixado')),
  marca text not null default '' check (length(marca) <= 120),
  serie text not null default '' check (length(serie) <= 80),
  valor numeric(12,2) check (valor is null or valor >= 0), -- valor de UMA unidade
  origem text not null default '' check (origem in ('', 'compra', 'doacao')),
  origem_nome text not null default '' check (length(origem_nome) <= 120), -- loja ou quem doou
  forma_pagamento text check (forma_pagamento is null or forma_pagamento in ('pix', 'dinheiro', 'debito', 'credito')),
  adquirido_em date,
  responsavel_id uuid references public.membros(id) on delete set null,
  responsavel_nome text not null default '' check (length(responsavel_nome) <= 120),
  emprestado_id uuid references public.membros(id) on delete set null,
  emprestado_nome text not null default '' check (length(emprestado_nome) <= 120),
  devolver_em date,
  baixa_em date,
  baixa_motivo text not null default '' check (length(baixa_motivo) <= 300),
  foto text not null default '' check (foto = '' or foto ~ '^patrimonio/[0-9a-f-]{36}-[0-9]+\.jpg$'),
  observacoes text not null default '' check (length(observacoes) <= 1000),
  conferido_em date,
  conferido_por text not null default '',
  criado_por text not null default coalesce(auth.jwt()->>'email', ''),
  criado_em timestamptz not null default now(),
  check (situacao <> 'baixado' or baixa_em is not null),
  check (situacao <> 'emprestado' or length(trim(emprestado_nome)) >= 2)
);
create index if not exists patrimonio_responsavel on public.patrimonio (responsavel_id);
create index if not exists patrimonio_emprestado on public.patrimonio (emprestado_id);

alter table public.patrimonio enable row level security;
drop policy if exists "equipe ve patrimonio" on public.patrimonio;
create policy "equipe ve patrimonio" on public.patrimonio for select to authenticated using ((select public.usuario_autorizado()));
drop policy if exists "equipe inclui patrimonio" on public.patrimonio;
create policy "equipe inclui patrimonio" on public.patrimonio for insert to authenticated with check ((select public.usuario_autorizado()));
drop policy if exists "equipe altera patrimonio" on public.patrimonio;
create policy "equipe altera patrimonio" on public.patrimonio for update to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
drop policy if exists "admin exclui patrimonio" on public.patrimonio;
create policy "admin exclui patrimonio" on public.patrimonio for delete to authenticated using ((select public.usuario_administrador()));
revoke all on public.patrimonio from anon;
grant select, insert, update, delete on public.patrimonio to authenticated;

-- Conferência: deve mostrar 4
select count(*) as regras from pg_policies where schemaname = 'public' and tablename = 'patrimonio';
