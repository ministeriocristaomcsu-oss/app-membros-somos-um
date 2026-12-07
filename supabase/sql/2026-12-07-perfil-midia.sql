-- Perfil "Mídia": login que só mexe na Agenda (e abre cartazes/logos, que já são públicos).
-- Não vê membros, visitantes, oração, presença, tesouraria, escalas, inscrições nem fotos.
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

-- 1) Marca de mídia na lista de acessos
alter table public.usuarios_autorizados add column if not exists midia boolean not null default false;

-- 2) Quem é só mídia deixa de contar como "autorizado" (que abre todo o resto do banco)
create or replace function public.usuario_autorizado()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios_autorizados where email = lower(auth.jwt() ->> 'email') and not midia)
$$;
-- Por segurança, mídia também nunca conta como administrador nem tesoureiro
create or replace function public.usuario_administrador()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios_autorizados where email = lower(auth.jwt() ->> 'email') and administrador and not midia)
$$;
create or replace function public.usuario_tesoureiro()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios_autorizados where email = lower(auth.jwt() ->> 'email') and tesoureiro and not midia)
$$;

-- 3) Quem pode mexer na agenda: equipe completa (regra antiga) ou mídia (regra nova)
create or replace function public.usuario_midia()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios_autorizados where email = lower(auth.jwt() ->> 'email') and midia)
$$;
revoke all on function public.usuario_midia() from public, anon;
grant execute on function public.usuario_midia() to authenticated;

drop policy if exists "midia cuida da agenda" on public.agenda;
create policy "midia cuida da agenda" on public.agenda
  for all to authenticated
  using ((select public.usuario_midia())) with check ((select public.usuario_midia()));

-- 4) Cada pessoa lê a própria linha de acesso (para o app saber o perfil no login)
drop policy if exists "cada um ve o proprio acesso" on public.usuarios_autorizados;
create policy "cada um ve o proprio acesso" on public.usuarios_autorizados
  for select to authenticated
  using (email = lower(auth.jwt() ->> 'email'));

-- Conferência: as duas colunas devem mostrar 1
select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'usuarios_autorizados' and column_name = 'midia') as coluna_midia,
       (select count(*) from pg_proc where proname = 'usuario_midia') as funcao_midia;
