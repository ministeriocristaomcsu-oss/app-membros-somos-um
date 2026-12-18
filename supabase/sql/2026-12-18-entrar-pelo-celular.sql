-- 2026-12-18 · "Entrar pelo celular" (página /eu)
-- O membro abre ministeriocristaosomosum.com.br/eu, digita o WhatsApp e a data de nascimento
-- e cai na Minha Somos Um dele, sem precisar esperar o link pessoal.
-- Segurança: só devolve o token se WhatsApp (8 últimos dígitos) E data de nascimento completa baterem
-- com um cadastro ativo. Depois de 5 erros no mesmo número em 1 hora (ou 40 erros no total em 10 minutos)
-- a função para de responder por um tempo, para ninguém ficar "chutando" datas.

create table if not exists public.minha_entrar_erros (
  id bigint generated always as identity primary key,
  telefone8 text not null,
  criado_em timestamptz not null default now()
);
create index if not exists minha_entrar_erros_tel on public.minha_entrar_erros (telefone8, criado_em);
alter table public.minha_entrar_erros enable row level security;
-- Sem políticas: ninguém lê nem grava direto, só a função abaixo.
revoke all on public.minha_entrar_erros from anon, authenticated;

create or replace function public.minha_entrar(p_telefone text, p_nascimento date) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_tel text := right(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g'), 8);
  v_token uuid;
begin
  if length(v_tel) < 8 or p_nascimento is null then return json_build_object('ok', false, 'motivo', 'dados'); end if;

  -- limpeza leve dos registros antigos
  delete from public.minha_entrar_erros where criado_em < now() - interval '1 day';

  if (select count(*) from public.minha_entrar_erros where telefone8 = v_tel and criado_em > now() - interval '1 hour') >= 5
     or (select count(*) from public.minha_entrar_erros where criado_em > now() - interval '10 minutes') >= 40 then
    return json_build_object('ok', false, 'motivo', 'espera');
  end if;

  select m.token_link into v_token from public.membros m
   where m.situacao = 'ativo'
     and m.nascimento = p_nascimento
     and right(regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g'), 8) = v_tel
   order by m.criado_em limit 1;

  if v_token is null then
    insert into public.minha_entrar_erros (telefone8) values (v_tel);
    return json_build_object('ok', false, 'motivo', 'nao_achou');
  end if;
  return json_build_object('ok', true, 'token', v_token);
end $$;
revoke all on function public.minha_entrar(text, date) from public;
grant execute on function public.minha_entrar(text, date) to anon, authenticated;
