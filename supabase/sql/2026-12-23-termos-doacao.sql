-- 2026-12-23 · Termo de doação com assinatura digital (Anderson: "documento pronto de doação... pode ser tudo digital, até a assinatura")
-- Duas direções: a igreja RECEBE (tipo recebida) ou a igreja DOA (tipo entregue). A equipe preenche, a pessoa assina pelo link do WhatsApp.
-- Segurança: ninguém (nem a equipe) grava assinatura direto na tabela; só pelas funções abaixo. Depois da primeira assinatura o termo não muda mais.
-- O CPF/CNPJ completo fica em tabela separada, só para administrador (mesma regra dos documentos dos membros). O resto da equipe vê mascarado.
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws). Só cria coisa nova e uma coluna (termo_id) na tabela patrimonio.

create table if not exists public.termos_doacao (
  id uuid primary key default gen_random_uuid(),
  numero int generated always as identity unique,
  token uuid not null unique default gen_random_uuid(), -- link de assinatura
  tipo text not null check (tipo in ('recebida', 'entregue')),
  pessoa_id uuid references public.membros(id) on delete set null,
  pessoa_nome text not null check (length(trim(pessoa_nome)) between 3 and 120),
  pessoa_telefone text not null default '' check (length(pessoa_telefone) <= 20),
  itens jsonb not null check (jsonb_typeof(itens) = 'array' and jsonb_array_length(itens) between 1 and 40 and length(itens::text) <= 20000),
  data_entrega date not null,
  observacoes text not null default '' check (length(observacoes) <= 1000),
  texto text not null check (length(texto) between 100 and 8000), -- cláusulas congeladas: mudar o modelo no app não muda termo antigo
  criado_por text not null default coalesce(auth.jwt()->>'email', ''),
  criado_em timestamptz not null default now(),
  codigo text not null default '', -- impressão digital (SHA-256) do conteúdo assinado
  pessoa_assinante text not null default '',
  pessoa_documento text not null default '', -- mascarado
  pessoa_assinatura text not null default '', -- traço da assinatura (caminho SVG)
  pessoa_assinou_em timestamptz,
  pessoa_ip text not null default '',
  pessoa_aparelho text not null default '',
  igreja_assinante text not null default '',
  igreja_cargo text not null default '',
  igreja_assinatura text not null default '',
  igreja_assinou_em timestamptz,
  igreja_email text not null default '',
  patrimonio_em timestamptz, -- itens já incluídos no inventário (recebida) ou baixados dele (entregue)
  cancelado_em timestamptz,
  cancelado_por text not null default ''
);
create index if not exists termos_doacao_pessoa on public.termos_doacao (pessoa_id);

create table if not exists public.termos_doacao_documentos (
  termo_id uuid primary key references public.termos_doacao(id) on delete cascade,
  documento text not null check (documento ~ '^([0-9]{11}|[0-9A-Z]{12}[0-9]{2})$')
);

alter table public.patrimonio add column if not exists termo_id uuid references public.termos_doacao(id) on delete set null;
create index if not exists patrimonio_termo on public.patrimonio (termo_id);

alter table public.termos_doacao enable row level security;
alter table public.termos_doacao_documentos enable row level security;
revoke all on public.termos_doacao, public.termos_doacao_documentos from anon, authenticated;
grant select, delete on public.termos_doacao to authenticated;
grant insert (tipo, pessoa_id, pessoa_nome, pessoa_telefone, itens, data_entrega, observacoes, texto),
      update (tipo, pessoa_id, pessoa_nome, pessoa_telefone, itens, data_entrega, observacoes, texto) on public.termos_doacao to authenticated;
grant select on public.termos_doacao_documentos to authenticated;

drop policy if exists "equipe ve termos" on public.termos_doacao;
create policy "equipe ve termos" on public.termos_doacao for select to authenticated using ((select public.usuario_autorizado()));
drop policy if exists "equipe cria termos" on public.termos_doacao;
create policy "equipe cria termos" on public.termos_doacao for insert to authenticated with check ((select public.usuario_autorizado()));
drop policy if exists "equipe corrige termo sem assinatura" on public.termos_doacao;
create policy "equipe corrige termo sem assinatura" on public.termos_doacao for update to authenticated
  using ((select public.usuario_autorizado()) and pessoa_assinou_em is null and igreja_assinou_em is null and cancelado_em is null)
  with check ((select public.usuario_autorizado()));
drop policy if exists "admin exclui termo sem assinatura" on public.termos_doacao;
create policy "admin exclui termo sem assinatura" on public.termos_doacao for delete to authenticated
  using ((select public.usuario_administrador()) and pessoa_assinou_em is null and igreja_assinou_em is null);
drop policy if exists "admin ve documento do termo" on public.termos_doacao_documentos;
create policy "admin ve documento do termo" on public.termos_doacao_documentos for select to authenticated using ((select public.usuario_administrador()));

