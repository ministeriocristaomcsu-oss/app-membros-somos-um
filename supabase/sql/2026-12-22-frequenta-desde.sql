-- 2026-12-22 · "Frequenta a igreja desde" na ficha, no link de atualização e na Minha Somos Um
-- Texto, para aceitar data completa ('2015-03-12'), mês e ano ('2015-03') ou só o ano ('2015').
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws), ANTES de publicar o app. Pode repetir sem problema.
begin;

alter table public.membros add column if not exists frequenta_desde text;
alter table public.membros drop constraint if exists membros_frequenta_desde_check;
alter table public.membros add constraint membros_frequenta_desde_check
  check (frequenta_desde ~ '^(19[5-9][0-9]|20[0-9][0-9])(-(0[1-9]|1[0-2])(-(0[1-9]|[12][0-9]|3[01]))?)?$');

alter table public.atualizacoes_cadastrais add column if not exists frequenta_desde text;
alter table public.atualizacoes_cadastrais drop constraint if exists atualizacoes_frequenta_desde_check;
alter table public.atualizacoes_cadastrais add constraint atualizacoes_frequenta_desde_check
  check (frequenta_desde ~ '^(19[5-9][0-9]|20[0-9][0-9])(-(0[1-9]|1[0-2])(-(0[1-9]|[12][0-9]|3[01]))?)?$');

-- Minha Somos Um: inclui o campo na lista "falta" (12 anos ou mais). Só acrescenta uma linha na função que já está no ar.
do $do$
declare
  def text := pg_get_functiondef('public.minha_somos_um(uuid)'::regprocedure);
  linha text := $l$case when coalesce(m.email, '') = '' then 'email' end$l$;
begin
  if position('frequenta_desde' in def) > 0 then return; end if;
  if (length(def) - length(replace(def, linha, ''))) <> length(linha) then
    raise exception 'A função minha_somos_um mudou: avisar o Claude antes de continuar.';
  end if;
  execute replace(def, linha, linha || $l$,
      case when m.frequenta_desde is null and (m.nascimento is null or m.nascimento <= current_date - interval '12 years') then 'frequenta' end$l$);
end $do$;

commit;

-- Conferência: deve aparecer "tudo certo"
select case when (select count(*) from information_schema.columns where table_schema = 'public' and column_name = 'frequenta_desde'
                    and table_name in ('membros', 'atualizacoes_cadastrais')) = 2
             and position('frequenta_desde' in pg_get_functiondef('public.minha_somos_um(uuid)'::regprocedure)) > 0
            then 'tudo certo' else 'faltou algo' end as resultado;
