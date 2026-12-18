-- 2026-12-18 · Avisos no celular (notificações grátis, Web Push)
-- O membro toca em "Ligar avisos" na Minha Somos Um. O celular guarda uma "inscrição" aqui.
-- Todo dia de manhã a função avisos-celular manda: feliz aniversário, "amanhã você serve" e
-- "hoje tem culto/evento". Os administradores também mandam avisos pelo app (Hoje → Aviso no celular).

-- 1. Celulares inscritos (ninguém lê direto; só as funções)
create table if not exists public.push_inscricoes (
  endpoint text primary key,
  membro_id uuid not null references public.membros(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists push_inscricoes_membro on public.push_inscricoes (membro_id);
alter table public.push_inscricoes enable row level security;
revoke all on public.push_inscricoes from anon, authenticated;

-- 2. Avisos mandados pelos administradores (histórico)
create table if not exists public.push_avisos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(titulo) between 3 and 60),
  corpo text not null check (length(corpo) between 3 and 200),
  link text not null default '/minha.html',
  criado_em timestamptz not null default now(),
  criado_por text not null default coalesce(auth.jwt()->>'email', ''),
  enviado_em timestamptz,
  enviados int
);
alter table public.push_avisos enable row level security;
drop policy if exists push_avisos_admin_ler on public.push_avisos;
create policy push_avisos_admin_ler on public.push_avisos for select to authenticated using (public.usuario_administrador());
drop policy if exists push_avisos_admin_criar on public.push_avisos;
create policy push_avisos_admin_criar on public.push_avisos for insert to authenticated
  with check (public.usuario_administrador() and enviado_em is null and enviados is null);
grant select, insert on public.push_avisos to authenticated;

-- 3. Controle para não repetir o mesmo aviso automático no mesmo dia
create table if not exists public.push_enviados_dia (
  chave text primary key,
  criado_em timestamptz not null default now()
);
alter table public.push_enviados_dia enable row level security;
revoke all on public.push_enviados_dia from anon, authenticated;

-- 4. Funções usadas pela Minha Somos Um (link pessoal)
create or replace function public.minha_push_salvar(p_token uuid, p_endpoint text, p_p256dh text, p_auth text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from public.membros where token_link = p_token and situacao = 'ativo';
  if v_id is null then return json_build_object('ok', false, 'motivo', 'link'); end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or coalesce(length(p_p256dh), 0) not between 40 and 200 or coalesce(length(p_auth), 0) not between 10 and 100 then
    return json_build_object('ok', false, 'motivo', 'dados');
  end if;
  if (select count(*) from public.push_inscricoes where membro_id = v_id) >= 5 then
    delete from public.push_inscricoes where endpoint in (select endpoint from public.push_inscricoes where membro_id = v_id order by atualizado_em limit 1);
  end if;
  insert into public.push_inscricoes (endpoint, membro_id, p256dh, auth) values (p_endpoint, v_id, p_p256dh, p_auth)
  on conflict (endpoint) do update set membro_id = excluded.membro_id, p256dh = excluded.p256dh, auth = excluded.auth, atualizado_em = now();
  return json_build_object('ok', true);
end $$;
revoke all on function public.minha_push_salvar(uuid, text, text, text) from public;
grant execute on function public.minha_push_salvar(uuid, text, text, text) to anon, authenticated;

create or replace function public.minha_push_remover(p_token uuid, p_endpoint text) returns json
language sql volatile security definer set search_path = '' as $$
  with apagados as (
    delete from public.push_inscricoes i using public.membros m
     where i.endpoint = p_endpoint and i.membro_id = m.id and m.token_link = p_token returning 1)
  select json_build_object('ok', true, 'removidos', (select count(*) from apagados));
$$;
revoke all on function public.minha_push_remover(uuid, text) from public;
grant execute on function public.minha_push_remover(uuid, text) to anon, authenticated;

-- Quantos celulares recebem avisos (para a tela do administrador)
create or replace function public.push_total_inscritos() returns json
language sql stable security definer set search_path = '' as $$
  select case when public.usuario_administrador()
    then json_build_object('celulares', count(*), 'pessoas', count(distinct membro_id)) end
  from public.push_inscricoes;
$$;
revoke all on function public.push_total_inscritos() from public;
grant execute on function public.push_total_inscritos() to authenticated;

-- 5. Todo dia às 8h (horário de Brasília) a função manda os avisos automáticos.
-- Copia o mesmo agendamento do e-mail das 7h, só trocando o endereço da função (a chave não fica no GitHub).
select cron.unschedule('avisos-celular-diario') where exists (select 1 from cron.job where jobname = 'avisos-celular-diario');
select cron.schedule('avisos-celular-diario', '0 11 * * *',
  (select replace(command, 'functions/v1/resumo-diario', 'functions/v1/avisos-celular') from cron.job where jobname = 'resumo-diario-aniversarios'));
