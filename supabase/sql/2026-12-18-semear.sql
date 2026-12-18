-- "Semeie na Casa" (18/12/2026): bloco de dízimos e ofertas na Minha Somos Um.
-- 1. minha_semear(p_token): só para quem tem o link pessoal. Devolve APENAS porcentagens da igreja
--    (a % da meta só quando os tesoureiros ligam em Tesouraria → "Mostrar a % da meta")
--    (quanto da casa do mês já está coberto e para onde vai o dinheiro), nunca valores nem nomes,
--    e se a própria pessoa já teve dízimo/oferta lançado este mês (só ela vê).
-- 2. minha_semeaduras + minha_semear_aviso: o "Já fiz o Pix" / "Vou contribuir no culto" / "Vou levar alimentos" da pessoa vira um aviso que SÓ os
--    tesoureiros veem na Tesouraria, com o botão "Lançar" (liga o lançamento ao cadastro do membro).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.minha_semeaduras (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references public.membros (id) on delete cascade,
  tipo text not null check (tipo in ('dizimo', 'oferta', 'missoes', 'social')),
  valor numeric(12,2) check (valor is null or (valor > 0 and valor < 1000000)),
  forma_pagamento text not null default 'pix' check (forma_pagamento in ('pix', 'dinheiro', 'debito', 'credito', 'alimento')),
  itens text not null default '' check (length(itens) <= 300),
  criado_em timestamptz not null default now(),
  situacao text not null default 'novo' check (situacao in ('novo', 'lancado', 'dispensado')),
  lancamento_id text references public.tesouraria_lancamentos (id) on delete set null,
  resolvido_por text not null default ''
);
create index if not exists minha_semeaduras_novas on public.minha_semeaduras (situacao, criado_em desc);
alter table public.minha_semeaduras enable row level security;
drop policy if exists "tesoureiros semeaduras" on public.minha_semeaduras;
create policy "tesoureiros semeaduras" on public.minha_semeaduras for all to authenticated
  using ((select public.usuario_tesoureiro())) with check ((select public.usuario_tesoureiro()));
revoke all on public.minha_semeaduras from anon;
grant select, insert, update, delete on public.minha_semeaduras to authenticated;

-- Chave liga/desliga da porcentagem (começa DESLIGADA; tesoureiros ligam na Tesouraria)
create table if not exists public.tesouraria_config (
  chave text primary key,
  valor boolean not null default false,
  atualizado_em timestamptz not null default now(),
  atualizado_por text not null default ''
);
insert into public.tesouraria_config (chave, valor) values ('minha_mostrar_pct', false) on conflict (chave) do nothing;
alter table public.tesouraria_config enable row level security;
drop policy if exists "tesoureiros config" on public.tesouraria_config;
create policy "tesoureiros config" on public.tesouraria_config for all to authenticated
  using ((select public.usuario_tesoureiro())) with check ((select public.usuario_tesoureiro()));
revoke all on public.tesouraria_config from anon;
grant select, insert, update on public.tesouraria_config to authenticated;