-- Impressão digital do que está sendo assinado: se qualquer letra mudar, o código muda
create or replace function public.termo_codigo(t public.termos_doacao) returns text
language sql stable set search_path = '' as $$
  select encode(sha256(convert_to(jsonb_build_array(t.numero, t.tipo, t.pessoa_nome, t.itens, to_char(t.data_entrega, 'YYYY-MM-DD'), t.observacoes, t.texto)::text, 'UTF8')), 'hex')
$$;
revoke all on function public.termo_codigo(public.termos_doacao) from public, anon, authenticated;

create or replace function public.termo_traco_ok(p text) returns boolean language sql immutable set search_path = '' as $$
  select p is not null and length(p) between 40 and 20000 and p ~ '^M[ML0-9 ]+$'
$$;
revoke all on function public.termo_traco_ok(text) from public, anon, authenticated;

-- O que a pessoa vê pelo link (sem telefone, sem e-mail da equipe, documento mascarado)
create or replace function public.termo_publico(p_token uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare t public.termos_doacao;
begin
  select * into t from public.termos_doacao where token = p_token;
  if t.id is null then return null; end if;
  if t.cancelado_em is not null then return json_build_object('numero', t.numero, 'cancelado', true); end if;
  return json_build_object('numero', t.numero, 'tipo', t.tipo, 'pessoa_nome', t.pessoa_nome, 'itens', t.itens, 'data_entrega', t.data_entrega, 'observacoes', t.observacoes,
    'texto', t.texto, 'codigo', public.termo_codigo(t), 'pessoa_assinante', t.pessoa_assinante, 'pessoa_documento', t.pessoa_documento, 'pessoa_assinatura', t.pessoa_assinatura,
    'pessoa_assinou_em', t.pessoa_assinou_em, 'pessoa_ip', t.pessoa_ip, 'pessoa_aparelho', t.pessoa_aparelho,
    'igreja_assinante', t.igreja_assinante, 'igreja_cargo', t.igreja_cargo, 'igreja_assinatura', t.igreja_assinatura, 'igreja_assinou_em', t.igreja_assinou_em);
end $$;
revoke all on function public.termo_publico(uuid) from public;
grant execute on function public.termo_publico(uuid) to anon, authenticated;

-- Assinatura da pessoa. p_codigo = código do texto que ela leu: se a equipe corrigiu o termo nesse meio-tempo, pede para ler de novo.
create or replace function public.termo_assinar(p_token uuid, p_codigo text, p_nome text, p_documento text, p_assinatura text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  t public.termos_doacao;
  h json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  nome text := trim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  doc text := upper(regexp_replace(coalesce(p_documento, ''), '[^0-9A-Za-z]', '', 'g'));
begin
  select * into t from public.termos_doacao where token = p_token for update;
  if t.id is null or t.cancelado_em is not null then return json_build_object('ok', false, 'motivo', 'link'); end if;
  if t.pessoa_assinou_em is not null then return json_build_object('ok', false, 'motivo', 'ja_assinado'); end if;
  if p_codigo is distinct from public.termo_codigo(t) then return json_build_object('ok', false, 'motivo', 'mudou'); end if;
  if length(nome) not between 5 and 120 or nome !~ ' ' then return json_build_object('ok', false, 'motivo', 'nome'); end if;
  if doc !~ '^([0-9]{11}|[0-9A-Z]{12}[0-9]{2})$' then return json_build_object('ok', false, 'motivo', 'documento'); end if;
  if not public.termo_traco_ok(p_assinatura) then return json_build_object('ok', false, 'motivo', 'assinatura'); end if;
  update public.termos_doacao set
    codigo = p_codigo, pessoa_assinante = nome, pessoa_assinatura = p_assinatura, pessoa_assinou_em = now(),
    pessoa_documento = case when length(doc) = 11 then '***.' || substr(doc, 4, 3) || '.' || substr(doc, 7, 3) || '-**'
      else substr(doc, 1, 2) || '.' || substr(doc, 3, 3) || '.' || substr(doc, 6, 3) || '/' || substr(doc, 9, 4) || '-' || substr(doc, 13, 2) end,
    pessoa_ip = left(coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), ''), 45),
    pessoa_aparelho = left(coalesce(h->>'user-agent', ''), 300)
  where id = t.id;
  insert into public.termos_doacao_documentos (termo_id, documento) values (t.id, doc);
  return json_build_object('ok', true);
end $$;
revoke all on function public.termo_assinar(uuid, text, text, text, text) from public;
grant execute on function public.termo_assinar(uuid, text, text, text, text) to anon, authenticated;

-- Assinatura de quem representa a igreja (precisa estar com login liberado)
create or replace function public.termo_assinar_igreja(p_id uuid, p_nome text, p_cargo text, p_assinatura text) returns json
language plpgsql security definer set search_path = '' as $$
declare t public.termos_doacao;
begin
  if not public.usuario_autorizado() then raise exception 'sem acesso' using errcode = '42501'; end if;
  select * into t from public.termos_doacao where id = p_id for update;
  if t.id is null or t.cancelado_em is not null then return json_build_object('ok', false, 'motivo', 'link'); end if;
  if t.igreja_assinou_em is not null then return json_build_object('ok', false, 'motivo', 'ja_assinado'); end if;
  if length(trim(coalesce(p_nome, ''))) not between 5 and 120 or length(trim(coalesce(p_cargo, ''))) not between 2 and 60 then return json_build_object('ok', false, 'motivo', 'nome'); end if;
  if not public.termo_traco_ok(p_assinatura) then return json_build_object('ok', false, 'motivo', 'assinatura'); end if;
  update public.termos_doacao set codigo = public.termo_codigo(t), igreja_assinante = trim(p_nome), igreja_cargo = trim(p_cargo), igreja_assinatura = p_assinatura,
    igreja_assinou_em = now(), igreja_email = coalesce(auth.jwt()->>'email', '') where id = t.id;
  return json_build_object('ok', true);
