-- "Minha Somos Um" (minha.html?p=<id do membro>): página pessoal do membro, sem login.
-- O link tem o id do cadastro (impossível de adivinhar). A função devolve só o necessário:
-- nome, aniversário (dia/mês), as próximas escalas da pessoa e o que falta no cadastro.
create or replace function public.minha_norm(t text) returns text language sql immutable set search_path = '' as $$
  select trim(regexp_replace(lower(translate(coalesce(t, ''),
    'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ', 'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC')), '\s+', ' ', 'g'))
$$;

create or replace function public.minha_somos_um(p_id uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  m public.membros;
  v jsonb;
  nomes text[];
  escalas json := '[]'::json;
begin
  select * into m from public.membros where id = p_id and situacao = 'ativo';
  if m.id is null then return null; end if;

  select data into v from public.voluntarios
   where data->>'membro_id' = p_id::text and coalesce((data->>'ativo')::boolean, true) limit 1;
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
