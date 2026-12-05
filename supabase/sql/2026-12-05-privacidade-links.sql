-- 2026-12-05 · Privacidade dos links pessoais e da presença por QR
-- Antes: o telefone + código do cartaz devolvia o id interno do membro e dos filhos,
-- e esse id abria a "Minha Somos Um" (nome completo + aniversário).
-- Agora: a presença devolve só primeiro nome + posição na lista, e os links
-- minha.html / atualizar.html usam um token próprio (membros.token_link) que pode ser trocado.

-- 1. Token próprio para os links pessoais
alter table public.membros add column if not exists token_link uuid not null default gen_random_uuid();
create unique index if not exists membros_token_link_key on public.membros (token_link);

-- 2. Minha Somos Um pelo token (o id do membro deixa de abrir a página)
drop function if exists public.minha_somos_um(uuid);
create function public.minha_somos_um(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  m public.membros;
  v jsonb;
  nomes text[];
  escalas json := '[]'::json;
begin
  select * into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return null; end if;

  select data into v from public.voluntarios
   where data->>'membro_id' = m.id::text and coalesce((data->>'ativo')::boolean, true) limit 1;
  if v is not null then
    select array_agg(public.minha_norm(x)) into nomes
      from (select v->>'nome' as x union select jsonb_array_elements_text(coalesce(v->'apelidos', '[]'::jsonb))) t;
    select coalesce(json_agg(json_build_object('data', c.data->>'date', 'culto', c.data->>'nome', 'hora', c.data->>'hora', 'funcao', a.key)
             order by c.data->>'date'), '[]'::json) into escalas
      from public.cultos c
      cross join lateral jsonb_each(case when jsonb_typeof(c.data->'assign') = 'object' then c.data->'assign' else '{}'::jsonb end) a
      cross join lateral jsonb_array_elements_text(case when jsonb_typeof(a.value) = 'array' then a.value else '[]'::jsonb end) n
     where c.data->>'date' ~ '^\d{4}-\d{2}-\d{2}$'
       and (c.data->>'date')::date between public.presenca_hoje() and public.presenca_hoje() + 60
       and public.minha_norm(n) = any (nomes);
  end if;

  return json_build_object(
    'nome', trim(m.nome),
    'aniversario', to_char(m.nascimento, 'DD/MM'),
    'voluntario', v is not null,
    'escalas', escalas,
    'falta', array_remove(array[
      case when m.nascimento is null then 'nascimento' end,
      case when m.estado_civil in ('casado', 'uniao_estavel') and m.casamento is null then 'casamento' end,
      case when coalesce(m.endereco, '') = '' or coalesce(m.numero, '') = '' then 'endereco' end,
      case when coalesce(m.foto, '') = '' then 'foto' end,
      case when m.autoriza_imagem_publica is null then 'imagem' end,
      case when coalesce(m.email, '') = '' then 'email' end
    ], null)
  );
end $$;
revoke all on function public.minha_somos_um(uuid) from public;
grant execute on function public.minha_somos_um(uuid) to anon, authenticated;

-- 3. Pedido de atualização vindo do link pessoal: o formulário manda o token,
--    o banco troca pelo id do membro. Qualquer outro valor vira pedido avulso.
create or replace function public.pedido_resolver_token() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.pedido_para is not null then
    new.pedido_para := (select m.id from public.membros m where m.token_link = new.pedido_para);
  end if;
  return new;
end $$;
revoke all on function public.pedido_resolver_token() from public, anon, authenticated;
drop trigger if exists pedido_resolver_token on public.atualizacoes_cadastrais;
create trigger pedido_resolver_token before insert on public.atualizacoes_cadastrais
  for each row execute function public.pedido_resolver_token();

-- 4. Presença por QR: lista interna (com id) fica fechada; o público só vê posição + primeiro nome,
--    e só no dia da atividade.
create or replace function public.presenca_familia_interna(p_codigo text, p_telefone text)
returns table (pos int, id uuid, nome text, titular boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_tel text := right(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g'), 8);
begin
  if length(v_tel) < 8 or not exists (
    select 1 from public.atividades a where a.codigo = p_codigo and a.ativa
      and (a.dia_semana is null or extract(dow from public.presenca_hoje()) = a.dia_semana)
  ) then return; end if;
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
revoke all on function public.presenca_familia_interna(text, text) from public, anon, authenticated;

drop function if exists public.presenca_familia(text, text);
create function public.presenca_familia(p_codigo text, p_telefone text)
returns table (pos int, nome text, titular boolean)
language sql stable security definer set search_path = '' as $$
  select f.pos, f.nome, f.titular from public.presenca_familia_interna(p_codigo, p_telefone) f order by f.pos
$$;
revoke all on function public.presenca_familia(text, text) from public;
grant execute on function public.presenca_familia(text, text) to anon, authenticated;

drop function if exists public.presenca_registrar(text, text, uuid[], text);
create function public.presenca_registrar(p_codigo text, p_telefone text, p_pos int[], p_nome text default '')
returns json language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  a public.atividades;
  v_dia date := public.presenca_hoje();
  v_nomes text[];
  v_tel text := left(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g'), 15);
begin
  select * into a from public.atividades x where x.codigo = p_codigo and x.ativa;
  if a.id is null then return json_build_object('ok', false, 'motivo', 'codigo'); end if;
  if a.dia_semana is not null and extract(dow from v_dia) <> a.dia_semana then
    return json_build_object('ok', false, 'motivo', 'dia');
  end if;
  if coalesce(array_length(p_pos, 1), 0) > 0 then
    insert into public.presencas (atividade_id, data, membro_id, telefone_informado, origem)
      select a.id, v_dia, f.id, v_tel, 'qrcode' from public.presenca_familia_interna(p_codigo, p_telefone) f where f.pos = any (p_pos)
      on conflict do nothing;
    select array_agg(f.nome order by f.pos) into v_nomes from public.presenca_familia_interna(p_codigo, p_telefone) f where f.pos = any (p_pos);
    if v_nomes is null then return json_build_object('ok', false, 'motivo', 'pessoa'); end if;
    return json_build_object('ok', true, 'atividade', a.nome, 'nomes', v_nomes);
  end if;
  -- Sem cadastro: guarda o nome para a secretaria ligar ao membro depois
  if length(trim(coalesce(p_nome, ''))) < 3 or length(v_tel) < 10 then return json_build_object('ok', false, 'motivo', 'nome'); end if;
  if not exists (select 1 from public.presencas p where p.atividade_id = a.id and p.data = v_dia and p.membro_id is null and p.telefone_informado = v_tel) then
    insert into public.presencas (atividade_id, data, nome_informado, telefone_informado, origem)
      values (a.id, v_dia, left(trim(p_nome), 80), v_tel, 'qrcode');
  end if;
  return json_build_object('ok', true, 'atividade', a.nome, 'nomes', array[split_part(trim(p_nome), ' ', 1)], 'sem_cadastro', true);
end $$;
revoke all on function public.presenca_registrar(text, text, int[], text) from public;
grant execute on function public.presenca_registrar(text, text, int[], text) to anon, authenticated;

notify pgrst, 'reload schema';
