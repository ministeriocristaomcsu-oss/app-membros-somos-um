-- 2026-12-20 · Quem já usa o app (quadro de adesão no Painel)
-- 1. membros.minha_visto_em: última vez que a pessoa abriu a Minha Somos Um (a página marca sozinha, no máximo 1x por hora)
-- 2. Preenche com o que já existe (avisos ligados, recados, leitura, Semeie na Casa, entrada pelo /eu)
-- 3. adesao_sinais(): só a equipe do app vê quem ligou os avisos no celular
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

alter table public.membros add column if not exists minha_visto_em timestamptz;

create or replace function public.minha_visto(p_token uuid)
returns void language sql security definer set search_path = public as $$
  update public.membros set minha_visto_em = now()
  where token_link = p_token and (minha_visto_em is null or minha_visto_em < now() - interval '1 hour');
$$;
revoke all on function public.minha_visto(uuid) from public;
grant execute on function public.minha_visto(uuid) to anon, authenticated;

-- O que já mostra que a pessoa abriu a Minha Somos Um antes de hoje
update public.membros m set minha_visto_em = s.em
from (
  select membro_id, max(em) em from (
    select membro_id, atualizado_em em from public.push_inscricoes
    union all select membro_id, criado_em from public.minha_recados
    union all select membro_id, lido_em from public.leitura_marcas
    union all select membro_id, criado_em from public.minha_semeaduras
    union all select membro_id, usado_em from public.minha_entrar_codigos where usado_em is not null
  ) x where membro_id is not null group by membro_id
) s
where s.membro_id = m.id and (m.minha_visto_em is null or m.minha_visto_em < s.em);

create or replace function public.adesao_sinais()
returns table (membro_id uuid, avisos boolean)
language sql stable security definer set search_path = public as $$
  select distinct p.membro_id, true from public.push_inscricoes p
  where p.membro_id is not null and (select public.usuario_autorizado());
$$;
revoke all on function public.adesao_sinais() from public, anon;
grant execute on function public.adesao_sinais() to authenticated;
