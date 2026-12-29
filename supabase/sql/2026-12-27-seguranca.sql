-- Revisão de segurança de 27/12/2026. Rodar UMA vez no SQL Editor (projeto kucctooazibqfzlmqsws).
-- Pode rodar de novo sem problema.
begin;

-- 1) Líder de célula: recebe só nome, WhatsApp e nascimento de quem está na célula dele (antes lia a ficha inteira)
create or replace function public.celula_pessoas(p_atividade uuid)
returns table (id uuid, nome text, telefone text, nascimento date)
language sql stable security definer set search_path = '' as $$
  select m.id, m.nome, m.telefone, m.nascimento
  from public.celula_membros cm join public.membros m on m.id = cm.membro_id
  where cm.atividade_id = p_atividade and m.situacao = 'ativo'
    and (public.usuario_lider_celula(p_atividade) or public.usuario_autorizado())
  order by m.nome
$$;
revoke all on function public.celula_pessoas(uuid) from public, anon;
grant execute on function public.celula_pessoas(uuid) to authenticated;
drop policy if exists "lider ve membros da celula" on public.membros;

-- 2) Trocar o link pessoal (celular perdido ou link repassado). Troca também o dos filhos, porque o link do pai mostra o deles
create or replace function public.membro_trocar_link(p_id uuid)
returns table (id uuid, token_link uuid)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.usuario_autorizado() then raise exception 'sem acesso' using errcode = '42501'; end if;
  delete from public.push_inscricoes p where p.membro_id = p_id;
  return query update public.membros m set token_link = gen_random_uuid()
    where m.id = p_id or m.pai_id = p_id or m.mae_id = p_id returning m.id, m.token_link;
end $$;
revoke all on function public.membro_trocar_link(uuid) from public, anon;
grant execute on function public.membro_trocar_link(uuid) to authenticated;

-- 3) Limite de uso do que é público. Guarda só um resumo (hash) do IP, apagado em 1 dia
create table if not exists public.limite_publico (
  chave text not null, janela timestamptz not null, n int not null default 1, primary key (chave, janela)
);
alter table public.limite_publico enable row level security;
revoke all on public.limite_publico from public, anon, authenticated;

create or replace function public.limite_passar(p_nome text, p_por_ip int, p_total int, p_minutos int default 10)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_ip text := coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip', 'sem-ip');
  v_janela timestamptz := to_timestamp(floor(extract(epoch from now()) / (p_minutos * 60)) * p_minutos * 60);
  v_n int;
begin
  insert into public.limite_publico as l (chave, janela) values (p_nome || ':' || left(encode(sha256(convert_to(v_ip, 'UTF8')), 'hex'), 32), v_janela)
    on conflict (chave, janela) do update set n = l.n + 1 returning n into v_n;
  if v_n > p_por_ip then raise exception 'Muitos envios. Espere alguns minutos e tente de novo.' using errcode = 'PT429'; end if;
  insert into public.limite_publico as l (chave, janela) values (p_nome || ':total', v_janela)
    on conflict (chave, janela) do update set n = l.n + 1 returning n into v_n;
  if v_n > p_total then raise exception 'Muitos envios. Espere alguns minutos e tente de novo.' using errcode = 'PT429'; end if;
  if v_n = 1 then delete from public.limite_publico where janela < now() - interval '1 day'; end if;
end $$;
revoke all on function public.limite_passar(text, int, int, int) from public, anon, authenticated;

create or replace function public.limite_formulario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Só vale para quem vem de fora: a equipe logada e as rotinas do banco não têm limite
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.usuario_autorizado() then
    perform public.limite_passar(tg_table_name, 120, 300);  -- por 10 min: 120 por internet (a igreja usa um Wi-Fi só), 300 no total
  end if;
  return new;
end $$;
revoke all on function public.limite_formulario() from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['visitantes','pedidos_oracao','inscricoes_evento','atualizacoes_cadastrais','atualizacoes_documentos','comprovantes_evento'] loop
    execute format('drop trigger if exists aa_limite_publico on public.%I', t);
    execute format('create trigger aa_limite_publico before insert on public.%I for each row execute function public.limite_formulario()', t);
  end loop;
end $$;

