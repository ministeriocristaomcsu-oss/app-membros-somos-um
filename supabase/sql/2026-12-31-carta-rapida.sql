-- 31/12/2026 · Entrada rápida da Carta do Propósito (página /carta), só no Culto da Virada
-- A pessoa informa WhatsApp + nascimento e escreve a carta, sem código no e-mail.
-- Estas funções NUNCA devolvem o link pessoal nem o texto da carta, e não trocam uma carta já guardada
-- (para trocar, só pela Minha Somos Um). O limite de tentativas é o mesmo do /eu (minha_entrar_achar).
-- Desligam sozinhas em 01/01/2027 às 6h (horário de Brasília). Rodar uma vez.

create or replace function public.carta_rapida_abrir(p_telefone text, p_nascimento date) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare r json;
begin
  if now() >= timestamptz '2027-01-01 06:00-03' then return json_build_object('ok', false, 'motivo', 'fim'); end if;
  r := public.minha_entrar_achar(p_telefone, p_nascimento);
  if not (r->>'ok')::boolean then return r; end if;
  return (select json_build_object('ok', true, 'nome', split_part(trim(m.nome), ' ', 1), 'guardada_em', c.guardada_em)
    from public.membros m left join public.cartas_proposito c on c.membro_id = m.id and c.ano = 2027
    where m.id = (r->>'membro_id')::uuid);
end $$;
revoke all on function public.carta_rapida_abrir(text, date) from public;
grant execute on function public.carta_rapida_abrir(text, date) to anon, authenticated;

create or replace function public.carta_rapida_guardar(p_telefone text, p_nascimento date, p_texto text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  r json;
  n int;
  t text := btrim(coalesce(p_texto, ''), E' \n\r\t');
begin
  if now() >= timestamptz '2027-01-01 06:00-03' then return json_build_object('erro', 'prazo'); end if;
  if length(t) not between 3 and 4000 then return json_build_object('erro', 'texto'); end if;
  r := public.minha_entrar_achar(p_telefone, p_nascimento);
  if not (r->>'ok')::boolean then return json_build_object('erro', r->>'motivo'); end if;
  insert into public.cartas_proposito (membro_id, ano, texto) values ((r->>'membro_id')::uuid, 2027, t)
    on conflict (membro_id, ano) do nothing;
  get diagnostics n = row_count;
  if n = 0 then return json_build_object('erro', 'ja_tem'); end if;
  return json_build_object('ok', true);
end $$;
revoke all on function public.carta_rapida_guardar(text, date, text) from public;
grant execute on function public.carta_rapida_guardar(text, date, text) to anon, authenticated;