-- Porcentagens da casa + agradecimento pessoal
create or replace function public.minha_semear(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  m public.membros;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  ini date := date_trunc('month', hoje)::date;
  meta numeric; entrou numeric; ult date; total_ult numeric;
  destinos json;
begin
  select * into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return null; end if;

  -- Meta do mês = média do que a igreja gastou nos últimos 3 meses fechados (sem contar o mês atual).
  -- Sem histórico, usa as contas fixas.
  select avg(s) into meta from (
    select sum(valor) s from public.tesouraria_lancamentos
     where tipo = 'saida' and data >= (ini - interval '3 months') and data < ini
     group by date_trunc('month', data)) t;
  if coalesce(meta, 0) <= 0 then
    select sum(valor) into meta from public.tesouraria_contas_fixas where ativa and tipo = 'saida';
  end if;
  select coalesce(sum(valor), 0) into entrou from public.tesouraria_lancamentos
   where tipo = 'entrada' and categoria in ('Dízimos', 'Ofertas', 'Doações') and data >= ini and data <= hoje;

  -- Para onde vai: último mês fechado, em porcentagem, agrupado em palavras simples
  ult := (ini - interval '1 month')::date;
  select sum(valor) into total_ult from public.tesouraria_lancamentos where tipo = 'saida' and data >= ult and data < ini;
  if coalesce(total_ult, 0) > 0 then
    select json_agg(json_build_object('grupo', g, 'pct', round(100 * s / total_ult)) order by s desc) into destinos from (
      select case
               when categoria in ('Aluguel', 'Água', 'Luz', 'Telefone/Internet', 'Manutenção') then 'casa'
               when categoria = 'Ação Social' then 'social'
               when categoria in ('Materiais/Suprimentos', 'Oferta Pregadores/Cantores/Teatro') then 'cultos'
               else 'outros' end g, sum(valor) s
        from public.tesouraria_lancamentos where tipo = 'saida' and data >= ult and data < ini group by 1) x;
  end if;

  return json_build_object(
    'mes', to_char(ini, 'YYYY-MM'),
    'pct', case when coalesce(meta, 0) > 0 and coalesce((select valor from public.tesouraria_config where chave = 'minha_mostrar_pct'), false)
                then round(100 * entrou / meta) end,
    'destinos', coalesce(destinos, '[]'::json),
    'mes_destinos', to_char(ult, 'YYYY-MM'),
    'recebido', exists (select 1 from public.tesouraria_lancamentos l where l.membro_id = m.id and l.tipo = 'entrada' and l.data >= ini),
    'avisos', (select coalesce(json_agg(json_build_object('tipo', s.tipo, 'criado_em', s.criado_em) order by s.criado_em), '[]'::json)
                 from public.minha_semeaduras s where s.membro_id = m.id and s.criado_em >= ini and s.situacao <> 'dispensado')
  );
end $$;
revoke all on function public.minha_semear(uuid) from public;
grant execute on function public.minha_semear(uuid) to anon, authenticated;

-- "Já fiz o Pix": vira aviso para a tesouraria (no máximo 5 por dia por pessoa)
drop function if exists public.minha_semear_aviso(uuid, text, numeric);
create or replace function public.minha_semear_aviso(p_token uuid, p_tipo text, p_valor numeric, p_forma text default 'pix', p_itens text default '') returns json
language plpgsql volatile security definer set search_path = public as $$
declare m public.membros;
begin
  select * into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return json_build_object('ok', false, 'motivo', 'link'); end if;
  if p_tipo not in ('dizimo', 'oferta', 'missoes', 'social') then return json_build_object('ok', false, 'motivo', 'tipo'); end if;
  if p_forma not in ('pix', 'dinheiro', 'debito', 'credito', 'alimento') or (p_forma = 'alimento' and p_tipo <> 'social') then return json_build_object('ok', false, 'motivo', 'forma'); end if;
  if p_valor is not null and (p_valor <= 0 or p_valor >= 1000000) then return json_build_object('ok', false, 'motivo', 'valor'); end if;
  if (select count(*) from public.minha_semeaduras where membro_id = m.id and criado_em > now() - interval '1 day') >= 5 then
    return json_build_object('ok', false, 'motivo', 'limite');
  end if;
  insert into public.minha_semeaduras (membro_id, tipo, valor, forma_pagamento, itens)
  values (m.id, p_tipo, case when p_forma = 'alimento' then null else round(p_valor, 2) end, p_forma, left(trim(coalesce(p_itens, '')), 300));
  return json_build_object('ok', true);
end $$;
revoke all on function public.minha_semear_aviso(uuid, text, numeric, text, text) from public;
grant execute on function public.minha_semear_aviso(uuid, text, numeric, text, text) to anon, authenticated;
