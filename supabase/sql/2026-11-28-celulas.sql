-- Células com login do líder (lider.html).
-- O líder entra com o próprio e-mail e vê SÓ a célula dele: membros da célula, chamada e relatório da semana.
-- Quem está em usuarios_autorizados (secretaria/liderança) continua vendo e mexendo em tudo.

alter table public.atividades add column if not exists lider_email text not null default '';

create table if not exists public.celula_membros (
  atividade_id uuid not null references public.atividades (id) on delete cascade,
  membro_id uuid not null references public.membros (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (atividade_id, membro_id)
);

create table if not exists public.celula_relatorios (
  id uuid primary key default gen_random_uuid(),
  atividade_id uuid not null references public.atividades (id) on delete cascade,
  data date not null,
  visitantes int not null default 0 check (visitantes between 0 and 200),
  decisoes int not null default 0 check (decisoes between 0 and 200),   -- aceitaram Jesus
  oferta numeric(10,2) not null default 0 check (oferta >= 0),
  observacoes text not null default '' check (length(observacoes) <= 2000),
  pedidos_oracao text not null default '' check (length(pedidos_oracao) <= 2000),
  enviado_por text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (atividade_id, data)
);

-- O e-mail de quem está logado é líder desta célula?
create or replace function public.usuario_lider_celula(p_atividade uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.atividades a
    where a.id = p_atividade and a.tipo = 'celula' and a.lider_email <> ''
      and lower(a.lider_email) = lower(auth.jwt() ->> 'email'))
$$;
revoke all on function public.usuario_lider_celula(uuid) from public;
grant execute on function public.usuario_lider_celula(uuid) to authenticated;

-- Líder procura um membro pelo nome para colocar na célula (só id e nome, mínimo 3 letras)
create or replace function public.celula_buscar_membro(p_atividade uuid, p_nome text)
returns table (id uuid, nome text) language sql stable security definer set search_path = public as $$
  select m.id, m.nome from public.membros m
  where (public.usuario_lider_celula(p_atividade) or public.usuario_autorizado())
    and length(trim(coalesce(p_nome, ''))) >= 3 and m.situacao = 'ativo'
    and public.minha_norm(m.nome) like '%' || public.minha_norm(p_nome) || '%'
  order by m.nome limit 15
$$;
revoke all on function public.celula_buscar_membro(uuid, text) from public;
grant execute on function public.celula_buscar_membro(uuid, text) to authenticated;

alter table public.celula_membros enable row level security;
alter table public.celula_relatorios enable row level security;

drop policy if exists "lideranca celula_membros" on public.celula_membros;
create policy "lideranca celula_membros" on public.celula_membros for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
drop policy if exists "lider celula_membros" on public.celula_membros;
create policy "lider celula_membros" on public.celula_membros for all to authenticated
  using (public.usuario_lider_celula(atividade_id)) with check (public.usuario_lider_celula(atividade_id));

drop policy if exists "lideranca celula_relatorios" on public.celula_relatorios;
create policy "lideranca celula_relatorios" on public.celula_relatorios for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
drop policy if exists "lider celula_relatorios" on public.celula_relatorios;
create policy "lider celula_relatorios" on public.celula_relatorios for all to authenticated
  using (public.usuario_lider_celula(atividade_id)) with check (public.usuario_lider_celula(atividade_id));

-- O líder vê a própria célula, marca presença nela e lê o cadastro de quem é da célula dele
drop policy if exists "lider ve a celula" on public.atividades;
create policy "lider ve a celula" on public.atividades for select to authenticated
  using (tipo = 'celula' and lider_email <> '' and lower(lider_email) = lower(auth.jwt() ->> 'email'));
drop policy if exists "lider presencas da celula" on public.presencas;
create policy "lider presencas da celula" on public.presencas for all to authenticated
  using (public.usuario_lider_celula(atividade_id)) with check (public.usuario_lider_celula(atividade_id));
drop policy if exists "lider ve membros da celula" on public.membros;
create policy "lider ve membros da celula" on public.membros for select to authenticated
  using (exists (select 1 from public.celula_membros cm where cm.membro_id = membros.id and public.usuario_lider_celula(cm.atividade_id)));

grant select, insert, update, delete on public.celula_membros, public.celula_relatorios to authenticated;
create index if not exists celula_relatorios_ativ_idx on public.celula_relatorios (atividade_id, data desc);

-- 2026-11-29: o Supabase dá EXECUTE ao anon por padrão; quem não tem login não precisa destas funções.
revoke execute on function public.celula_buscar_membro(uuid, text) from anon;
revoke execute on function public.usuario_lider_celula(uuid) from anon;
