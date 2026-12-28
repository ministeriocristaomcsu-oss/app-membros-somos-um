-- 2026-12-24 · Culto ao vivo (YouTube / Instagram)
-- A secretaria ou a Mídia toca em "Estamos ao vivo" (aba Agenda). Com isso:
--   1. aparece o quadro "AO VIVO" com o botão de assistir no topo da Minha Somos Um;
--   2. a função avisos-celular manda a notificação para quem ligou os avisos.
-- O quadro some quando alguém toca em "Encerrar" ou, se esquecerem, 4 horas depois do início.
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.transmissoes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(titulo) between 3 and 60),
  youtube text not null default '' check (youtube = '' or (length(youtube) <= 300 and youtube ~ '^https://((www|m)\.)?(youtube\.com|youtu\.be)/')),
  instagram text not null default '' check (instagram = '' or (length(instagram) <= 300 and instagram ~ '^https://(www\.)?instagram\.com/')),
  inicio timestamptz not null default now(),
  fim timestamptz,
  criado_por text not null default coalesce(auth.jwt()->>'email', ''),
  avisado_em timestamptz,
  avisados int,
  check (youtube <> '' or instagram <> '')
);
create index if not exists transmissoes_inicio on public.transmissoes (inicio desc);
alter table public.transmissoes enable row level security;
drop policy if exists "equipe transmissoes" on public.transmissoes;
create policy "equipe transmissoes" on public.transmissoes for all to authenticated
  using ((select public.usuario_autorizado()) or (select public.usuario_midia()))
  with check ((select public.usuario_autorizado()) or (select public.usuario_midia()));
revoke all on public.transmissoes from anon, authenticated;
-- O app só cria e encerra; "avisado_em" e "avisados" são da função que manda os avisos
grant select on public.transmissoes to authenticated;
grant insert (titulo, youtube, instagram) on public.transmissoes to authenticated;
grant update (fim) on public.transmissoes to authenticated;

-- O que os membros veem (sem login): só a transmissão que está acontecendo agora
create or replace function public.ao_vivo_agora() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('id', t.id, 'titulo', t.titulo, 'youtube', t.youtube, 'instagram', t.instagram, 'inicio', t.inicio)
    from public.transmissoes t
   where t.fim is null and t.inicio > now() - interval '4 hours'
   order by t.inicio desc limit 1;
$$;
revoke all on function public.ao_vivo_agora() from public;
grant execute on function public.ao_vivo_agora() to anon, authenticated;

select 'PRONTO ✅' as resultado;