end $$;
revoke all on function public.termo_assinar_igreja(uuid, text, text, text) from public, anon;
grant execute on function public.termo_assinar_igreja(uuid, text, text, text) to authenticated;

-- Cancelar: o link para de funcionar, mas o registro fica guardado
create or replace function public.termo_cancelar(p_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
begin
  if not public.usuario_autorizado() then raise exception 'sem acesso' using errcode = '42501'; end if;
  if exists (select 1 from public.termos_doacao where id = p_id and pessoa_assinou_em is not null) and not public.usuario_administrador() then
    return json_build_object('ok', false, 'motivo', 'admin'); end if;
  update public.termos_doacao set cancelado_em = now(), cancelado_por = coalesce(auth.jwt()->>'email', '') where id = p_id and cancelado_em is null and patrimonio_em is null;
  if not found then return json_build_object('ok', false, 'motivo', 'patrimonio'); end if;
  return json_build_object('ok', true);
end $$;
revoke all on function public.termo_cancelar(uuid) from public, anon;
grant execute on function public.termo_cancelar(uuid) to authenticated;

-- Leva o termo assinado para o inventário, uma vez só.
-- recebida: inclui os itens escolhidos (p_itens = [{"i": posição, "categoria": "som"}]); entregue: dá baixa (ou diminui a quantidade) dos itens do inventário.
create or replace function public.termo_patrimonio(p_id uuid, p_local text, p_itens jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare
  t public.termos_doacao;
  e jsonb; it jsonb; b public.patrimonio; n int := 0;
begin
  if not public.usuario_autorizado() then raise exception 'sem acesso' using errcode = '42501'; end if;
  select * into t from public.termos_doacao where id = p_id for update;
  if t.id is null or t.cancelado_em is not null or t.pessoa_assinou_em is null or t.patrimonio_em is not null then return json_build_object('ok', false, 'motivo', 'situacao'); end if;
  if t.tipo = 'recebida' then
    for e in select value from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) loop
      it := t.itens -> (e->>'i')::int;
      if it is null then continue; end if;
      if it->>'bem_id' is not null then
        update public.patrimonio set termo_id = t.id, origem = 'doacao', origem_nome = t.pessoa_nome, adquirido_em = t.data_entrega, forma_pagamento = null where id = (it->>'bem_id')::uuid;
      else
        insert into public.patrimonio (nome, categoria, quantidade, local, estado, valor, origem, origem_nome, adquirido_em, termo_id)
        values (it->>'nome', coalesce(e->>'categoria', 'outros'), (it->>'quantidade')::int, left(trim(coalesce(p_local, '')), 80), it->>'estado', (it->>'valor')::numeric, 'doacao', t.pessoa_nome, t.data_entrega, t.id);
      end if;
      n := n + 1;
    end loop;
  else
    for it in select value from jsonb_array_elements(t.itens) where value->>'bem_id' is not null loop
      select * into b from public.patrimonio where id = (it->>'bem_id')::uuid and situacao <> 'baixado' for update;
      if b.id is null then continue; end if;
      if b.quantidade > (it->>'quantidade')::int then
        update public.patrimonio set quantidade = b.quantidade - (it->>'quantidade')::int,
          observacoes = left(trim(both E'\n' from b.observacoes || E'\n' || (it->>'quantidade') || ' un. doadas para ' || t.pessoa_nome || ' (termo ' || t.numero || ')'), 1000) where id = b.id;
      else
        update public.patrimonio set situacao = 'baixado', baixa_em = t.data_entrega, baixa_motivo = left('Doado para ' || t.pessoa_nome || ' (termo ' || t.numero || ')', 300),
          emprestado_id = null, emprestado_nome = '', devolver_em = null, termo_id = t.id where id = b.id;
      end if;
      n := n + 1;
    end loop;
  end if;
  update public.termos_doacao set patrimonio_em = now() where id = t.id;
  return json_build_object('ok', true, 'itens', n);
end $$;
revoke all on function public.termo_patrimonio(uuid, text, jsonb) from public, anon;
grant execute on function public.termo_patrimonio(uuid, text, jsonb) to authenticated;

-- Conferência: deve mostrar 5 e 5
select (select count(*) from pg_policies where schemaname = 'public' and tablename like 'termos_doacao%') as regras,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('termo_publico', 'termo_assinar', 'termo_assinar_igreja', 'termo_cancelar', 'termo_patrimonio')) as funcoes;
