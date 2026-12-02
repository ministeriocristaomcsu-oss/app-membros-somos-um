-- Comprovantes de pagamento das inscrições (ex.: Jantar de encerramento).
-- Na página inscricao.html a pessoa manda a foto ou o PDF do comprovante do Pix.
-- Na aba Inscrições do app a equipe vê o comprovante e dá baixa com um toque.
-- O público só ENVIA (não vê nenhum comprovante). Arquivos num "bucket" privado, até 3 MB, só imagem ou PDF.

create table if not exists public.comprovantes_evento (
  id uuid primary key default gen_random_uuid(),
  evento text not null references public.eventos_inscricao (codigo) on update cascade on delete cascade,
  inscricao_id uuid references public.inscricoes_evento (id) on delete set null,
  criado_em timestamptz not null default now(),
  nome text not null,
  telefone text not null default '',
  arquivo text not null,
  situacao text not null default 'novo',
  conferido_em timestamptz,
  constraint comprovantes_evento_situacao_check check (situacao in ('novo', 'conferido', 'recusado')),
  constraint comprovantes_evento_tamanho_check check (length(nome) between 2 and 120 and length(telefone) <= 20),
  constraint comprovantes_evento_arquivo_check check (arquivo ~ '^[a-z0-9-]{3,40}/[0-9a-f-]{36}\.(jpg|pdf)$')
);

alter table public.comprovantes_evento enable row level security;

drop policy if exists "publico envia comprovante" on public.comprovantes_evento;
create policy "publico envia comprovante" on public.comprovantes_evento for insert to anon, authenticated
  with check (situacao = 'novo' and conferido_em is null and split_part(arquivo, '/', 1) = evento
              and exists (select 1 from public.eventos_inscricao e where e.codigo = evento and e.ativo));
drop policy if exists "equipe cuida dos comprovantes" on public.comprovantes_evento;
create policy "equipe cuida dos comprovantes" on public.comprovantes_evento for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));

grant insert on public.comprovantes_evento to anon;
grant select, insert, update, delete on public.comprovantes_evento to authenticated;
create index if not exists comprovantes_evento_evento_idx on public.comprovantes_evento (evento, criado_em);

-- Pasta (bucket) privada para os arquivos: até 3 MB, só JPG ou PDF
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprovantes', 'comprovantes', false, 3145728, array['image/jpeg', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'application/pdf'];

drop policy if exists "publico envia comprovante arquivo" on storage.objects;
create policy "publico envia comprovante arquivo" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'comprovantes' and name ~ '^[a-z0-9-]{3,40}/[0-9a-f-]{36}\.(jpg|pdf)$');
drop policy if exists "lideranca le comprovantes" on storage.objects;
create policy "lideranca le comprovantes" on storage.objects for select to authenticated
  using (bucket_id = 'comprovantes' and (select public.usuario_autorizado()));
drop policy if exists "lideranca apaga comprovantes" on storage.objects;
create policy "lideranca apaga comprovantes" on storage.objects for delete to authenticated
  using (bucket_id = 'comprovantes' and (select public.usuario_autorizado()));
