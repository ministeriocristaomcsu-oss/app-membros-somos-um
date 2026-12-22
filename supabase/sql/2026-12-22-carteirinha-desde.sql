-- 2026-12-22 · Carteirinha: "Na família desde" usa o campo "Frequenta a igreja desde".
-- Sem esse campo, vale o ano do batismo, se foi depois da fundação da igreja (21/06/2021). Sem nenhum dos dois, fica vazio e a linha não aparece
-- (antes mostrava o ano em que a ficha entrou no app, que não é desde quando a pessoa frequenta).
-- A página pública de conferência (QR) segue mostrando só o ano. Pode repetir sem problema.
create or replace function public.minha_carteirinha(p_token uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'nome', trim(m.nome),
    'categoria', m.categoria,
    'batizado', coalesce(m.batizado, false),
    'data_batismo', m.data_batismo,
    'desde', coalesce(left(m.frequenta_desde, 4)::int, case when m.data_batismo >= date '2021-06-21' then extract(year from m.data_batismo)::int end),
    'frequenta_desde', m.frequenta_desde,
    'nascimento', m.nascimento,
    'codigo', m.cartao_codigo,
    'tem_foto', coalesce(m.foto, '') <> ''
  ) from public.membros m where m.token_link = p_token and m.situacao = 'ativo';
$$;

create or replace function public.carteirinha_conferir(p_codigo text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'nome', split_part(trim(m.nome), ' ', 1) ||
            case when position(' ' in trim(m.nome)) > 0 then ' ' || left(regexp_replace(trim(m.nome), '^.* ', ''), 1) || '.' else '' end,
    'categoria', m.categoria,
    'ativo', m.situacao = 'ativo',
    'desde', coalesce(left(m.frequenta_desde, 4)::int, case when m.data_batismo >= date '2021-06-21' then extract(year from m.data_batismo)::int end)
  ) from public.membros m where m.cartao_codigo = upper(trim(p_codigo)) and length(trim(p_codigo)) = 10;
$$;
