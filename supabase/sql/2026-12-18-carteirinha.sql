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
