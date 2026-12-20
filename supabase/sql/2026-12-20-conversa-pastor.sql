-- 2026-12-20 · Agendar conversa com o pastor (Anderson: "vamos fazer todas")
-- A secretaria abre horários na aba Agenda; o membro escolhe um na Minha Somos Um (um horário futuro por pessoa).
-- Ao marcar ou desmarcar, vira recado "conversa" (aparece na aba Hoje e no e-mail das 7h).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

create table if not exists public.conversa_horarios (
  id uuid primary key default gen_random_uuid(),
  inicio timestamptz not null,
  duracao_min int not null default 30 check (duracao_min between 10 and 180),
  local text not null default '' check (length(local) <= 120),
  com_quem text not null default 'Pastor' check (length(com_quem) between 2 and 60),
  membro_id uuid references public.membros(id) on delete set null,
  reservado_em timestamptz,
  criado_por text not null default coalesce(auth.jwt()->>'email', ''),
  criado_em timestamptz not null default now()
);
create index if not exists conversa_horarios_inicio on public.conversa_horarios (inicio);
create unique index if not exists conversa_horarios_unico on public.conversa_horarios (inicio, com_quem);
alter table public.conversa_horarios enable row level security;
drop policy if exists "equipe conversa_horarios" on public.conversa_horarios;
create policy "equipe conversa_horarios" on public.conversa_horarios for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));
revoke all on public.conversa_horarios from anon;
grant select, insert, update, delete on public.conversa_horarios to authenticated;

-- Membro: o horário que ele já marcou (se houver) e os horários livres (a partir de 1 hora daqui)
create or replace function public.minha_horarios(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare mid uuid;
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null then return null; end if;
  return json_build_object(
    'meu', (select json_build_object('id', h.id, 'inicio', h.inicio, 'local', h.local, 'com_quem', h.com_quem)
              from public.conversa_horarios h where h.membro_id = mid and h.inicio > now() order by h.inicio limit 1),
    'livres', (select coalesce(json_agg(json_build_object('id', h.id, 'inicio', h.inicio, 'local', h.local, 'com_quem', h.com_quem) order by h.inicio), '[]'::json)
                 from (select * from public.conversa_horarios where membro_id is null and inicio > now() + interval '1 hour' order by inicio limit 40) h));
end $$;
revoke all on function public.minha_horarios(uuid) from public;
grant execute on function public.minha_horarios(uuid) to anon, authenticated;

create or replace function public.minha_reservar(p_token uuid, p_horario uuid) returns json
language plpgsql security definer set search_path = public as $$
declare
  mid uuid;
  h public.conversa_horarios;
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null then return json_build_object('erro', 'link'); end if;
  if exists (select 1 from public.conversa_horarios where membro_id = mid and inicio > now()) then return json_build_object('erro', 'ja_tem'); end if;
  update public.conversa_horarios set membro_id = mid, reservado_em = now()
   where id = p_horario and membro_id is null and inicio > now() + interval '1 hour'
  returning * into h;
  if h.id is null then return json_build_object('erro', 'ocupado'); end if;
  insert into public.minha_recados (membro_id, tipo, texto)
  values (mid, 'conversa', 'Marcou conversa com ' || h.com_quem || ' em ' || to_char(h.inicio at time zone 'America/Sao_Paulo', 'DD/MM "às" HH24"h"MI')
          || case when h.local <> '' then ' (' || h.local || ')' else '' end);
  return json_build_object('ok', true);
end $$;
revoke all on function public.minha_reservar(uuid, uuid) from public;
grant execute on function public.minha_reservar(uuid, uuid) to anon, authenticated;

create or replace function public.minha_desmarcar(p_token uuid) returns json
language plpgsql security definer set search_path = public as $$
declare
  mid uuid;
  h public.conversa_horarios;
begin
  select id into mid from public.membros where token_link = p_token and situacao = 'ativo';
  if mid is null then return json_build_object('erro', 'link'); end if;
  update public.conversa_horarios set membro_id = null, reservado_em = null
   where id = (select id from public.conversa_horarios where membro_id = mid and inicio > now() order by inicio limit 1)
  returning * into h;
  if h.id is null then return json_build_object('erro', 'nada'); end if;
  insert into public.minha_recados (membro_id, tipo, texto)
  values (mid, 'conversa', 'Desmarcou a conversa de ' || to_char(h.inicio at time zone 'America/Sao_Paulo', 'DD/MM "às" HH24"h"MI'));
  return json_build_object('ok', true);
end $$;
revoke all on function public.minha_desmarcar(uuid) from public;
grant execute on function public.minha_desmarcar(uuid) to anon, authenticated;
