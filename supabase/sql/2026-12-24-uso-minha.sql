-- 2026-12-24 · Relatório de uso da Minha Somos Um (pedido do Anderson)
-- 1. minha_uso: por pessoa e por dia, quantas vezes abriu, se abriu pelo ícone instalado e quantas vezes compartilhou.
-- 2. minha_uso_marcar(): a própria página marca (precisa do link pessoal válido; no máximo 50 por dia de cada tipo).
-- 3. minha_uso_relatorio(): só a equipe do app vê. Devolve tudo já somado, sem o limite de 1.000 linhas.
-- A contagem começa quando este arquivo é aplicado. Pode rodar mais de uma vez sem perder nada.

create table if not exists public.minha_uso (
  membro_id uuid not null references public.membros(id) on delete cascade,
  dia date not null,
  tipo text not null check (tipo in ('abriu', 'instalado', 'versiculo', 'versiculo_texto', 'convite')),
  vezes integer not null default 1,
  primary key (membro_id, dia, tipo)
);
create index if not exists minha_uso_dia on public.minha_uso (dia);
-- Ninguém lê nem grava direto na tabela: só pelas duas funções abaixo
alter table public.minha_uso enable row level security;
revoke all on public.minha_uso from anon, authenticated;

create or replace function public.minha_uso_marcar(p_token uuid, p_tipo text)
returns void language sql security definer set search_path = public as $$
  insert into public.minha_uso as u (membro_id, dia, tipo)
  select m.id, (now() at time zone 'America/Sao_Paulo')::date, p_tipo
    from public.membros m
   where m.token_link = p_token and m.situacao = 'ativo'
     and p_tipo in ('abriu', 'instalado', 'versiculo', 'versiculo_texto', 'convite')
  on conflict (membro_id, dia, tipo) do update set vezes = u.vezes + 1 where u.vezes < 50;
$$;
revoke all on function public.minha_uso_marcar(uuid, text) from public;
grant execute on function public.minha_uso_marcar(uuid, text) to anon, authenticated;

create or replace function public.minha_uso_relatorio()
returns json language plpgsql stable security definer set search_path = public as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not public.usuario_autorizado() then return null; end if;
  return json_build_object(
    'desde', (select min(dia) from public.minha_uso),
    'pessoas', (select coalesce(json_agg(p), '[]'::json) from (
      select membro_id, min(dia) filter (where tipo = 'instalado') as instalou,
             count(*) filter (where tipo = 'abriu' and dia > hoje - 30) as dias
        from public.minha_uso group by membro_id) p),
    'compartilhou', (select coalesce(json_agg(c), '[]'::json) from (
      select tipo, sum(vezes)::int as total, coalesce(sum(vezes) filter (where dia >= date_trunc('month', hoje)::date), 0)::int as mes,
             count(distinct membro_id)::int as pessoas
        from public.minha_uso where tipo in ('versiculo', 'versiculo_texto', 'convite') group by tipo) c),
    'versiculo_pessoas', (select count(distinct membro_id)::int from public.minha_uso where tipo in ('versiculo', 'versiculo_texto')),
    'semanas', (select json_agg(s order by s.ini) from (
      select g::date as ini, (select count(distinct u.membro_id)::int from public.minha_uso u
                               where u.tipo = 'abriu' and u.dia between g::date and g::date + 6) as pessoas
        from generate_series(date_trunc('week', hoje)::date - 49, date_trunc('week', hoje)::date, interval '7 days') g) s)
  );
end $$;
revoke all on function public.minha_uso_relatorio() from public, anon;
grant execute on function public.minha_uso_relatorio() to authenticated;
