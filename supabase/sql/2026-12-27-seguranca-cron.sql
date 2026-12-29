-- Segredo do envio diário: fica no cofre (Vault) do banco, nunca no código. Aplicado em 27/12/2026.
-- Rodar ANTES de publicar as funções avisos-celular e resumo-diario.
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'cron_segredo') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cron_segredo');
  end if;
end $$;

-- As funções perguntam ao banco se o segredo recebido é o certo (só a chave de serviço pode perguntar)
create or replace function public.cron_confere(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'cron_segredo' and length(p) = 64 and decrypted_secret = p)
$$;
revoke all on function public.cron_confere(text) from public, anon, authenticated;
grant execute on function public.cron_confere(text) to service_role;

select cron.alter_job(jobid, command := regexp_replace(command, '''::jsonb,(\s+body)',
  '''::jsonb || jsonb_build_object(''x-cron-segredo'', (select decrypted_secret from vault.decrypted_secrets where name = ''cron_segredo'')),\1'))
from cron.job where jobname in ('resumo-diario-aniversarios', 'avisos-celular-diario') and command not like '%x-cron-segredo%';
