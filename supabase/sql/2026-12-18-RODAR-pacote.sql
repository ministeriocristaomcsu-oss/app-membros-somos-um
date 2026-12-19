-- 2026-12-18 · RODAR TUDO: entrar pelo celular + carteirinha + avisos no celular (cole inteiro no SQL Editor e clique em Run)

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

-- 2026-12-18 · Carteirinha digital de membro (Minha Somos Um)
-- Cada pessoa ganha um código curto de carteirinha (vai no QR). Quem lê o QR vê só
-- "Fulano S. · Membro ativo", nunca telefone, endereço ou foto. O código é diferente
-- do link pessoal, então uma foto da carteirinha não abre a Minha Somos Um de ninguém.

alter table public.membros add column if not exists cartao_codigo text;
update public.membros set cartao_codigo = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)) where cartao_codigo is null;
alter table public.membros alter column cartao_codigo set default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
alter table public.membros alter column cartao_codigo set not null;
create unique index if not exists membros_cartao_codigo_key on public.membros (cartao_codigo);

-- Dados da carteirinha para a própria pessoa (pelo link pessoal)
create or replace function public.minha_carteirinha(p_token uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'nome', trim(m.nome),
    'categoria', m.categoria,
    'batizado', coalesce(m.batizado, false),
    'data_batismo', m.data_batismo,
    'desde', extract(year from coalesce(m.data_batismo, m.criado_em::date))::int,
    'nascimento', m.nascimento,
    'codigo', m.cartao_codigo,
    'tem_foto', coalesce(m.foto, '') <> ''
  ) from public.membros m where m.token_link = p_token and m.situacao = 'ativo';
$$;
revoke all on function public.minha_carteirinha(uuid) from public;
grant execute on function public.minha_carteirinha(uuid) to anon, authenticated;

-- Conferência pública do QR: só primeiro nome + inicial do último, categoria e se está ativo
create or replace function public.carteirinha_conferir(p_codigo text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'nome', split_part(trim(m.nome), ' ', 1) ||
            case when position(' ' in trim(m.nome)) > 0 then ' ' || left(regexp_replace(trim(m.nome), '^.* ', ''), 1) || '.' else '' end,
    'categoria', m.categoria,
    'ativo', m.situacao = 'ativo',
    'desde', extract(year from coalesce(m.data_batismo, m.criado_em::date))::int
  ) from public.membros m where m.cartao_codigo = upper(trim(p_codigo)) and length(trim(p_codigo)) = 10;
$$;
revoke all on function public.carteirinha_conferir(text) from public;
grant execute on function public.carteirinha_conferir(text) to anon, authenticated;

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

select 'PRONTO ✅' as resultado;
