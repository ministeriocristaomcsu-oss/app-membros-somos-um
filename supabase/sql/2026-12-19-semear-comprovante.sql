-- Comprovante no "Semeie na Casa" (19/12/2026): a pessoa anexa o print/PDF do Pix junto com o aviso.
-- Arquivos numa pasta (bucket) PRÓPRIA e privada: só os TESOUREIROS veem (dízimo é sigiloso).
-- O público só ENVIA. Até 3 MB, só JPG ou PDF.
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).

alter table public.minha_semeaduras add column if not exists comprovante text
  check (comprovante is null or comprovante ~ '^[0-9a-f-]{36}\.(jpg|pdf)$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprovantes-semear', 'comprovantes-semear', false, 3145728, array['image/jpeg', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'application/pdf'];

drop policy if exists "publico envia comprovante semear" on storage.objects;
create policy "publico envia comprovante semear" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'comprovantes-semear' and name ~ '^[0-9a-f-]{36}\.(jpg|pdf)$');
drop policy if exists "tesoureiros leem comprovantes semear" on storage.objects;
create policy "tesoureiros leem comprovantes semear" on storage.objects for select to authenticated
  using (bucket_id = 'comprovantes-semear' and (select public.usuario_tesoureiro()));
drop policy if exists "tesoureiros apagam comprovantes semear" on storage.objects;
create policy "tesoureiros apagam comprovantes semear" on storage.objects for delete to authenticated
  using (bucket_id = 'comprovantes-semear' and (select public.usuario_tesoureiro()));

-- Aviso agora aceita o comprovante (substitui a versão de 18/12)
drop function if exists public.minha_semear_aviso(uuid, text, numeric, text, text);
create or replace function public.minha_semear_aviso(p_token uuid, p_tipo text, p_valor numeric, p_forma text default 'pix', p_itens text default '', p_comprovante text default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare m public.membros;
begin
  select * into m from public.membros where token_link = p_token and situacao = 'ativo';
  if m.id is null then return json_build_object('ok', false, 'motivo', 'link'); end if;
  if p_tipo not in ('dizimo', 'oferta', 'missoes', 'social') then return json_build_object('ok', false, 'motivo', 'tipo'); end if;
  if p_forma not in ('pix', 'dinheiro', 'debito', 'credito', 'alimento') or (p_forma = 'alimento' and p_tipo <> 'social') then return json_build_object('ok', false, 'motivo', 'forma'); end if;
  if p_valor is not null and (p_valor <= 0 or p_valor >= 1000000) then return json_build_object('ok', false, 'motivo', 'valor'); end if;
  if p_comprovante is not null and p_comprovante !~ '^[0-9a-f-]{36}\.(jpg|pdf)$' then return json_build_object('ok', false, 'motivo', 'comprovante'); end if;
  if (select count(*) from public.minha_semeaduras where membro_id = m.id and criado_em > now() - interval '1 day') >= 5 then
    return json_build_object('ok', false, 'motivo', 'limite');
  end if;
  insert into public.minha_semeaduras (membro_id, tipo, valor, forma_pagamento, itens, comprovante)
  values (m.id, p_tipo, case when p_forma = 'alimento' then null else round(p_valor, 2) end, p_forma, left(trim(coalesce(p_itens, '')), 300),
          case when p_forma = 'alimento' then null else p_comprovante end);
  return json_build_object('ok', true);
end $$;
revoke all on function public.minha_semear_aviso(uuid, text, numeric, text, text, text) from public;
grant execute on function public.minha_semear_aviso(uuid, text, numeric, text, text, text) to anon, authenticated;
