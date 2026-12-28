-- =====================================================================================
-- Teste das PERMISSÕES do banco REAL (Supabase), sem gravar nada.
--
-- Como funciona: tudo roda dentro de um único bloco que, no final, dá um "erro" de
-- propósito. O Postgres então desfaz TUDO o que foi feito no bloco (usuários de teste,
-- célula de teste, inserções de teste). Nada fica gravado.
--
-- Como rodar: Supabase → SQL Editor → colar este arquivo inteiro → Run.
-- O resultado aparece como mensagem de erro começando com "RESULTADO". Procure por "FALHOU".
--
-- Perfis testados (todos fictícios, e-mails @teste.invalid):
--   anon       = qualquer pessoa sem login (links públicos)
--   estranho   = alguém que criou senha mas NÃO foi liberado em Ajustes → Acessos
--   secretario = acesso normal          tesoureiro = acesso + tesouraria
--   admin      = administrador          midia      = só agenda (perfil Mídia)
--   sosenha    = administrador que só digitou a senha (falta o código do celular)
--   lider      = líder de célula (não tem acesso geral, só a própria célula)
-- =====================================================================================
do $teste$
declare
  rel text := '';
  falhas int := 0;
  total int := 0;
  mid uuid;
  cel uuid;
  outra uuid;
  t text;
  esperado text;
  obtido text;
  n int;
  lin record;
