-- Consertos da revisão de 23/12/2026. Pode rodar mais de uma vez.

-- 1) Tesouraria: saldo dos meses anteriores somado no banco (a consulta comum entrega no máximo 1.000 linhas).
-- Sem "security definer": vale a regra da tabela, então só tesoureiro enxerga valores (os outros recebem zero).
create or replace function public.tesouraria_saldo_antes(p_data date) returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'dinheiro', coalesce(sum(case when tipo = 'entrada' then valor else -valor end) filter (where forma_pagamento = 'Dinheiro'), 0),
    'banco', coalesce(sum(case when tipo = 'entrada' then valor else -valor end) filter (where forma_pagamento is distinct from 'Dinheiro'), 0))
  from public.tesouraria_lancamentos where data < p_data;
$$;
revoke all on function public.tesouraria_saldo_antes(date) from public, anon;
grant execute on function public.tesouraria_saldo_antes(date) to authenticated;

-- 2) Entrar pelo celular (/eu): o limite geral sobe de 40 para 300 erros em 10 minutos, para a igreja inteira
-- poder entrar no mesmo culto. O limite por número (5 erros em 1 hora) continua igual.
create or replace function public.minha_entrar_achar(p_telefone text, p_nascimento date) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_tel text := right(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g'), 8);
  v_id uuid;
begin
  if length(v_tel) < 8 or p_nascimento is null then return json_build_object('ok', false, 'motivo', 'dados'); end if;
  delete from public.minha_entrar_erros where criado_em < now() - interval '1 day';
  if (select count(*) from public.minha_entrar_erros where telefone8 = v_tel and criado_em > now() - interval '1 hour') >= 5
     or (select count(*) from public.minha_entrar_erros where criado_em > now() - interval '10 minutes') >= 300 then
    return json_build_object('ok', false, 'motivo', 'espera');
  end if;
  select m.id into v_id from public.membros m
   where m.situacao = 'ativo' and m.nascimento = p_nascimento
     and right(regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g'), 8) = v_tel
   order by m.criado_em limit 1;
  if v_id is null then
    insert into public.minha_entrar_erros (telefone8) values (v_tel);
    return json_build_object('ok', false, 'motivo', 'nao_achou');
  end if;
  return json_build_object('ok', true, 'membro_id', v_id);
end $$;
revoke all on function public.minha_entrar_achar(text, date) from public, anon, authenticated;

-- 3) Tarefas das 7h e das 8h: o banco espera a resposta por até 150 segundos (antes desistia em 5).
select cron.alter_job(jobid, command := replace(command, $a$body := '{}'::jsonb$a$, $b$body := '{}'::jsonb, timeout_milliseconds := 150000$b$))
  from cron.job where jobname in ('resumo-diario-aniversarios', 'avisos-celular-diario') and command not like '%timeout_milliseconds%';
