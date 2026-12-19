-- 2026-12-18 · "Entrar pelo celular" (página /eu) com CÓDIGO NO E-MAIL
-- 1) A pessoa digita WhatsApp + data de nascimento.
-- 2) Se baterem com um cadastro ativo que tem e-mail, a função entrar-codigo manda um código de 6 números
--    para o e-mail do cadastro (só a dona do e-mail recebe). O código vale 15 minutos e aceita 5 tentativas.
-- 3) Sem e-mail no cadastro: a pessoa toca em "Pedir acesso" e vira um recado na aba Hoje; a secretaria
--    confere e manda o link pessoal pelo WhatsApp do cadastro.
-- Proteção contra "chute": 5 erros no mesmo número em 1 hora (ou 40 erros no total em 10 minutos) = espera.

-- Erros de WhatsApp + nascimento (para o limite de tentativas)
create table if not exists public.minha_entrar_erros (
  id bigint generated always as identity primary key,
  telefone8 text not null,
  criado_em timestamptz not null default now()
);
create index if not exists minha_entrar_erros_tel on public.minha_entrar_erros (telefone8, criado_em);
alter table public.minha_entrar_erros enable row level security;
revoke all on public.minha_entrar_erros from anon, authenticated;

-- Códigos mandados por e-mail (guarda só o "resumo" do código, nunca o código em si)
create table if not exists public.minha_entrar_codigos (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references public.membros(id) on delete cascade,
  codigo_hash text not null,
  criado_em timestamptz not null default now(),
  tentativas int not null default 0,
  usado_em timestamptz
);
create index if not exists minha_entrar_codigos_membro on public.minha_entrar_codigos (membro_id, criado_em);
alter table public.minha_entrar_codigos enable row level security;
revoke all on public.minha_entrar_codigos from anon, authenticated;

-- Confere WhatsApp + nascimento com o limite de tentativas. Uso interno das funções abaixo.
create or replace function public.minha_entrar_achar(p_telefone text, p_nascimento date) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_tel text := right(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g'), 8);
  v_id uuid;
begin
  if length(v_tel) < 8 or p_nascimento is null then return json_build_object('ok', false, 'motivo', 'dados'); end if;
  delete from public.minha_entrar_erros where criado_em < now() - interval '1 day';
  if (select count(*) from public.minha_entrar_erros where telefone8 = v_tel and criado_em > now() - interval '1 hour') >= 5
     or (select count(*) from public.minha_entrar_erros where criado_em > now() - interval '10 minutes') >= 40 then
    return json_build_object('ok', false, 'motivo', 'espera');
  end if;
  select m.id into v_id from public.membros m
   where m.situacao = 'ativo' and m.nascimento = p_nascimento
     and right(regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g'), 8) = v_tel
   order by m.criado_em limit 1;
  if v_id is null then
    insert into public.minha_entrar_erros (telefone8) values (v_tel);
    return json_build_object('ok', false, 'motivo', 'nao_achou');
  end if;
  return json_build_object('ok', true, 'membro_id', v_id);
end $$;
revoke all on function public.minha_entrar_achar(text, date) from public, anon, authenticated;

-- Passo 2: cria o código. SÓ a função entrar-codigo (chave de serviço) chama; ela manda o e-mail.
create or replace function public.minha_entrar_codigo_criar(p_telefone text, p_nascimento date) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  r json := public.minha_entrar_achar(p_telefone, p_nascimento);
  m public.membros;
  v_codigo text;
  v_pedido uuid;
begin
  if not (r->>'ok')::boolean then return r; end if;
  select * into m from public.membros where id = (r->>'membro_id')::uuid;
  if coalesce(trim(m.email), '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return json_build_object('ok', false, 'motivo', 'sem_email'); end if;
  if (select count(*) from public.minha_entrar_codigos where membro_id = m.id and criado_em > now() - interval '1 hour') >= 3 then
    return json_build_object('ok', false, 'motivo', 'espera');
  end if;
  v_codigo := lpad((floor(random() * 1000000))::int::text, 6, '0');
  insert into public.minha_entrar_codigos (membro_id, codigo_hash)
    values (m.id, encode(extensions.digest(m.id::text || ':' || v_codigo, 'sha256'), 'hex')) returning id into v_pedido;
  delete from public.minha_entrar_codigos where criado_em < now() - interval '2 days';
  return json_build_object('ok', true, 'pedido', v_pedido, 'codigo', v_codigo, 'email', trim(m.email), 'nome', split_part(trim(m.nome), ' ', 1));
end $$;
revoke all on function public.minha_entrar_codigo_criar(text, date) from public, anon, authenticated;
grant execute on function public.minha_entrar_codigo_criar(text, date) to service_role;

-- Passo 3: a pessoa digita o código. Certo = devolve o link pessoal.
create or replace function public.minha_entrar_confirmar(p_pedido uuid, p_codigo text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare c public.minha_entrar_codigos;
begin
  select * into c from public.minha_entrar_codigos where id = p_pedido for update;
  if c.id is null or c.usado_em is not null or c.criado_em < now() - interval '15 minutes' then
    return json_build_object('ok', false, 'motivo', 'expirou');
  end if;
  if c.tentativas >= 5 then return json_build_object('ok', false, 'motivo', 'expirou'); end if;
  update public.minha_entrar_codigos set tentativas = tentativas + 1 where id = c.id;
  if encode(extensions.digest(c.membro_id::text || ':' || regexp_replace(coalesce(p_codigo, ''), '\D', '', 'g'), 'sha256'), 'hex') <> c.codigo_hash then
    return json_build_object('ok', false, 'motivo', 'codigo', 'restam', 4 - c.tentativas);
  end if;
  update public.minha_entrar_codigos set usado_em = now() where id = c.id;
  return json_build_object('ok', true, 'token', (select token_link from public.membros where id = c.membro_id and situacao = 'ativo'));
end $$;
revoke all on function public.minha_entrar_confirmar(uuid, text) from public;
grant execute on function public.minha_entrar_confirmar(uuid, text) to anon, authenticated;

-- Sem e-mail (ou sem acesso a ele): vira recado para a secretaria mandar o link pelo WhatsApp do cadastro.
-- Responde sempre igual, para não revelar se o cadastro existe.
alter table public.minha_recados drop constraint if exists minha_recados_tipo_check;
alter table public.minha_recados add constraint minha_recados_tipo_check
  check (tipo = any (array['batismo', 'discipulado', 'membro', 'servir', 'celula', 'escala_falta', 'oracao_respondida', 'acesso']));

create or replace function public.minha_entrar_pedir_acesso(p_telefone text, p_nascimento date) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare r json := public.minha_entrar_achar(p_telefone, p_nascimento);
begin
  if r->>'motivo' in ('espera', 'dados') then return r; end if;
  if (r->>'ok')::boolean and not exists (
      select 1 from public.minha_recados where membro_id = (r->>'membro_id')::uuid and tipo = 'acesso' and situacao = 'novo') then
    insert into public.minha_recados (membro_id, tipo, texto, situacao)
      values ((r->>'membro_id')::uuid, 'acesso', 'Pediu acesso à Minha Somos Um pelo celular', 'novo');
  end if;
  return json_build_object('ok', true);
end $$;
revoke all on function public.minha_entrar_pedir_acesso(text, date) from public;
grant execute on function public.minha_entrar_pedir_acesso(text, date) to anon, authenticated;