begin
  -- Ajudantes temporários (somem no final junto com o resto)
  create function pg_temp.claims(p text) returns text language sql as $f$
    select case when p = 'anon' then '{"role":"anon"}'
      else json_build_object('role', 'authenticated', 'email', 'qa-' || p || '@teste.invalid',
                             'aal', case when p = 'admin' then 'aal2' else 'aal1' end, -- 'admin' já digitou o código do celular; 'sosenha' não
                             'sub', '00000000-0000-4000-8000-' || lpad(length(p)::text, 12, '0'))::text end $f$;

  -- Roda um comando como o perfil e diz "ok" (funcionou e mexeu em alguma linha) ou "negado"
  -- (bloqueado pela permissão, ou não achou nenhuma linha que pudesse mexer)
  create function pg_temp.tenta(p text, cmd text) returns text language plpgsql as $f$
  declare n int; v text;
  begin
    perform set_config('request.jwt.claims', pg_temp.claims(p), true);
    execute 'set local role ' || case when p = 'anon' then 'anon' else 'authenticated' end;
    begin
      if cmd ilike 'select%' then
        execute cmd into v;
        n := case when v is null or v in ('[]', '0', 'f', 'false') then 0 else 1 end;
      else
        execute cmd; get diagnostics n = row_count;
      end if;
    exception when others then
      reset role;
      -- 42501 = bloqueado pela permissão. Outro código = erro de dado (o teste avisa, para não mascarar)
      return case when sqlstate = '42501' then 'negado' else 'erro ' || sqlstate || ': ' || sqlerrm end;
    end;
    reset role;
    return case when n > 0 then 'ok' else 'negado' end;
  end $f$;

  -- Quantas linhas o perfil enxerga numa tabela
  create function pg_temp.conta(p text, tabela text) returns int language plpgsql as $f$
  declare n int;
  begin
    perform set_config('request.jwt.claims', pg_temp.claims(p), true);
    execute 'set local role ' || case when p = 'anon' then 'anon' else 'authenticated' end;
    begin
      execute format('select count(*) from public.%I', tabela) into n;
    exception when others then n := 0;
    end;
    reset role;
    return n;
  end $f$;

  -- Perfis de teste
  insert into public.usuarios_autorizados (email, nome, administrador, tesoureiro, midia) values
    ('qa-admin@teste.invalid', 'QA admin', true, false, false),
    ('qa-sosenha@teste.invalid', 'QA só senha', true, true, false),
    ('qa-secretario@teste.invalid', 'QA secretário', false, false, false),
    ('qa-tesoureiro@teste.invalid', 'QA tesoureiro', false, true, false),
    ('qa-midia@teste.invalid', 'QA mídia', false, false, true);
  update public.duas_etapas_config set exigir = true; -- desfeito no final, como todo o resto
  insert into public.atividades (nome, tipo, lider_email, codigo) values ('QA célula', 'celula', 'qa-lider@teste.invalid', 'qa-celula-teste') returning id into cel;
  insert into public.atividades (nome, tipo, codigo) values ('QA outra célula', 'celula', 'qa-outra-teste') returning id into outra;
  select id into mid from public.membros where situacao = 'ativo' order by criado_em limit 1;
  insert into public.celula_membros (atividade_id, membro_id) values (cel, mid);
  insert into public.eventos_inscricao (codigo, titulo, prazo, ativo) values ('qa-fechado', 'QA fechado', now() - interval '1 day', true);
  insert into public.eventos_inscricao (codigo, titulo, prazo, ativo) values ('qa-aberto', 'QA aberto', now() + interval '1 day', true);

  -- ---------- 1) O que cada perfil ENXERGA ----------
  -- T = vê tudo, 0 = não vê nada, número = vê exatamente essa quantidade
  for lin in select * from (values
    --  tabela                      anon estranho secretario tesoureiro admin midia lider
    ('membros',                     '0', '0', 'T', 'T', 'T', '0', '0'),
    ('membros_documentos',          '0', '0', '0', '0', 'T', '0', '0'),
    ('atualizacoes_documentos',     '0', '0', '0', '0', 'T', '0', '0'),
    ('atualizacoes_cadastrais',     '0', '0', 'T', 'T', 'T', '0', '0'),
    ('visitantes',                  '0', '0', 'T', 'T', 'T', '0', '0'),
    ('visitantes_contatos',         '0', '0', 'T', 'T', 'T', '0', '0'),
    ('pedidos_oracao',              '0', '0', 'T', 'T', 'T', '0', '0'),
    ('tesouraria_lancamentos',      '0', '0', '0', 'T', '0', '0', '0'),
    ('tesouraria_contas_fixas',     '0', '0', '0', 'T', '0', '0', '0'),
    ('usuarios_autorizados',        '0', '0', 'T', 'T', 'T', '1', '0'),
    ('resumo_destinatarios',        '0', '0', '0', '0', 'T', '0', '0'),
    ('agenda',                      '0', '0', 'T', 'T', 'T', 'T', '0'),
    ('transmissoes',                '0', '0', 'T', 'T', 'T', 'T', '0'),
    ('atividades',                  '0', '0', 'T', 'T', 'T', '0', '1'),
    ('presencas',                   '0', '0', 'T', 'T', 'T', '0', '0'),
    ('celula_membros',              '0', '0', 'T', 'T', 'T', '0', '1'),
    ('certificados',                '0', '0', 'T', 'T', 'T', '0', '0'),
    ('inscricoes_evento',           '0', '0', 'T', 'T', 'T', '0', '0'),
    ('comprovantes_evento',         '0', '0', 'T', 'T', 'T', '0', '0'),
    ('eventos_inscricao',           'T', 'T', 'T', 'T', 'T', 'T', 'T'),
    ('config_mensagens',            '0', '0', 'T', 'T', 'T', '0', '0'),
    ('mensagens_enviadas',          '0', '0', 'T', 'T', 'T', '0', '0'),
    ('cultos',                      '0', '0', 'T', 'T', 'T', '0', '0'),
    ('voluntarios',                 '0', '0', 'T', 'T', 'T', '0', '0'),
    ('avisos',                      '0', '0', 'T', 'T', 'T', '0', '0'),
    ('envios',                      '0', '0', 'T', 'T', 'T', '0', '0'),
    ('ausencias_contatos',          '0', '0', 'T', 'T', 'T', '0', '0'),
    ('resumos_enviados',            '0', '0', 'T', 'T', 'T', '0', '0'),
    ('presencas_resumo',            '0', '0', 'T', 'T', 'T', '0', '0'),
    ('ultima_presenca',             '0', '0', 'T', 'T', 'T', '0', '0'),
    ('patrimonio',                  '0', '0', 'T', 'T', 'T', '0', '0'),
    ('termos_doacao',               '0', '0', 'T', 'T', 'T', '0', '0'),
    ('termos_doacao_documentos',    '0', '0', '0', '0', 'T', '0', '0')
  ) as x(tabela, anon, estranho, secretario, tesoureiro, admin, midia, lider)
  loop
    execute format('select count(*) from public.%I', lin.tabela) into n; -- total real (como dono do banco)
    foreach t in array array['anon', 'estranho', 'secretario', 'tesoureiro', 'admin', 'midia', 'lider'] loop
      esperado := case t when 'anon' then lin.anon when 'estranho' then lin.estranho when 'secretario' then lin.secretario
        when 'tesoureiro' then lin.tesoureiro when 'admin' then lin.admin when 'midia' then lin.midia else lin.lider end;
      if esperado = 'T' then esperado := n::text; end if;
      obtido := pg_temp.conta(t, lin.tabela)::text;
      total := total + 1;
      if obtido <> esperado then
        falhas := falhas + 1;
        rel := rel || format(E'\nFALHOU  ver %s como %s: esperado %s linhas, veio %s', lin.tabela, t, esperado, obtido);
      end if;
    end loop;
  end loop;

  -- ---------- 2) O que cada perfil consegue FAZER ----------
  for lin in select * from (values
    -- Links públicos (sem login)
    ('anon', 'ok',     'visitante pelo QR',                $$insert into public.visitantes (nome, telefone, lgpd_consentimento) values ('QA Visitante', '41900000001', true)$$),
    ('anon', 'negado', 'visitante já "aprovado"',          $$insert into public.visitantes (nome, situacao) values ('QA Teste', 'membro')$$),
    ('anon', 'negado', 'visitante com origem falsa',       $$insert into public.visitantes (nome, origem) values ('QA Teste', 'manual')$$),
    ('anon', 'ok',     'pedido de oração',                 $$insert into public.pedidos_oracao (nome, pedido) values ('QA Teste', 'teste')$$),
    ('anon', 'negado', 'pedido de oração já tratado',      $$insert into public.pedidos_oracao (nome, pedido, situacao) values ('QA Teste', 'teste', 'orado')$$),
    ('anon', 'ok',     'pedido de atualização cadastral',  $$insert into public.atualizacoes_cadastrais (nome, telefone, lgpd_consentimento) values ('QA Teste', '41900000002', true)$$),
    ('anon', 'negado', 'pedido cadastral já aplicado',     $$insert into public.atualizacoes_cadastrais (nome, telefone, lgpd_consentimento, situacao) values ('QA Teste', '41900000002', true, 'aplicado')$$),
    ('anon', 'negado', 'pedido cadastral ligado a membro', format($$insert into public.atualizacoes_cadastrais (nome, telefone, lgpd_consentimento, membro_id) values ('QA Teste', '41900000003', true, %L)$$, mid)),
    ('anon', 'ok',     'inscrição em evento aberto',       $$insert into public.inscricoes_evento (evento, nome) values ('qa-aberto', 'QA Teste')$$),
    ('anon', 'negado', 'inscrição em evento encerrado',    $$insert into public.inscricoes_evento (evento, nome) values ('qa-fechado', 'QA Teste')$$),
    ('anon', 'negado', 'inscrição já marcada como paga',   $$insert into public.inscricoes_evento (evento, nome, pago) values ('qa-aberto', 'QA Teste', true)$$),
    ('anon', 'negado', 'criar membro',                     $$insert into public.membros (nome, foto) values ('QA Teste', 'x.jpg')$$),
    ('anon', 'negado', 'apagar membros',                   $$delete from public.membros$$),
    ('anon', 'negado', 'lançar na tesouraria',             $$insert into public.tesouraria_lancamentos (data, descricao, categoria, tipo, valor) values (current_date, 'QA Teste', 'x', 'entrada', 1)$$),
    ('anon', 'negado', 'se dar acesso',                    $$insert into public.usuarios_autorizados (email, administrador) values ('qa-anon@teste.invalid', true)$$),
    ('anon', 'negado', 'função usuario_autorizado',        $$select public.usuario_autorizado()::text$$),
    ('anon', 'negado', 'buscar membro da célula',          format($$select count(*)::text from public.celula_buscar_membro(%L, 'ana')$$, cel)),
    ('anon', 'negado', 'Minha Somos Um com link inventado',$$select public.minha_somos_um(gen_random_uuid())::text$$),
    ('anon', 'negado', 'família pela presença c/ código errado', $$select count(*)::text from public.presenca_familia('nao-existe', '41999999999')$$),
    ('anon', 'negado', 'criar termo de doação',            $$insert into public.termos_doacao (tipo, pessoa_nome, itens, data_entrega, texto) values ('recebida', 'QA Teste', '[{"nome":"QA"}]', current_date, repeat('x', 100))$$),
    ('anon', 'negado', 'termo com link inventado',         $$select public.termo_publico(gen_random_uuid())::text$$),
    ('anon', 'negado', 'começar transmissão ao vivo',       $$insert into public.transmissoes (titulo, youtube) values ('QA Teste', 'https://www.youtube.com/live/qa')$$),
    ('anon', 'ok',     'agenda pública',                   $$select public.agenda_publica()::text$$),
    ('anon', 'negado', 'foto fora da pasta pedidos',       $$insert into storage.objects (bucket_id, name) values ('fotos-membros', 'membros/qa.jpg')$$),
    ('anon', 'ok',     'foto do pedido',                   $$insert into storage.objects (bucket_id, name) values ('fotos-membros', 'pedidos/00000000-0000-4000-8000-000000000001.jpg')$$),
    -- Logado, mas sem acesso liberado
    ('estranho', 'negado', 'se dar acesso de administrador', $$insert into public.usuarios_autorizados (email, administrador) values ('qa-estranho@teste.invalid', true)$$),
    ('estranho', 'negado', 'alterar membros',              $$update public.membros set observacoes = observacoes$$),
    ('estranho', 'negado', 'ler fotos',                    $$select count(*)::text from storage.objects where bucket_id = 'fotos-membros'$$),
    -- Secretário
    ('secretario', 'ok',     'alterar membro',             format($$update public.membros set observacoes = observacoes where id = %L$$, mid)),
    ('secretario', 'ok',     'incluir item no patrimônio', $$insert into public.patrimonio (nome, local) values ('QA item', 'QA')$$),
    ('secretario', 'negado', 'excluir item do patrimônio', $$delete from public.patrimonio$$),
    ('secretario', 'ok',     'criar termo de doação',      $$insert into public.termos_doacao (tipo, pessoa_nome, itens, data_entrega, texto) values ('recebida', 'QA Teste', '[{"nome":"QA","quantidade":1,"estado":"bom"}]', current_date, repeat('x', 100))$$),
    ('secretario', 'negado', 'gravar assinatura direto no termo', $$insert into public.termos_doacao (tipo, pessoa_nome, itens, data_entrega, texto, pessoa_assinou_em) values ('recebida', 'QA Teste', '[{"nome":"QA"}]', current_date, repeat('x', 100), now())$$),
    ('secretario', 'negado', 'se tornar administrador',    $$update public.usuarios_autorizados set administrador = true where email = 'qa-secretario@teste.invalid'$$),
    ('secretario', 'negado', 'dar acesso a outra pessoa',  $$insert into public.usuarios_autorizados (email) values ('qa-novo@teste.invalid')$$),
    ('secretario', 'negado', 'tirar o acesso do admin',    $$delete from public.usuarios_autorizados where email = 'qa-admin@teste.invalid'$$),
    ('secretario', 'negado', 'lançar na tesouraria',       $$insert into public.tesouraria_lancamentos (data, descricao, categoria, tipo, valor) values (current_date, 'QA Teste', 'x', 'entrada', 1)$$),
    ('secretario', 'negado', 'gravar CPF',                 format($$insert into public.membros_documentos (membro_id, cpf) values (%L, '000')$$, mid)),
    ('secretario', 'negado', 'mudar destinatários do e-mail', $$insert into public.resumo_destinatarios (email) values ('qa@teste.invalid')$$),
    -- Tesoureiro
    ('tesoureiro', 'ok',     'lançar na tesouraria',       $$insert into public.tesouraria_lancamentos (data, descricao, categoria, tipo, valor) values (current_date, 'QA Teste', 'x', 'entrada', 1)$$),
    ('tesoureiro', 'negado', 'se tornar administrador',    $$update public.usuarios_autorizados set administrador = true where email = 'qa-tesoureiro@teste.invalid'$$),
    -- Administrador
    ('admin', 'ok',     'dar acesso a outra pessoa',       $$insert into public.usuarios_autorizados (email) values ('qa-novo@teste.invalid')$$),
    ('admin', 'ok',     'virar tesoureiro de alguém',      $$update public.usuarios_autorizados set tesoureiro = true where email = 'qa-secretario@teste.invalid'$$),
    ('admin', 'negado', 'tirar o próprio acesso',          $$delete from public.usuarios_autorizados where email = 'qa-admin@teste.invalid'$$),
    ('admin', 'negado', 'lançar na tesouraria sem ser tesoureiro', $$insert into public.tesouraria_lancamentos (data, descricao, categoria, tipo, valor) values (current_date, 'QA Teste', 'x', 'entrada', 1)$$),
    ('admin', 'ok',     'gravar CPF',                      format($$insert into public.membros_documentos (membro_id, cpf) values (%L, '000') on conflict (membro_id) do update set cpf = excluded.cpf$$, mid)),
    -- Administrador que só digitou a senha (falta o código do celular)
    ('sosenha', 'negado', 'ver membros só com a senha',    $$select count(*)::text from public.membros$$),
    ('sosenha', 'negado', 'ver CPF só com a senha',        $$select count(*)::text from public.membros_documentos$$),
    ('sosenha', 'negado', 'ver a tesouraria só com a senha', $$select count(*)::text from public.tesouraria_lancamentos$$),
    ('sosenha', 'negado', 'ler fotos só com a senha',      $$select count(*)::text from storage.objects where bucket_id = 'fotos-membros'$$),
    ('sosenha', 'negado', 'dar acesso só com a senha',     $$insert into public.usuarios_autorizados (email) values ('qa-novo2@teste.invalid')$$),
    ('sosenha', 'negado', 'criar código de emergência só com a senha', $$select public.duas_etapas_codigo_novo()$$),
    ('sosenha', 'negado', 'zerar a proteção de outro só com a senha', $$select public.duas_etapas_zerar('qa-admin@teste.invalid')::text$$),
    ('secretario', 'negado', 'desligar a chave geral',     $$update public.duas_etapas_config set exigir = false$$),
    -- Mídia
    ('midia', 'ok',     'criar evento na agenda',          $$insert into public.agenda (tipo, titulo, data) values ('evento', 'QA Teste', current_date)$$),
    ('midia', 'ok',     'começar transmissão ao vivo',     $$insert into public.transmissoes (titulo, youtube) values ('QA Teste', 'https://www.youtube.com/live/qa')$$),
    ('midia', 'negado', 'transmissão com link de outro site', $$insert into public.transmissoes (titulo, youtube) values ('QA Teste', 'https://exemplo.invalid/youtube.com/')$$),
    ('midia', 'negado', 'sair do perfil mídia sozinha',    $$update public.usuarios_autorizados set midia = false where email = 'qa-midia@teste.invalid'$$),
    ('midia', 'negado', 'alterar membro',                  format($$update public.membros set observacoes = observacoes where id = %L$$, mid)),
    ('midia', 'negado', 'ler fotos dos membros',           $$select count(*)::text from storage.objects where bucket_id = 'fotos-membros'$$),
    -- Líder de célula
    ('lider', 'ok',     'marcar presença na própria célula', format($$insert into public.presencas (atividade_id, data, membro_id) values (%L, current_date, %L)$$, cel, mid)),
    ('lider', 'negado', 'marcar presença em outra célula', format($$insert into public.presencas (atividade_id, data, membro_id) values (%L, current_date, %L)$$, outra, mid)),
    ('lider', 'ok',     'relatório da própria célula',     format($$insert into public.celula_relatorios (atividade_id, data) values (%L, current_date)$$, cel)),
    ('lider', 'negado', 'relatório de outra célula',       format($$insert into public.celula_relatorios (atividade_id, data) values (%L, current_date)$$, outra)),
    ('lider', 'negado', 'se colocar em outra célula',      format($$update public.atividades set lider_email = 'qa-lider@teste.invalid' where id = %L$$, outra)),
    ('lider', 'ok',     'ver quem é da própria célula',    format($$select count(*)::text from public.celula_pessoas(%L)$$, cel)),
    ('lider', 'negado', 'ver quem é de outra célula',      format($$select count(*)::text from public.celula_pessoas(%L)$$, outra)),
    ('lider', 'negado', 'trocar o link de um membro',      format($$select count(*)::text from public.membro_trocar_link(%L)$$, mid)),
    ('lider', 'ok',     'buscar membro para a célula',     format($$select count(*)::text from public.celula_buscar_membro(%L, (select left(nome, 4) from public.membros where id = %L))$$, cel, mid)),
    ('lider', 'negado', 'buscar membro por outra célula',  format($$select count(*)::text from public.celula_buscar_membro(%L, 'ana')$$, outra))
  ) as x(perfil, esperado, nome, cmd)
  loop
    obtido := pg_temp.tenta(lin.perfil, lin.cmd);
    total := total + 1;
    if obtido <> lin.esperado then
      falhas := falhas + 1;
      rel := rel || format(E'\nFALHOU  %s (%s): esperado %s, veio %s', lin.nome, lin.perfil, lin.esperado, obtido);
    end if;
  end loop;

  -- O erro abaixo é proposital: desfaz tudo o que este teste fez.
  raise exception 'RESULTADO: % de % verificações passaram.%', total - falhas, total,
    case when falhas = 0 then ' Tudo certo. (Nada foi gravado no banco.)' else rel || E'\n(Nada foi gravado no banco.)' end;
end
$teste$;