-- 4) Presença pelo cartaz: mesma busca de antes, agora com limite (vale para consultar e para registrar)
create or replace function public.presenca_familia_interna(p_codigo text, p_telefone text)
returns table (pos integer, id uuid, nome text, titular boolean)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare v_tel text := right(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g'), 8);
begin
  if length(v_tel) < 8 or not exists (
    select 1 from public.atividades a where a.codigo = p_codigo and a.ativa
      and (a.dia_semana is null or extract(dow from public.presenca_hoje()) = a.dia_semana)
  ) then return; end if;
  perform public.limite_passar('presenca', 300, 600);
  return query
  with titulares as (
    select m.id from public.membros m
    where m.situacao = 'ativo' and right(regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g'), 8) = v_tel
  ), fam as (
    select m.id, split_part(trim(m.nome), ' ', 1) as nome, m.id in (select t.id from titulares t) as titular, m.nascimento
    from public.membros m
    where m.situacao = 'ativo' and (
      m.id in (select t.id from titulares t)
      or ((m.pai_id in (select t.id from titulares t) or m.mae_id in (select t.id from titulares t)
           or right(regexp_replace(coalesce(m.responsavel_telefone, ''), '\D', '', 'g'), 8) = v_tel)
          and (m.nascimento > current_date - interval '18 years' or coalesce(m.telefone, '') = ''))
    )
  )
  select (row_number() over (order by f.titular desc, f.nascimento nulls first, f.id))::int, f.id, f.nome, f.titular
  from fam f order by 1;
end $$;
alter function public.presenca_familia(text, text) volatile;

-- 5) Envio de arquivos sem login: no máximo 400 arquivos e 200 MB por pasta em 24 h
create or replace function public.envio_publico_ok(p_bucket text, p_pasta text default '')
returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < 400 and coalesce(sum((o.metadata ->> 'size')::bigint), 0) < 200 * 1024 * 1024
  from storage.objects o
  where o.bucket_id = p_bucket and starts_with(o.name, p_pasta) and o.created_at > now() - interval '24 hours'
$$;
revoke all on function public.envio_publico_ok(text, text) from public;
grant execute on function public.envio_publico_ok(text, text) to anon, authenticated;

drop policy if exists "publico envia comprovante arquivo" on storage.objects;
create policy "publico envia comprovante arquivo" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'comprovantes' and name ~ '^[a-z0-9-]{3,40}/[0-9a-f-]{36}\.(jpg|pdf)$'
    and exists (select 1 from public.eventos_inscricao e where e.codigo = split_part(objects.name, '/', 1) and e.ativo)
    and public.envio_publico_ok('comprovantes'));
drop policy if exists "publico envia comprovante semear" on storage.objects;
create policy "publico envia comprovante semear" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'comprovantes-semear' and name ~ '^[0-9a-f-]{36}\.(jpg|pdf)$' and public.envio_publico_ok('comprovantes-semear'));
drop policy if exists "publico envia foto do pedido" on storage.objects;
create policy "publico envia foto do pedido" on storage.objects for insert to anon
  with check (bucket_id = 'fotos-membros' and name ~ '^pedidos/[0-9a-f-]{36}\.jpg$' and public.envio_publico_ok('fotos-membros', 'pedidos/'));

-- 6) Avisos no celular: só endereços dos serviços de push de verdade
create or replace function public.push_endereco_ok(p text) returns boolean language sql immutable set search_path = '' as $$
  select p ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
$$;
alter table public.push_inscricoes drop constraint if exists push_endereco_conhecido;
alter table public.push_inscricoes add constraint push_endereco_conhecido check (public.push_endereco_ok(endpoint)) not valid;

-- 7) Visitante sem login (anon): fica só com o que as páginas públicas usam
revoke all on all tables in schema public from anon;
grant select on public.eventos_inscricao to anon;
grant insert on public.visitantes, public.pedidos_oracao, public.inscricoes_evento, public.comprovantes_evento,
  public.atualizacoes_cadastrais, public.atualizacoes_documentos to anon;
alter default privileges for role postgres in schema public revoke all on tables from anon;

-- 8) Escalas: tira a lista fixa de e-mails. Quem manda é Ajustes → Acessos ("acesso do app de membros" continua valendo)
drop policy if exists "acesso autorizado avisos" on public.avisos;
drop policy if exists "acesso autorizado cultos" on public.cultos;
drop policy if exists "acesso autorizado envios" on public.envios;
drop policy if exists "acesso autorizado voluntarios" on public.voluntarios;

-- 9) Código do /eu sorteado por gerador criptográfico (o random() comum é previsível)
do $$ declare d text := pg_get_functiondef('public.minha_entrar_codigo_criar(text,date)'::regprocedure); begin
  execute replace(d, '(floor(random() * 1000000))::int::text', '((''x'' || encode(extensions.gen_random_bytes(4), ''hex''))::bit(32)::bigint % 1000000)::text');
end $$;

commit;
