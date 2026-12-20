-- 2026-12-20 · Retrospectiva do ano (Anderson: "vamos fazer todas")
-- 1. retrospectiva_igreja(ano): números do ano para o Painel do pastor (só equipe logada).
-- 2. minha_retrospectiva(token, ano): "Seu ano na Somos Um" na Minha Somos Um (só a própria pessoa, pelo link pessoal).
-- Só leitura: nenhuma tabela nova. Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

-- Quantas vezes cada nome foi escalado no ano (cultos.data.assign = { funcao: [nomes] })
create or replace function public.retro_escalados(p_ano int)
returns table (nome text, funcao text, dia date)
language sql stable security definer set search_path = public as $$
  select public.minha_norm(n), a.key, (c.data->>'date')::date
    from public.cultos c
    cross join lateral jsonb_each(case when jsonb_typeof(c.data->'assign') = 'object' then c.data->'assign' else '{}'::jsonb end) a
    cross join lateral jsonb_array_elements_text(case when jsonb_typeof(a.value) = 'array' then a.value else '[]'::jsonb end) n
   where c.data->>'date' ~ '^\d{4}-\d{2}-\d{2}$'
     and extract(year from (c.data->>'date')::date) = p_ano
     and (c.data->>'date')::date <= public.presenca_hoje()
     and trim(n) <> '';
$$;
revoke all on function public.retro_escalados(int) from public, anon, authenticated;

create or replace function public.retrospectiva_igreja(p_ano int) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  ini date := make_date(p_ano, 1, 1);
  fim date := make_date(p_ano, 12, 31);
begin
  if not public.usuario_autorizado() then return null; end if;
  return json_build_object(
    'ano', p_ano,
    'cultos_escala', (select count(distinct dia) from public.retro_escalados(p_ano)),
    'servicos', (select count(*) from public.retro_escalados(p_ano)),
    'servidores', (select count(distinct nome) from public.retro_escalados(p_ano)),
    'presencas', (select count(*) from public.presencas p where p.data between ini and fim),
    'pessoas_presentes', (select count(distinct coalesce(p.membro_id::text, p.nome_informado)) from public.presencas p where p.data between ini and fim),
    'encontros', (select count(distinct (p.atividade_id, p.data)) from public.presencas p where p.data between ini and fim),
    'apresentacoes', (select count(*) from public.certificados c where c.tipo = 'apresentacao' and c.data between ini and fim),
    'eventos', (select count(distinct i.evento) from public.inscricoes_evento i where extract(year from i.criado_em) = p_ano),
    'inscritos', (select coalesce(sum(1 + jsonb_array_length(coalesce(i.acompanhantes, '[]'::jsonb))), 0) from public.inscricoes_evento i where extract(year from i.criado_em) = p_ano),
    'oracoes', (select count(*) from public.pedidos_oracao o where extract(year from o.criado_em) = p_ano),
    'oracoes_respondidas', (select count(*) from public.pedidos_oracao o where extract(year from o.criado_em) = p_ano and o.situacao = 'respondido'),
    'capitulos', (select count(*) from public.leitura_marcas l where extract(year from l.lido_em) = p_ano),
    'leitores', (select count(distinct l.membro_id) from public.leitura_marcas l where extract(year from l.lido_em) = p_ano),
    'testemunhos', (select count(*) from public.minha_recados r where r.tipo = 'testemunho' and extract(year from r.criado_em) = p_ano)
  );
end $$;
revoke all on function public.retrospectiva_igreja(int) from public, anon;
grant execute on function public.retrospectiva_igreja(int) to authenticated;

create or replace function public.minha_retrospectiva(p_token uuid, p_ano int) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  m public.membros;
  v jsonb;
  nomes text[];
  tel8 text;
  ini date := make_date(p_ano, 1, 1);
  fim date := make_date(p_ano, 12, 31);
  servicos int := 0; funcoes text[] := '{}';
begin
  select * into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return null; end if;
  tel8 := right(regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g'), 8);
  if length(tel8) < 8 then tel8 := null; end if;

  select data into v from public.voluntarios where data->>'membro_id' = m.id::text limit 1;
  if v is not null then
    select array_agg(public.minha_norm(x)) into nomes
      from (select v->>'nome' as x union select jsonb_array_elements_text(coalesce(v->'apelidos', '[]'::jsonb))) t;
    select count(*), coalesce(array_agg(distinct e.funcao), '{}') into servicos, funcoes
      from public.retro_escalados(p_ano) e where e.nome = any (nomes);
  end if;

  return json_build_object(
    'ano', p_ano,
    'nome', split_part(trim(m.nome), ' ', 1),
    'presencas', (select count(distinct (p.atividade_id, p.data)) from public.presencas p where p.membro_id = m.id and p.data between ini and fim),
    'servicos', servicos,
    'funcoes', funcoes,
    'capitulos', (select count(*) from public.leitura_marcas l where l.membro_id = m.id and extract(year from l.lido_em) = p_ano),
    'eventos', case when tel8 is null then 0 else (select count(distinct i.evento) from public.inscricoes_evento i
                 where right(regexp_replace(i.telefone, '\D', '', 'g'), 8) = tel8 and extract(year from i.criado_em) = p_ano) end,
    'batismo', coalesce(m.data_batismo between ini and fim, false),
    'aceitou', coalesce(m.aceitou_jesus between ini and fim, false),
    'testemunhos', (select count(*) from public.minha_recados r where r.membro_id = m.id and r.tipo = 'testemunho' and extract(year from r.criado_em) = p_ano)
  );
end $$;
revoke all on function public.minha_retrospectiva(uuid, int) from public;
grant execute on function public.minha_retrospectiva(uuid, int) to anon, authenticated;
