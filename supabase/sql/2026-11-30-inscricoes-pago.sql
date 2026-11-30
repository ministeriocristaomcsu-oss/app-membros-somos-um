-- Inscrições: marcar quem já pagou (aba Inscrições do app). O público não consegue marcar.
alter table public.inscricoes_evento add column if not exists pago boolean not null default false;
alter table public.inscricoes_evento add column if not exists pago_em timestamptz;

drop policy if exists "publico envia inscricao" on public.inscricoes_evento;
create policy "publico envia inscricao" on public.inscricoes_evento for insert to anon, authenticated
  with check (public.inscricao_aberta(evento) and observacoes = '' and not pago and pago_em is null);
