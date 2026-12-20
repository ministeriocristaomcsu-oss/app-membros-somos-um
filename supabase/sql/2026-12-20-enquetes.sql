-- 2026-12-20 · Enquetes e votação (Anderson: "vamos fazer todas")
-- A secretaria cria a pergunta no Painel; cada membro vota UMA vez pela Minha Somos Um (link pessoal ou /eu).
-- Voto secreto: a equipe vê só a contagem (função enquete_resultados), nunca quem votou em quê.
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.enquetes (
  id uuid primary key default gen_random_uuid(),
  pergunta text not null check (length(trim(pergunta)) between 3 and 200),
  opcoes text[] not null check (cardinality(opcoes) between 2 and 8),
  so_membros boolean not null default true,            -- true: só membros (batizados/categoria membro); false: todos com link
  mostrar_resultado boolean not null default true,     -- membro vê o resultado depois de votar
  fim date,
  ativo boolean not null default true,
  criado_por text not null default coalesce(auth.jwt()->>'email', ''),
  criado_em timestamptz not null default now()
);
create table if not exists public.enquete_votos (
  enquete_id uuid not null references public.enquetes(id) on delete cascade,
  membro_id uuid not null references public.membros(id) on delete cascade,
  opcao int not null check (opcao between 0 and 7),
  votado_em timestamptz not null default now(),
  primary key (enquete_id, membro_id)
);
alter table public.enquetes enable row level security;
alter table public.enquete_votos enable row level security;
drop policy if exists "equipe enquetes" on public.enquetes;
create policy "equipe enquetes" on public.enquetes for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
revoke all on public.enquetes from anon;
grant select, insert, update, delete on public.enquetes to authenticated;
revoke all on public.enquete_votos from anon, authenticated; -- ninguém lê votos direto (voto secreto)

create or replace function public.enquete_contagem(p_enquete uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('total', (select count(*) from public.enquete_votos v where v.enquete_id = p_enquete),
    'votos', (select coalesce(json_agg(c order by i), '[]'::json) from (
      select i, (select count(*) from public.enquete_votos v where v.enquete_id = p_enquete and v.opcao = i) c
        from generate_series(0, (select cardinality(opcoes) - 1 from public.enquetes where id = p_enquete)) i) x));
$$;
revoke all on function public.enquete_contagem(uuid) from public, anon, authenticated;

-- Equipe: resultados de todas as enquetes (só números)
create or replace function public.enquete_resultados() returns json
language sql stable security definer set search_path = public as $$
  select case when public.usuario_autorizado() then
    (select coalesce(json_object_agg(e.id, public.enquete_contagem(e.id)), '{}'::json) from public.enquetes e) end;
$$;
revoke all on function public.enquete_resultados() from public, anon;
grant execute on function public.enquete_resultados() to authenticated;

-- Membro: enquetes abertas para ele, o voto dele e (se permitido e já votou) o resultado
create or replace function public.minha_enquetes(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  m public.membros;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select * into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return null; end if;
  return (select coalesce(json_agg(json_build_object('id', e.id, 'pergunta', e.pergunta, 'opcoes', e.opcoes, 'fim', e.fim, 'meu_voto', v.opcao,
            'resultado', case when e.mostrar_resultado and v.opcao is not null then public.enquete_contagem(e.id) end) order by e.criado_em desc), '[]'::json)
    from public.enquetes e
    left join public.enquete_votos v on v.enquete_id = e.id and v.membro_id = m.id
   where e.ativo and (e.fim is null or e.fim >= hoje)
     and (not e.so_membros or (m.categoria in ('membro', 'obreiro', 'lider', 'pastor') and coalesce(m.nascimento, date '1900-01-01') <= current_date - interval '12 years')));
end $$;
revoke all on function public.minha_enquetes(uuid) from public;
grant execute on function public.minha_enquetes(uuid) to anon, authenticated;

-- Membro vota (pode trocar o voto enquanto a enquete estiver aberta)
create or replace function public.minha_votar(p_token uuid, p_enquete uuid, p_opcao int) returns json
language plpgsql security definer set search_path = public as $$
declare
  m public.membros;
  e public.enquetes;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select * into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return json_build_object('erro', 'link'); end if;
  select * into e from public.enquetes where id = p_enquete and ativo and (fim is null or fim >= hoje);
  if e.id is null then return json_build_object('erro', 'encerrada'); end if;
  if e.so_membros and not (m.categoria in ('membro', 'obreiro', 'lider', 'pastor') and coalesce(m.nascimento, date '1900-01-01') <= current_date - interval '12 years') then
    return json_build_object('erro', 'so_membros');
  end if;
  if p_opcao is null or p_opcao < 0 or p_opcao >= cardinality(e.opcoes) then return json_build_object('erro', 'opcao'); end if;
  insert into public.enquete_votos (enquete_id, membro_id, opcao) values (e.id, m.id, p_opcao)
  on conflict (enquete_id, membro_id) do update set opcao = excluded.opcao, votado_em = now();
  return json_build_object('ok', true, 'resultado', case when e.mostrar_resultado then public.enquete_contagem(e.id) end);
end $$;
revoke all on function public.minha_votar(uuid, uuid, int) from public;
grant execute on function public.minha_votar(uuid, uuid, int) to anon, authenticated;
