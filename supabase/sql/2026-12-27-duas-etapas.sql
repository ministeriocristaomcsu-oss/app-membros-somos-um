-- Verificação em duas etapas dos administradores (senha + código do celular).
-- Rodar UMA vez no SQL Editor (projeto kucctooazibqfzlmqsws). Pode rodar de novo sem problema.
--
-- Rodar este arquivo NÃO tranca ninguém: a obrigação começa DESLIGADA (duas_etapas_config.exigir = false).
-- Só depois que o primeiro administrador ligar a proteção no app e conseguir entrar, rodar:
--   update public.duas_etapas_config set exigir = true;
-- Para voltar atrás na hora:
--   update public.duas_etapas_config set exigir = false;
-- Último recurso (perdeu o celular E o código de emergência, e não há outro administrador):
--   delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'email-da-pessoa');
begin;

-- 1) Chave geral e códigos de emergência (só o resumo do código fica guardado). Ninguém lê pela internet
create table if not exists public.duas_etapas_config (
  unica boolean primary key default true check (unica), exigir boolean not null default false
);
insert into public.duas_etapas_config default values on conflict do nothing;
create table if not exists public.duas_etapas_emergencia (
  user_id uuid primary key references auth.users (id) on delete cascade, resumo text not null, criado_em timestamptz not null default now()
);
alter table public.duas_etapas_config enable row level security;
alter table public.duas_etapas_emergencia enable row level security;
revoke all on public.duas_etapas_config, public.duas_etapas_emergencia from public, anon, authenticated;

-- 2) A pessoa já cumpriu a segunda etapa (ou não precisa dela)?
--    Precisa: quem já ligou a proteção e, com a chave geral ligada, todo administrador
create or replace function public.usuario_etapa_ok()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2' or not (
    exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
    or (exists (select 1 from public.duas_etapas_config where exigir)
        and exists (select 1 from public.usuarios_autorizados u where u.email = lower(auth.jwt() ->> 'email') and u.administrador and not u.midia))
  )
$$;

-- 3) As regras de acesso do banco inteiro passam por estas funções: sem a segunda etapa, nenhuma delas libera
create or replace function public.usuario_autorizado()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios_autorizados where email = lower(auth.jwt() ->> 'email') and not midia) and public.usuario_etapa_ok()
$$;
create or replace function public.usuario_administrador()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios_autorizados where email = lower(auth.jwt() ->> 'email') and administrador and not midia) and public.usuario_etapa_ok()
$$;
create or replace function public.usuario_tesoureiro()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios_autorizados where email = lower(auth.jwt() ->> 'email') and tesoureiro and not midia) and public.usuario_etapa_ok()
$$;
create or replace function public.usuario_midia()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios_autorizados where email = lower(auth.jwt() ->> 'email') and midia) and public.usuario_etapa_ok()
$$;
create or replace function public.usuario_lider_celula(p_atividade uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.atividades a
    where a.id = p_atividade and a.tipo = 'celula' and a.lider_email <> ''
      and lower(a.lider_email) = lower(auth.jwt() ->> 'email')) and public.usuario_etapa_ok()
$$;

-- 4) O que o app pergunta ao entrar
create or replace function public.duas_etapas_situacao()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'ok', public.usuario_etapa_ok(),
    'ligada', exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified'),
    'exigir', exists (select 1 from public.duas_etapas_config where exigir),
    'codigo_emergencia', exists (select 1 from public.duas_etapas_emergencia e where e.user_id = auth.uid()))
$$;

-- 5) Código de emergência: 16 letras e números sorteados, vale uma vez. Criar outro cancela o anterior
create or replace function public.duas_etapas_codigo_novo()
returns text language plpgsql volatile security definer set search_path = '' as $$
declare v_bytes bytea := extensions.gen_random_bytes(16); v_cod text := '';
begin
  if auth.uid() is null or coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then raise exception 'falta a segunda etapa' using errcode = '42501'; end if;
  for i in 0..15 loop v_cod := v_cod || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', (get_byte(v_bytes, i) & 31) + 1, 1); end loop;
  insert into public.duas_etapas_emergencia (user_id, resumo) values (auth.uid(), encode(sha256(convert_to(v_cod, 'UTF8')), 'hex'))
    on conflict (user_id) do update set resumo = excluded.resumo, criado_em = now();
  return regexp_replace(v_cod, '(.{4})(?=.)', '\1-', 'g');
end $$;

-- Usar o código: desliga o celular perdido, sai dos outros aparelhos e o app já pede para ligar o celular novo
create or replace function public.duas_etapas_usar_codigo(p_codigo text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem acesso' using errcode = '42501'; end if;
  perform public.limite_passar('duas-etapas:' || auth.uid(), 10, 20);
  delete from public.duas_etapas_emergencia
    where user_id = auth.uid() and resumo = encode(sha256(convert_to(upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g')), 'UTF8')), 'hex');
  if not found then return false; end if;
  delete from auth.mfa_factors where user_id = auth.uid();
  delete from auth.sessions where user_id = auth.uid() and id::text is distinct from auth.jwt() ->> 'session_id';
  return true;
end $$;

-- 6) Administrador vê quem já ligou e ajuda quem perdeu o celular
create or replace function public.duas_etapas_lista()
returns table (email text, ligada boolean) language sql stable security definer set search_path = '' as $$
  select u.email, exists (select 1 from auth.users a join auth.mfa_factors f on f.user_id = a.id where lower(a.email) = u.email and f.status = 'verified')
  from public.usuarios_autorizados u where public.usuario_administrador()
$$;
create or replace function public.duas_etapas_zerar(p_email text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.usuario_administrador() or coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then raise exception 'sem acesso' using errcode = '42501'; end if;
  select a.id into v_id from auth.users a where lower(a.email) = lower(p_email)
    and exists (select 1 from public.usuarios_autorizados u where u.email = lower(a.email));
  if v_id is null or v_id = auth.uid() then return false; end if;
  delete from public.duas_etapas_emergencia where user_id = v_id;
  delete from auth.mfa_factors where user_id = v_id;
  delete from auth.sessions where user_id = v_id;
  return true;
end $$;

do $$ declare f text; begin
  foreach f in array array['usuario_etapa_ok()', 'duas_etapas_situacao()', 'duas_etapas_codigo_novo()', 'duas_etapas_usar_codigo(text)', 'duas_etapas_lista()', 'duas_etapas_zerar(text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';

-- Conferência: deve mostrar 6 funções e exigir = false
select (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and (proname like 'duas_etapas%' or proname = 'usuario_etapa_ok')) as funcoes, exigir from public.duas_etapas_config;
