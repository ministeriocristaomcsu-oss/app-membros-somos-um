-- Inscrições para eventos (primeiro: Jantar de encerramento, 17/12/2026).
-- Link público inscricao.html?e=<codigo>: a pessoa coloca o nome, o WhatsApp e quem vai junto.
-- O público só LÊ os dados do evento (título, data, prazo) e ENVIA a inscrição; não vê a lista.
-- A lista fica na aba "Inscrições" do app (só quem tem acesso ao app).

create table if not exists public.eventos_inscricao (
  codigo text primary key,                    -- aparece no link: inscricao.html?e=jantar-2026
  titulo text not null,
  quando text not null default '',            -- texto livre: "Quinta-feira, 17/12, a partir das 19h30"
  local text not null default '',
  descricao text not null default '',
  prazo timestamptz not null,                 -- depois disso: "inscrições encerradas"
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  constraint eventos_inscricao_codigo_check check (codigo ~ '^[a-z0-9-]{3,40}$'),
  constraint eventos_inscricao_tamanho_check check (length(titulo) <= 120 and length(quando) <= 200 and length(local) <= 200 and length(descricao) <= 1000)
);

create table if not exists public.inscricoes_evento (
  id uuid primary key default gen_random_uuid(),
  evento text not null references public.eventos_inscricao (codigo) on update cascade on delete cascade,
  criado_em timestamptz not null default now(),
  nome text not null,
  telefone text not null default '',
  acompanhantes jsonb not null default '[]'::jsonb,  -- [{"nome": "Maria", "crianca": false}, ...]
  observacoes text not null default '',
  constraint inscricoes_evento_tamanho_check check (
    length(nome) between 2 and 120 and length(telefone) <= 20 and length(observacoes) <= 500
    and jsonb_typeof(acompanhantes) = 'array' and jsonb_array_length(acompanhantes) <= 20
    and length(acompanhantes::text) <= 4000)
);

-- A inscrição só entra se o evento estiver ativo e dentro do prazo (conferido no banco, não só na página)
create or replace function public.inscricao_aberta(p_evento text)
returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.eventos_inscricao where codigo = p_evento and ativo and now() < prazo)
$$;
revoke all on function public.inscricao_aberta(text) from public;
grant execute on function public.inscricao_aberta(text) to anon, authenticated;

alter table public.eventos_inscricao enable row level security;
alter table public.inscricoes_evento enable row level security;

drop policy if exists "publico le eventos de inscricao" on public.eventos_inscricao;
create policy "publico le eventos de inscricao" on public.eventos_inscricao for select to anon, authenticated using (true);
drop policy if exists "equipe cuida dos eventos de inscricao" on public.eventos_inscricao;
create policy "equipe cuida dos eventos de inscricao" on public.eventos_inscricao for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));

drop policy if exists "publico envia inscricao" on public.inscricoes_evento;
create policy "publico envia inscricao" on public.inscricoes_evento for insert to anon, authenticated
  with check (public.inscricao_aberta(evento) and observacoes = '');
drop policy if exists "equipe cuida das inscricoes" on public.inscricoes_evento;
create policy "equipe cuida das inscricoes" on public.inscricoes_evento for all to authenticated
  using ((select public.usuario_autorizado())) with check ((select public.usuario_autorizado()));

grant select on public.eventos_inscricao to anon;
grant select, insert, update, delete on public.eventos_inscricao to authenticated;
grant insert on public.inscricoes_evento to anon;
grant select, insert, update, delete on public.inscricoes_evento to authenticated;

create index if not exists inscricoes_evento_evento_idx on public.inscricoes_evento (evento, criado_em);

-- Jantar de encerramento: inscrições até o fim do dia 13/12/2026 (horário de Brasília)
insert into public.eventos_inscricao (codigo, titulo, quando, local, descricao, prazo)
values ('jantar-2026', 'Jantar de encerramento Somos Um 2026', 'Quinta-feira, 17 de dezembro, a partir das 19h30', '',
        'Vamos celebrar juntos tudo o que Deus fez neste ano! Faça a inscrição de você e de quem vai com você.',
        '2026-12-14 00:00:00-03')
on conflict (codigo) do nothing;
