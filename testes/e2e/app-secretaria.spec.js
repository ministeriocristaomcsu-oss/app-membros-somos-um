// Testes PONTA A PONTA do app da secretaria (index.html), do jeito que a equipe usa no dia a dia.
const { test, expect, abertos } = require('../apoio/fixtures');
const { ID, diasAtras } = require('../apoio/dados');
const crypto = require('crypto');
const { FOTO } = require('../apoio/arquivos');

const abrirApp = async (page, entrarComo, email = 'secretaria@teste.invalid') => {
  await entrarComo(email);
  await page.goto('/index.html');
  await expect(page.locator('#app')).toBeVisible();
  await expect(page.locator('#aba-hoje')).not.toBeEmpty();
};
const aba = (page, nome) => page.evaluate((a) => mostrarAba(a), nome);

test.describe('Hoje: aniversários e casamentos', () => {
  test('envia parabéns pelo WhatsApp e marca como enviado @celular', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await expect(page.locator('#aba-hoje')).toContainText('Maria');
    const botao = page.locator('#aba-hoje [data-enviar]').first();
    await botao.click();
    const links = await abertos(page);
    expect(links[0]).toMatch(/^https:\/\/(api\.whatsapp\.com\/send\?phone=|wa\.me\/)55\d{10,11}/);
    await expect.poll(() => banco.t.mensagens_enviadas.length).toBe(1);
    expect(banco.t.mensagens_enviadas[0]).toMatchObject({ ano: new Date().getFullYear() });
  });
  test('recados da Minha Somos Um aparecem e são resolvidos', async ({ page, banco, entrarComo }) => {
    banco.t.minha_recados.push({ id: 'd0000000-0000-4000-8000-0000000000d1', membro_id: ID.joao, tipo: 'batismo', texto: 'Já sou batizado(a)', criado_em: new Date().toISOString(), situacao: 'novo', resolvido_em: null, resolvido_por: '' });
    banco.t.membros.find((m) => m.id === ID.joao).batizado = false;
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo);
    await expect(page.locator('#aba-hoje')).toContainText('Recados da Minha Somos Um (1)');
    await expect(page.locator('#aba-hoje')).toContainText('João Teste da Silva');
    await page.click('[data-rc-batizado]');
    await expect.poll(() => banco.t.membros.find((m) => m.id === ID.joao).batizado).toBe(true);
    await expect.poll(() => banco.t.minha_recados[0].situacao).toBe('resolvido');
    await expect(page.locator('#aba-hoje')).not.toContainText('Recados da Minha Somos Um');
  });
  test('pedido de acesso pela /eu: secretaria manda o link pessoal no WhatsApp do cadastro', async ({ page, banco, entrarComo }) => {
    banco.t.minha_recados.push({ id: 'd0000000-0000-4000-8000-0000000000d2', membro_id: ID.joao, tipo: 'acesso', texto: 'Pediu acesso à Minha Somos Um pelo celular', criado_em: new Date().toISOString(), situacao: 'novo', resolvido_em: null, resolvido_por: '' });
    await abrirApp(page, entrarComo);
    await expect(page.locator('#aba-hoje')).toContainText('Pediu acesso à Minha Somos Um');
    const href = await page.locator('#aba-hoje a.btn-wa').first().getAttribute('href');
    expect(decodeURIComponent(href)).toContain(`minha.html?p=${ID.tokenJoao}`);
    expect(href).toContain('phone=5541999990001');
  });
  test('administrador manda aviso para o celular dos membros', async ({ page, banco, entrarComo }) => {
    banco.t.push_inscricoes.push({ endpoint: 'https://push.teste.invalid/1', membro_id: ID.joao, p256dh: 'x'.repeat(60), auth: 'y'.repeat(20) });
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo, 'admin@teste.invalid');
    await expect(page.locator('#ap-total')).toContainText('1 pessoa recebe');
    await page.click('#ap-caixa summary');
    await page.fill('#ap-titulo', 'Culto de Ano Novo');
    await page.fill('#ap-corpo', 'Dia 31 às 22h. Traga sua família!');
    await page.click('#ap-enviar');
    await expect(page.locator('#toast')).toContainText('Aviso enviado para 1 celular');
    expect(banco.t.push_avisos[0]).toMatchObject({ titulo: 'Culto de Ano Novo', corpo: 'Dia 31 às 22h. Traga sua família!' });
    expect(banco.chamadas.some((ch) => ch.caminho.endsWith('/functions/v1/avisos-celular') && ch.corpo.aviso_id === banco.t.push_avisos[0].id)).toBe(true);
  });
  test('gera o card dos aniversariantes', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await page.click('#hj-card');
    await expect(page.locator('img[src^="blob:"], img[src^="data:image"], canvas').first()).toBeVisible();
  });
  test('gera um card separado para cada aniversário e cada bodas', async ({ page, banco, entrarComo }) => {
    // Maria faz aniversário hoje; o casal João e Maria também faz bodas hoje
    const hj = banco.t.membros.find((m) => m.id === ID.maria).nascimento.slice(5);
    banco.t.membros.filter((m) => [ID.joao, ID.maria].includes(m.id)).forEach((m) => { m.casamento = '2011-' + hj; });
    await abrirApp(page, entrarComo);
    await expect(page.locator('#hj-card')).toContainText('cards (um para cada)');
    const n = Number((await page.locator('#hj-card').innerText()).match(/os (\d+) cards/)[1]);
    expect(n).toBeGreaterThanOrEqual(2);
    await page.click('#hj-card');
    await expect(page.locator('#card-aniv canvas')).toHaveCount(n);
    await expect(page.locator('#card-aniv [data-partilhar]')).toHaveCount(n);
    await expect(page.locator('#card-aniv')).toContainText('🎂');
    await expect(page.locator('#card-aniv')).toContainText('💍');
  });
});

test.describe('Membros', () => {
  test('busca por nome e por telefone', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'membros');
    await page.fill('#mb-busca', 'lucas');
    await expect(page.locator('#aba-membros')).toContainText('Lucas Teste Rocha');
    await expect(page.locator('#aba-membros')).not.toContainText('Carlos Teste Lima');
    await page.fill('#mb-busca', '97777');
    await expect(page.locator('#aba-membros')).toContainText('Carlos Teste Lima');
  });
  test('membro inativo só aparece no filtro de inativos', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'membros');
    await expect(page.locator('#aba-membros')).not.toContainText('Roberto Teste Inativo');
    await page.selectOption('#mb-filtro', { label: 'Inativos' });
    await expect(page.locator('#aba-membros')).toContainText('Roberto Teste Inativo');
  });
  test('edita um cadastro e salva @celular', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await page.evaluate((id) => abrirForm(id), ID.carlos);
    await page.fill('#f-nascimento', '1980-02-29');
    await page.fill('#f-email', 'carlos@teste.invalid');
    await page.click('#f-salvar');
    await expect(page.locator('#toast')).toContainText('Cadastro salvo');
    expect(banco.t.membros.find((m) => m.id === ID.carlos)).toMatchObject({ nascimento: '1980-02-29', email: 'carlos@teste.invalid' });
  });
  test('botão Voltar fixo no topo do editar cadastro, avisando se mudou algo @celular', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'membros');
    await page.evaluate((id) => abrirForm(id), ID.carlos);
    const voltar = page.locator('#aba-form .barra-voltar button.x');
    // Sem mexer em nada: sai direto para a lista
    await voltar.click();
    await expect(page.locator('#aba-membros')).toBeVisible();
    // Rola até o fim do formulário: o botão continua na tela
    await page.evaluate((id) => abrirForm(id), ID.carlos);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(voltar).toBeInViewport();
    // Mudou algo: pergunta antes; "Cancelar" fica na tela, "OK" sai sem salvar
    await page.fill('#f-email', 'mudou@teste.invalid');
    page.once('dialog', (d) => d.dismiss());
    await voltar.click();
    await expect(page.locator('#aba-form')).toBeVisible();
    page.once('dialog', (d) => d.accept());
    await page.click('#aba-form .barra-voltar [data-voltar]:not(.x)');
    await expect(page.locator('#aba-membros')).toBeVisible();
    expect(banco.t.membros.find((m) => m.id === ID.carlos).email).not.toBe('mudou@teste.invalid');
  });
  test('novo cadastro sem foto não é aceito; com foto é criado', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'membros');
    await page.click('#mb-novo');
    await page.fill('#f-nome', 'Cadastro Novo Teste');
    await page.fill('#f-telefone', '41 91234-5678');
    await page.fill('#f-nascimento', '1995-07-20');
    await page.locator('#f-nascimento').blur();
    await page.check('#f-lgpd_consentimento');
    await page.click('#f-salvar');
    await expect(page.locator('#f-erro')).toContainText('foto é obrigatória');
    await page.setInputFiles('#aba-form input[type=file] >> nth=1', FOTO);
    await expect(page.locator('#f-consentimento_imagem')).toBeChecked(); // escolher a foto já marca a autorização
    await page.click('#f-salvar');
    await expect(page.locator('#toast')).toContainText('Cadastro salvo');
    const novo = banco.t.membros.find((m) => m.nome === 'Cadastro Novo Teste');
    expect(novo.foto).toMatch(new RegExp(`^${novo.id}/\\d+\\.jpg$`));
  });
  test('cadastro antigo sem foto pode ser salvo e inativado sem foto', async ({ page, banco, entrarComo }) => {
    const sem = banco.t.membros.find((m) => m.id === ID.carlos);
    sem.foto = ''; sem.consentimento_imagem = false; sem.lgpd_consentimento = true;
    await abrirApp(page, entrarComo);
    await page.evaluate((id) => abrirForm(id), ID.carlos);
    await page.selectOption('#f-situacao', 'inativo');
    await page.click('#f-salvar');
    await expect(page.locator('#toast')).toContainText('Cadastro salvo');
    expect(banco.t.membros.find((m) => m.id === ID.carlos)).toMatchObject({ situacao: 'inativo', foto: '' });
  });
  test('WhatsApp inválido é recusado no formulário', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await page.evaluate((id) => abrirForm(id), ID.carlos);
    await page.fill('#f-telefone', '9999');
    await page.click('#f-salvar');
    await expect(page.locator('#f-erro')).toContainText('DDD');
  });
});

test.describe('Pedidos de atualização', () => {
  test('descarta um pedido', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'pedidos');
    page.on('dialog', (d) => d.accept());
    const card = page.locator('#aba-pedidos .card', { hasText: 'Fernanda Teste Nova' }).last();
    await card.locator('button', { hasText: 'Descartar' }).click();
    await expect.poll(() => banco.t.atualizacoes_cadastrais.find((p) => p.id === ID.pedido).situacao).toBe('descartado');
  });
  test('aplica um pedido criando cadastro novo', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'pedidos');
    page.on('dialog', (d) => d.accept());
    const card = page.locator('#aba-pedidos .card', { hasText: 'Fernanda Teste Nova' }).last();
    await card.locator('button', { hasText: 'Aplicar' }).click();
    await expect.poll(() => banco.t.membros.some((m) => m.nome === 'Fernanda Teste Nova')).toBe(true);
    await expect.poll(() => banco.t.atualizacoes_cadastrais.find((p) => p.id === ID.pedido).situacao).toBe('aplicado');
  });
});

test.describe('Frequenta a igreja desde', () => {
  test('salva na ficha, aparece na linha do tempo e some do que falta @celular', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await page.evaluate((id) => abrirForm(id), ID.joao);
    await expect(page.locator('#aba-form .card').first()).toContainText('desde quando frequenta a igreja');
    await page.click('#f-pedir');
    expect((await abertos(page)).at(-1)).toContain('frequenta');
    await page.selectOption('#f-freq-mes', '03');
    await page.selectOption('#f-freq-ano', '2021');
    await page.click('#f-salvar');
    await expect(page.locator('#f-erro')).toContainText('nasceu em 21/06/2021');
    await page.selectOption('#f-freq-ano', '2022');
    await page.click('#f-salvar');
    await expect(page.locator('#toast')).toContainText('Cadastro salvo');
    expect(banco.t.membros.find((m) => m.id === ID.joao).frequenta_desde).toBe('2022-03');
    await expect(page.locator('#aba-form')).toBeHidden(); // espera recarregar e sair da ficha
    await page.evaluate((id) => abrirForm(id), ID.joao);
    await expect(page.locator('#f-freq-ano')).toHaveValue('2022');
    await expect(page.locator('#f-freq-mes')).toHaveValue('03');
    await page.click('[data-cd-abrir]');
    await expect(page.locator('#cd-lista')).toContainText('Começou a frequentar a igreja');
    await expect(page.locator('#cd-lista')).toContainText('março de 2022');
  });
  test('pedido do link pessoal vai para a ficha', async ({ page, banco, entrarComo }) => {
    Object.assign(banco.t.atualizacoes_cadastrais.find((p) => p.id === ID.pedido), { pedido_para: ID.lucas, nome: 'Lucas Teste Rocha', campos: 'frequenta', frequenta_desde: '2023' });
    await abrirApp(page, entrarComo);
    await aba(page, 'pedidos');
    const card = page.locator(`[data-pedido="${ID.pedido}"]`);
    await expect(card).toContainText('Frequenta a igreja desde 2023');
    await card.locator('.ped-aplicar').click();
    await expect.poll(() => banco.t.membros.find((m) => m.id === ID.lucas).frequenta_desde).toBe('2023');
  });
  test('sem a coluna no banco, o campo não aparece e a ficha salva normal', async ({ page, banco, entrarComo }) => {
    banco.t.membros.forEach((m) => delete m.frequenta_desde);
    await abrirApp(page, entrarComo);
    await page.evaluate((id) => abrirForm(id), ID.lucas);
    await expect(page.locator('#f-freq-ano')).toHaveCount(0);
    await page.click('#f-salvar');
    await expect(page.locator('#toast')).toContainText('Cadastro salvo');
  });
});

test.describe('Visitantes', () => {
  test('primeiro contato pelo WhatsApp avança a régua @celular', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'visitantes');
    await page.locator(`#aba-visitantes [data-vis-wa="${ID.visNovo}"]`).first().click();
    const links = await abertos(page);
    expect(links.at(-1)).toContain('phone=5541911110010');
    await expect.poll(() => banco.t.visitantes_contatos.filter((c) => c.visitante_id === ID.visNovo).length).toBe(1);
    // o app grava o contato e só depois muda a situação: espera as duas coisas
    await expect.poll(() => banco.t.visitantes.find((v) => v.id === ID.visNovo).situacao).toBe('acompanhando');
  });
  test('mensagem para todos: convites dos cultos da Agenda e mensagens prontas @celular', async ({ page, entrarComo }) => {
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo);
    await aba(page, 'visitantes');
    await page.click('#vs-todos');
    const texto = page.locator('#cv-texto');
    // botão do culto fixo de domingo (vem da Agenda) preenche dia, hora e nome
    await page.locator('[data-cv-culto]', { hasText: 'Culto de Domingo' }).first().click();
    await expect(texto).toHaveValue(/Domingo \(\d{2}\/\d{2}\), às 19h.*\*Culto de Domingo\*/s);
    const v1 = await texto.inputValue();
    await page.click('#cv-versao');
    await expect(texto).not.toHaveValue(v1);
    await expect(texto).toHaveValue(/\*Culto de Domingo\*/);
    // mensagem pronta "Sentimos sua falta" já traz o próximo culto no lugar de {culto}
    await page.click('[data-cv-avulsa="falta"]');
    await expect(texto).toHaveValue(/sentimos sua falta/);
    // o próximo culto pode ser o domingo fixo ou o culto da escala (daqui a 2 dias), conforme o dia da semana em que o teste roda
    await expect(texto).toHaveValue(/\*Culto de (Domingo|Teste)\*/);
    await expect(texto).not.toHaveValue(/\{culto\}/);
    await expect(page.locator('#cv-versao')).toBeHidden();
    // envio: o WhatsApp abre com o nome da pessoa no lugar de {nome}
    await page.locator('[data-cv-enviar]').first().click();
    const links = await abertos(page);
    expect(decodeURIComponent(links.at(-1))).toMatch(/Olá, \S+! Tudo bem\?/);
  });
});

test.describe('Oração', () => {
  test('marca "estamos orando"', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'oracao');
    await page.locator('#aba-oracao [data-ora-sit=orando]').first().click();
    await expect.poll(() => banco.t.pedidos_oracao.filter((p) => p.situacao === 'orando').length).toBe(2); // um já vem orando na base
  });
  test('pedido sigiloso não mostra o texto na lista para a intercessão', async ({ page, context, entrarComo }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await abrirApp(page, entrarComo);
    await aba(page, 'oracao');
    await page.click('#ora-copiar');
    const txt = await page.evaluate(() => navigator.clipboard.readText());
    expect(txt).toContain('Pela saúde da minha mãe');
    expect(txt).not.toContain('Pedido particular');
  });
});

test.describe('Ofertas do evento', () => {
  test('sugere nomes parecidos do cadastro e liga com um toque', async ({ page, banco, entrarComo }) => {
    const id = crypto.randomUUID();
    banco.t.ofertas_evento.push({ id, evento: 'jantar-teste', criado_em: new Date().toISOString(), nome: 'Lukas', telefone: '', valor: 50, pago: false, pago_em: null, observacoes: '' });
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo);
    await aba(page, 'inscricoes');
    const card = page.locator(`[data-ofe="${id}"]`);
    await expect(card).toContainText('Quem é no cadastro de membros?');
    await card.locator('[data-ofe-membro]', { hasText: 'Lucas Teste Rocha' }).click();
    await expect.poll(() => banco.t.ofertas_evento.find((o) => o.id === id).nome).toBe('Lucas Teste Rocha');
    await expect(page.locator(`[data-ofe="${id}"]`)).not.toContainText('Quem é no cadastro');
    // apelidos e grafias da lista real da Festa de Natal (cadastro de mentira só para conferir a regra)
    const sug = await page.evaluate(() => {
      const antes = estado.membros;
      estado.membros = ['Michele Coimbra dos Santos', 'Gilson dos Santos Padilha', 'Emanuel de Souza Antunes', 'Vicentina Palmas', 'Alef Nascimento', 'Rosivaldo Passos', 'Wagner Adriano Ribeiro', 'Debora Silverio Alves'].map((nome, k) => ({ id: 'm' + k, nome, telefone: '' }));
      const r = Object.fromEntries(['Michelle', 'Gil', 'Manu', 'Vice', 'Aliff', 'Passos', 'Débora'].map((n) => [n, ofeSugestoes({ nome: n }).map((m) => m.nome)[0]]));
      estado.membros = antes; return r;
    });
    expect(sug).toEqual({ Michelle: 'Michele Coimbra dos Santos', Gil: 'Gilson dos Santos Padilha', Manu: 'Emanuel de Souza Antunes', Vice: 'Vicentina Palmas', Aliff: 'Alef Nascimento', Passos: 'Rosivaldo Passos', 'Débora': 'Debora Silverio Alves' });
  });
  test('cola a lista do WhatsApp, soma, marca entregue e lembra no WhatsApp @celular', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'inscricoes');
    await page.click('#ofe-abrir');
    await page.fill('#ofe-texto', 'Festa das crianças 19 de dezembro 2026\nOziel 50.00\nJoão Teste da Silva 20\nVice 20.00 pago\nPr Fernando 50\nBruno 50 pago dinheiro\n190.00');
    await expect(page.locator('#ofe-previa')).toContainText('5 ofertas · total R$ 190,00 · 2 já entregues');
    await expect(page.locator('#ofe-previa')).toContainText('deixadas de fora (sem nome e valor): Festa das crianças 19 de dezembro 2026');
    await page.click('#ofe-importar');
    await expect.poll(() => banco.t.ofertas_evento.length).toBe(5);
    expect(banco.t.ofertas_evento.find((o) => o.nome === 'Pr Fernando').valor).toBe(50);
    expect(banco.t.ofertas_evento.filter((o) => o.pago).map((o) => o.nome)).toEqual(['Vice', 'Bruno']);
    // nome igual ao cadastro já vem com o WhatsApp
    expect(banco.t.ofertas_evento.find((o) => o.nome === 'João Teste da Silva').telefone).not.toBe('');
    const resumo = page.locator('#ofe-resumo');
    await expect(resumo).toContainText('R$ 190,00');
    await expect(resumo).toContainText('R$ 70,00');
    await expect(resumo).toContainText('R$ 120,00');
    const oziel = banco.t.ofertas_evento.find((o) => o.nome === 'Oziel');
    expect(banco.t.ofertas_evento.find((o) => o.nome === 'Bruno').forma_pagamento).toBe('dinheiro');
    await page.locator(`[data-ofe="${oziel.id}"] [data-ofe-pago]`).click();
    await page.locator(`[data-ofe="${oziel.id}"] [data-ofe-forma="pix"]`).click();
    await expect.poll(() => banco.t.ofertas_evento.find((o) => o.nome === 'Oziel').pago).toBe(true);
    expect(banco.t.ofertas_evento.find((o) => o.nome === 'Oziel').forma_pagamento).toBe('pix');
    await expect(page.locator(`[data-ofe="${oziel.id}"]`)).toContainText('📱 Pix');
    await expect(resumo).toContainText('💵 Dinheiro: R$ 50,00');
    await expect(resumo).toContainText('R$ 70,00');
    const joao = banco.t.ofertas_evento.find((o) => o.nome === 'João Teste da Silva');
    const lembrar = page.locator(`[data-ofe="${joao.id}"] a.btn-wa`);
    const href = decodeURIComponent(await lembrar.getAttribute('href'));
    expect(href).toContain('R$ 20,00');
    expect(href).toContain('Paz do Senhor');
    expect(href).toContain('@mcsomosum');
    const txt = await page.evaluate(() => ofeTextoLista(ins.eventos.find((e) => e.codigo === ins.atual)));
    expect(txt).toContain('Oziel – R$ 50,00 ✅');
    expect(txt).toContain('Total: *R$ 190,00*');
  });
});

test.describe('Revisão 20/12: adesão e conferência', () => {
  test('Painel mostra quem já usa o app e lembra quem não abriu @celular', async ({ page, banco, entrarComo }) => {
    const agora = new Date().toISOString();
    banco.t.envios.push({ id: 'minha__' + ID.joao, data: { at: agora }, updated_at: agora }, { id: 'minha__' + ID.lucas, data: { at: agora }, updated_at: agora });
    banco.t.membros.find((m) => m.id === ID.lucas).minha_visto_em = agora;
    banco.t.push_inscricoes.push({ endpoint: 'https://push.teste.invalid/1', membro_id: ID.lucas, p256dh: 'x', auth: 'y' });
    await abrirApp(page, entrarComo, 'admin@teste.invalid');
    await aba(page, 'painel');
    const q = page.locator('#adesao');
    await expect(q).toContainText('Receberam o link');
    await expect(q.locator('.hbarras .item').nth(0).locator('.n')).toContainText('2');
    await expect(q.locator('.hbarras .item').nth(1).locator('.n')).toContainText('1');
    await expect(q.locator('.hbarras .item').nth(2).locator('.n')).toContainText('1');
    await q.locator('summary').click();
    await expect(q).toContainText('João Teste da Silva');
    await q.locator(`[data-ad-lembrar="${ID.joao}"]`).click();
    const links = await abertos(page);
    expect(decodeURIComponent(links.at(-1))).toContain(ID.tokenJoao);
  });
  test('Mutirão: WhatsApp repetido de propósito (família) é marcado e some do aviso @celular', async ({ page, banco, entrarComo }) => {
    banco.t.membros.find((m) => m.id === ID.pedrinho).telefone = '(41) 99999-0001'; // mesmo número do pai
    await abrirApp(page, entrarComo);
    await aba(page, 'membros');
    await page.selectOption('#mb-filtro', 'incompletos');
    await expect(page.locator('#aba-membros')).toContainText('WhatsApp repetido (1)');
    await page.click('[data-wafam]');
    await expect(page.locator('#aba-membros')).not.toContainText('WhatsApp repetido');
    await expect(page.locator('#aba-membros')).toContainText('1 número marcado como família');
    await expect.poll(() => banco.t.envios.find((e) => e.id === 'wafam__5541999990001')?.data?.ids?.sort()).toEqual([ID.joao, ID.pedrinho].sort());
    // outra pessoa entra no mesmo número: o aviso volta
    banco.t.membros.find((m) => m.id === ID.carlos).telefone = '(41) 99999-0001';
    await page.reload();
    await expect(page.locator('#aba-membros, #aba-hoje').first()).toBeVisible();
    await aba(page, 'membros');
    await page.selectOption('#mb-filtro', 'incompletos');
    await expect(page.locator('#aba-membros')).toContainText('WhatsApp repetido (1)');
  });

  test('Mutirão: conferir um por um salva batismo, nascimento e e-mail @celular', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'membros');
    await page.selectOption('#mb-filtro', 'incompletos');
    await page.click('#mut-conferir');
    await expect(page.locator('#conf-tela')).toContainText('Ana Teste Souza');
    await page.click('#conf-salvar');
    await expect(page.locator('#toast')).toContainText('batizado');
    await page.click('[data-conf-bat="sim"]');
    await page.click('#conf-salvar');
    await expect.poll(() => banco.t.membros.find((m) => m.id === ID.ana).batizado).toBe(true);
    expect(banco.t.membros.find((m) => m.id === ID.ana).categoria).toBe('membro');
    await expect.poll(() => banco.t.envios.some((e) => e.id === 'conf__' + ID.ana)).toBe(true); // gravado logo depois do cadastro
    await expect(page.locator('#conf-tela')).toContainText('Carlos Teste Lima');
    await page.fill('#conf-nasc', '1980-03-04');
    await page.fill('#conf-email', 'Carlos@Teste.invalid');
    await page.click('#conf-salvar');
    await expect.poll(() => banco.t.membros.find((m) => m.id === ID.carlos).email).toBe('carlos@teste.invalid');
    expect(banco.t.membros.find((m) => m.id === ID.carlos).nascimento).toBe('1980-03-04');
    await expect(page.locator('#conf-tela')).not.toContainText('Carlos Teste Lima');
  });
});

test.describe('Inscrições', () => {
  test('inclui inscrição manual e encerra as inscrições', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'inscricoes');
    await expect(page.locator('#aba-inscricoes')).toContainText('João Teste da Silva');
    page.on('dialog', (d) => d.accept());
    await page.click('#ins-encerrar');
    await expect.poll(() => banco.t.eventos_inscricao.find((e) => e.codigo === 'jantar-teste').ativo).toBe(false);
  });
  test('marca como pago escolhendo a forma de pagamento (Pix, dinheiro, cartão)', async ({ page, banco, entrarComo }) => {
    const i = banco.t.inscricoes_evento[0];
    await abrirApp(page, entrarComo);
    await page.evaluate(() => { EVENTOS_VALORES['jantar-teste'] = { faixas: [[3, 30], [Infinity, 50]], textos: [] }; });
    await aba(page, 'inscricoes');
    const card = page.locator(`[data-ins="${i.id}"]`);
    await card.locator('[data-ins-pago]').click();
    await card.locator('[data-ins-forma="debito"]').click();
    await expect.poll(() => banco.t.inscricoes_evento[0].forma_pagamento).toBe('debito');
    expect(banco.t.inscricoes_evento[0].pago).toBe(true);
    await expect(page.locator(`[data-ins="${i.id}"]`)).toContainText('💳 Cartão débito');
    await expect(page.locator('#aba-inscricoes')).toContainText('💳 Cartão débito: R$ 30,00');
    // trocar a forma depois, em Mais
    await page.locator(`[data-ins="${i.id}"] [data-ins-mais]`).click();
    await page.locator(`[data-ins="${i.id}"] .ins-e-forma`).selectOption('dinheiro');
    await page.locator(`[data-ins="${i.id}"] [data-ins-forma-salvar]`).click();
    await expect.poll(() => banco.t.inscricoes_evento[0].forma_pagamento).toBe('dinheiro');
  });
  test('muda quem vai junto depois da inscrição e recalcula o valor @celular', async ({ page, banco, entrarComo }) => {
    const i = banco.t.inscricoes_evento[0]; i.pago = true; i.pago_em = new Date().toISOString();
    await abrirApp(page, entrarComo);
    await page.evaluate(() => { EVENTOS_VALORES['jantar-teste'] = { faixas: [[3, 30], [Infinity, 50]], textos: [] }; });
    await aba(page, 'inscricoes');
    const card = page.locator(`[data-ins="${i.id}"]`);
    await expect(card).toContainText('2 pessoas · R$ 30,00');
    await card.locator('[data-ins-mais]').click();
    await expect(card.locator('.ins-p-adultos')).toHaveValue('Maria Teste da Silva');
    await card.locator('.ins-p-adultos').fill('Maria Teste da Silva\nconvidado');
    await card.locator('.ins-p-criancas').fill('Pedro\nAna');
    await expect(card.locator('.ins-p-resumo')).toContainText('Total: 5 pessoas · R$ 50,00 (antes: 2 · R$ 30,00) · falta pagar R$ 20,00');
    page.once('dialog', (d) => d.accept()); // já pagou a diferença
    await card.locator('[data-ins-pessoas]').click();
    await expect.poll(() => banco.t.inscricoes_evento[0].acompanhantes.length).toBe(4);
    expect(banco.t.inscricoes_evento[0].acompanhantes.filter((a) => a.crianca).map((a) => a.nome)).toEqual(['Pedro', 'Ana']);
    expect(banco.t.inscricoes_evento[0].pago).toBe(true);
    await expect(page.locator(`[data-ins="${i.id}"]`)).toContainText('5 pessoas · R$ 50,00');
  });
});

test.describe('Agenda', () => {
  test('cria evento e recusa data final antes do início @celular', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'agenda');
    await page.click('#ag-novo');
    await page.fill('#ag-titulo', 'Vigília de Teste');
    await page.fill('#ag-data', diasAtras(-5));
    await page.fill('#ag-fim', diasAtras(-4)); // termina antes de começar
    await page.click('#ag-salvar');
    await expect(page.locator('#toast')).toContainText('data final é antes');
    await page.fill('#ag-fim', '');
    await page.fill('#ag-hora', '22:00');
    await page.click('#ag-salvar');
    await expect(page.locator('#toast')).toContainText('Agenda salva');
    expect(banco.t.agenda.find((a) => a.titulo === 'Vigília de Teste')).toMatchObject({ tipo: 'evento', data: diasAtras(-5), publico: true });
  });
  test('mídia também consegue criar evento', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo, 'midia@teste.invalid').catch(() => {});
    await expect(page.locator('#aba-agenda')).toBeVisible();
    await page.click('#ag-novo');
    await page.fill('#ag-titulo', 'Evento da Mídia');
    await page.fill('#ag-data', diasAtras(-7));
    await page.click('#ag-salvar');
    await expect(page.locator('#toast')).toContainText('Agenda salva');
    expect(banco.t.agenda.some((a) => a.titulo === 'Evento da Mídia')).toBe(true);
  });
});

test.describe('Mural, testemunho e check-in Kids (19/12)', () => {
  test('secretaria publica o versículo da semana buscando o texto pela referência', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'agenda');
    await page.click('[data-mu-novo="versiculo"]');
    await page.fill('#mu-titulo', 'João 15');
    await page.click('#mu-buscar');
    await expect(page.locator('#toast')).toContainText('capítulo e versículo');
    await page.fill('#mu-titulo', 'joão 15:5');
    await page.click('#mu-buscar');
    await expect(page.locator('#mu-texto')).toHaveValue(/Eu sou a videira/);
    await expect(page.locator('#mu-titulo')).toHaveValue('João 15:5');
    await page.click('#mu-salvar');
    await expect(page.locator('#toast')).toContainText('Versículo da semana publicado');
    const v = banco.t.mural.find((x) => x.tipo === 'versiculo');
    expect(v).toMatchObject({ titulo: 'João 15:5', versiculos: 'NVI' });
    const fim = new Date(v.inicio + 'T12:00:00'); fim.setDate(fim.getDate() + 6);
    expect(v.fim).toBe(fim.toLocaleDateString('en-CA'));
    await expect(page.locator('#mu-lista')).toContainText('Versículo da semana');
  });

  test('secretaria publica a Palavra de domingo e um aviso; tira do mural', async ({ page, banco, entrarComo }) => {
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo);
    await aba(page, 'agenda');
    await page.click('[data-mu-novo="palavra"]');
    await page.fill('#mu-titulo', 'Permanecer para frutificar');
    await page.fill('#mu-vers', 'João 15:1-8');
    await page.fill('#mu-top', 'Jesus é a videira\n\nPermanecer é escolha diária');
    await page.click('#mu-salvar');
    await expect(page.locator('#toast')).toContainText('Palavra de domingo publicada');
    expect(banco.t.mural[0]).toMatchObject({ tipo: 'palavra', titulo: 'Permanecer para frutificar', versiculos: 'João 15:1-8', topicos: ['Jesus é a videira', 'Permanecer é escolha diária'] });
    await page.click('[data-mu-novo="aviso"]');
    await page.fill('#mu-titulo', 'Culto de Ano Novo');
    await page.fill('#mu-link', 'http://inseguro.invalid');
    await page.click('#mu-salvar');
    await expect(page.locator('#toast')).toContainText('https://');
    await page.fill('#mu-link', '');
    await page.setInputFiles('#mu-img', FOTO);
    await page.click('#mu-salvar');
    await expect(page.locator('#mu-lista')).toContainText('Culto de Ano Novo');
    const aviso = banco.t.mural.find((x) => x.titulo === 'Culto de Ano Novo');
    expect(aviso.imagem).toMatch(/\.(jpg|png|webp)$/);
    expect(banco.arquivos['mural/' + aviso.imagem]).toBe(true);
    await page.click(`[data-mu-tirar="${aviso.id}"]`);
    await expect.poll(() => banco.t.mural.find((x) => x.id === aviso.id).ativo).toBe(false);
  });
  test('mídia começa a transmissão, avisa os membros e encerra', async ({ page, banco, entrarComo }) => {
    banco.t.push_inscricoes.push({ endpoint: 'https://push.teste.invalid/1', membro_id: ID.joao, p256dh: 'x'.repeat(60), auth: 'y'.repeat(20) });
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo, 'midia@teste.invalid').catch(() => {});
    await page.click('#ao-form summary');
    await page.fill('#ao-titulo', 'Culto da Virada');
    await page.click('#ao-comecar');
    await expect(page.locator('#toast')).toContainText('Cole o link do YouTube');
    await page.fill('#ao-youtube', 'https://site-errado.com/youtube.com/');
    await page.click('#ao-comecar');
    await expect(page.locator('#toast')).toContainText('não parece ser do YouTube');
    expect(banco.t.transmissoes).toHaveLength(0);
    await page.fill('#ao-youtube', 'youtube.com/live/abc123');
    await page.check('#ao-instagram');
    await page.click('#ao-comecar');
    await expect(page.locator('#ao-caixa')).toContainText('No ar: Culto da Virada');
    await expect(page.locator('#ao-caixa')).toContainText('Notificação enviada para 1 celular');
    expect(banco.t.transmissoes[0]).toMatchObject({ titulo: 'Culto da Virada', youtube: 'https://youtube.com/live/abc123', instagram: 'https://www.instagram.com/mcsomosum' });
    const wa = new URL(await page.locator('#ao-caixa a.btn-wa').getAttribute('href')).searchParams.get('text');
    expect(wa).toContain('https://youtube.com/live/abc123');
    await page.click('#ao-encerrar');
    await expect(page.locator('#ao-form')).toBeVisible();
    expect(banco.t.transmissoes[0].fim).toBeTruthy();
    await expect(page.locator('#ao-youtube')).toHaveValue('https://youtube.com/live/abc123'); // próximo culto já vem com o link
  });
  test('se a notificação falhar, o quadro fica no ar e dá para enviar de novo', async ({ page, banco, entrarComo }) => {
    test.info().annotations.push({ type: 'erros-esperados' });
    const falha = { quando: (r) => r.caminho.endsWith('/functions/v1/avisos-celular') && r.metodo === 'POST', status: 500, corpo: {} };
    banco.falhas.push(falha);
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo, 'midia@teste.invalid').catch(() => {});
    await page.click('#ao-form summary');
    await page.check('#ao-instagram');
    await page.click('#ao-comecar');
    await expect(page.locator('#ao-caixa')).toContainText('ainda não foi enviada');
    banco.falhas.length = 0;
    await page.click('#ao-avisar');
    await expect(page.locator('#ao-caixa')).toContainText('Notificação enviada para 0 celulares');
  });
  test('mídia também publica no mural', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo, 'midia@teste.invalid').catch(() => {});
    await expect(page.locator('#aba-agenda')).toBeVisible();
    await page.click('[data-mu-novo="aviso"]');
    await page.fill('#mu-titulo', 'Arte da Mídia');
    await page.click('#mu-salvar');
    await expect(page.locator('#mu-lista')).toContainText('Arte da Mídia');
    expect(banco.t.mural).toHaveLength(1);
  });
  test('testemunho do membro vai para o mural só com o primeiro nome', async ({ page, banco, entrarComo }) => {
    banco.t.minha_recados.push({ id: 'd0000000-0000-4000-8000-0000000000d3', membro_id: ID.joao, tipo: 'testemunho', texto: 'Deus me deu um emprego novo!', criado_em: new Date().toISOString(), situacao: 'novo', resolvido_em: null, resolvido_por: '' });
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo);
    await expect(page.locator('#aba-hoje')).toContainText('✨ Testemunho');
    await page.click('[data-rc-mural]');
    await expect.poll(() => banco.t.minha_recados[0].situacao).toBe('resolvido');
    expect(banco.t.mural[0]).toMatchObject({ tipo: 'testemunho', texto: 'Deus me deu um emprego novo!', membro_id: ID.joao });
  });
  test('Kids: entrega a criança só com o código certo', async ({ page, banco, entrarComo }) => {
    banco.t.kids_checkin.push({ id: crypto.randomUUID(), crianca_id: ID.pedrinho, responsavel_id: ID.joao, data: new Date().toLocaleDateString('en-CA'), codigo: '4821', entrada_em: new Date().toISOString(), saida_em: null, saida_por: '' });
    const respostas = ['1111', '4821'];
    page.on('dialog', (d) => d.accept(respostas.shift()));
    await abrirApp(page, entrarComo);
    await aba(page, 'kids');
    await expect(page.locator('#kc-lista')).toContainText('1 no Kids agora');
    await expect(page.locator('#kc-lista')).toContainText('Pedrinho Teste da Silva');
    await page.click('[data-kc-entregar]');
    await expect(page.locator('#toast')).toContainText('Código não confere');
    expect(banco.t.kids_checkin[0].saida_em).toBeNull();
    await page.click('[data-kc-entregar]');
    await expect(page.locator('#kc-lista')).toContainText('Entregue ✓');
    expect(banco.t.kids_checkin[0].saida_em).not.toBeNull();
  });
});

test.describe('Aba Células (20/12)', () => {
  test('lista as células com líder e pessoas, coloca alguém e volta para a aba @celular', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    if (await page.locator('#btn-mais').isVisible()) { await page.click('#btn-mais'); await page.click('#menu-mais [data-aba=celulas]'); }
    else await page.click('nav [data-aba=celulas]');
    const el = page.locator('#aba-celulas');
    await expect(el).toContainText('Célula Teste');
    await expect(el).toContainText('Outra Célula Teste');
    await expect(el).toContainText('Líder: Líder Teste');
    await expect(el).toContainText(/2\s*pessoas em células/);
    await el.locator(`[data-cl-editar="${ID.celula}"]`).click();
    await expect(page.locator('#aba-atividade')).toContainText('Pessoas da célula (1)');
    await page.selectOption('#cel-add', ID.joao);
    await expect.poll(() => banco.t.celula_membros.some((x) => x.atividade_id === ID.celula && x.membro_id === ID.joao)).toBe(true);
    await expect(page.locator('#aba-atividade')).toContainText('Pessoas da célula (2)');
    await page.locator('#aba-atividade .barra-voltar [data-voltar]').first().click();
    await expect(el).toBeVisible();
    await expect(el).toContainText(/3\s*pessoas em células/);
  });
  test('Fazer chamada abre a Presença já na célula', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'celulas');
    await page.locator(`[data-cl-chamada="${ID.celula}"]`).click();
    await expect(page.locator('#aba-presenca')).toBeVisible();
    await expect(page.locator('#pr-ativ')).toHaveValue(ID.celula);
  });
});

test.describe('Presença e Kids', () => {
  test('chamada manual marca presença', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'presenca');
    await page.selectOption('#pr-ativ', { label: 'Culto de Teste (todo dia)' });
    await page.fill('#pr-busca', 'Lucas');
    await page.locator('[data-pr-marcar]').first().click();
    await expect.poll(() => banco.t.presencas.some((p) => p.membro_id === ID.lucas && p.origem === 'chamada' && p.data === new Date().toLocaleDateString('en-CA'))).toBe(true);
  });
  test('Kids mostra criança na faixa certa', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'kids');
    await page.click('[data-kj-faixa=kids]');
    await expect(page.locator('#aba-kids')).toContainText('Pedrinho');
  });
});

test.describe('Escalas', () => {
  test('abre a escala do culto e mostra os voluntários', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'escalas');
    await page.locator('[data-es-culto]').first().click();
    await expect(page.locator('#aba-escalas')).toContainText('Lucas');
  });
  test('mensagens aos voluntários levam os emojis, o rodapé Somos Um e o convite da Minha Somos Um @celular', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'escalas');
    await page.click('#aba-escalas [data-es-sub="msg"]');
    const aba_ = page.locator('#aba-escalas');
    await expect(aba_).toContainText('Resgatando Vidas');
    await expect(aba_).toContainText('Minha Somos Um');
    const link = await aba_.locator('a.btn-wa').first().getAttribute('href');
    const txt = new URL(link).searchParams.get('text');
    expect(link).toContain('api.whatsapp.com/send');
    expect(txt).toContain('🙏');
    expect(txt).toContain('Resgatando Vidas');
    expect(txt).toContain('instagram.com/mcsomosum');
    expect(txt).toContain('minha.html?p=');
  });
});

test.describe('Tesouraria', () => {
  test('valores altos cabem nos quadros em qualquer celular @celular', async ({ page, banco, entrarComo }) => {
    const [e, s] = banco.t.tesouraria_lancamentos;
    e.valor = 111055.94; s.valor = 114191.9;
    await abrirApp(page, entrarComo, 'tesoureiro@teste.invalid');
    await aba(page, 'tesouraria');
    await expect(page.locator('.ts-kpis')).toContainText('3.135,96');
    await page.addStyleTag({ content: '* { font-family: "DejaVu Sans", Verdana, sans-serif !important; }' }); // letra larga: o pior caso
    for (const width of [320, 375, 393, 430, 560, 640, 800]) {
      await page.setViewportSize({ width, height: 850 });
      const vazando = await page.evaluate(() => [...document.querySelectorAll('.ts-kpis .num, .ts-barras .n')].filter((n) => {
        const r = document.createRange(); r.selectNodeContents(n);
        const t = r.getBoundingClientRect(), q = n.closest('.card').getBoundingClientRect();
        return t.right > q.right - 4 || t.left < q.left + 4 || r.getClientRects().length > 1 || n.scrollWidth > n.clientWidth + 1;
      }).map((n) => n.textContent));
      expect(vazando, `largura ${width}`).toEqual([]);
      const abas = await page.evaluate(() => [...document.querySelectorAll('nav button span:not(.tag)')].filter((x) => x.offsetParent && x.scrollWidth > x.clientWidth).map((x) => x.textContent));
      if (width < 720) expect(abas, `menu em ${width}`).toEqual([]);
    }
  });
  test('aviso "Já fiz o Pix" da Minha Somos Um vira lançamento ligado ao membro', async ({ page, banco, entrarComo }) => {
    banco.arquivos['comprovantes-semear/c0000000-0000-4000-8000-000000000001.jpg'] = true;
    banco.t.minha_semeaduras.push({ id: crypto.randomUUID(), membro_id: ID.maria, tipo: 'dizimo', valor: 320, forma_pagamento: 'pix', comprovante: 'c0000000-0000-4000-8000-000000000001.jpg', criado_em: new Date().toISOString(), situacao: 'novo', lancamento_id: null, resolvido_por: '' });
    await abrirApp(page, entrarComo, 'tesoureiro@teste.invalid');
    await page.click('#nav-tesouraria');
    await expect(page.locator('#aba-tesouraria')).toContainText('Avisos da Minha Somos Um');
    await expect(page.locator('[data-ts-aviso-comp]')).toHaveAttribute('href', /comprovantes-semear\/c0000000-0000-4000-8000-000000000001\.jpg/);
    await page.click('[data-ts-aviso-lancar]');
    await expect(page.locator('#tsf-valor')).toHaveValue('320');
    await page.click('#tsf-salvar');
    await expect.poll(() => banco.t.minha_semeaduras[0].situacao).toBe('lancado');
    expect(banco.t.tesouraria_lancamentos.at(-1)).toMatchObject({ tipo: 'entrada', valor: 320, categoria: 'Dízimos', forma_pagamento: 'Pix', membro_id: ID.maria });
    await expect(page.locator('#aba-tesouraria')).not.toContainText('Avisos da Minha Somos Um');
  });
  test('doação de alimentos avisada pela Minha Somos Um: tesoureiro marca "Recebido"', async ({ page, banco, entrarComo }) => {
    banco.t.minha_semeaduras.push({ id: crypto.randomUUID(), membro_id: ID.maria, tipo: 'social', valor: null, forma_pagamento: 'alimento', itens: 'Arroz, Feijão', criado_em: new Date().toISOString(), situacao: 'novo', lancamento_id: null, resolvido_por: '' });
    await abrirApp(page, entrarComo, 'tesoureiro@teste.invalid');
    await page.click('#nav-tesouraria');
    await expect(page.locator('#aba-tesouraria')).toContainText('Arroz, Feijão');
    const antes = banco.t.tesouraria_lancamentos.length;
    await page.click('[data-ts-aviso-recebido]');
    await expect.poll(() => banco.t.minha_semeaduras[0].situacao).toBe('lancado');
    expect(banco.t.tesouraria_lancamentos.length).toBe(antes); // alimento não vira lançamento em dinheiro
  });
  test('tesoureiro liga e desliga a % da meta na Minha Somos Um', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo, 'tesoureiro@teste.invalid');
    await page.click('#nav-tesouraria');
    await expect(page.locator('#aba-tesouraria')).toContainText('LIGADO');
    await page.click('#ts-pct');
    await expect.poll(() => banco.t.tesouraria_config[0].valor).toBe(false);
    await expect(page.locator('#aba-tesouraria')).toContainText('DESLIGADO');
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#semear')).toContainText('Semeie na Casa');
    await expect(page.locator('#semear .sm-pct')).toHaveCount(0);
  });
  test('secretária não vê os avisos de Pix (só tesoureiros)', async ({ banco, entrarComo, page }) => {
    banco.t.minha_semeaduras.push({ id: crypto.randomUUID(), membro_id: ID.maria, tipo: 'oferta', valor: 10, forma_pagamento: 'Pix', criado_em: new Date().toISOString(), situacao: 'novo', lancamento_id: null, resolvido_por: '' });
    await abrirApp(page, entrarComo, 'secretaria@teste.invalid');
    const r = await page.evaluate(async () => (await sb.from('minha_semeaduras').select('*')).data);
    expect(r || []).toHaveLength(0);
    banco.arquivos['comprovantes-semear/c0000000-0000-4000-8000-000000000002.jpg'] = true;
    const link = await page.evaluate(async () => (await sb.storage.from('comprovantes-semear').createSignedUrl('c0000000-0000-4000-8000-000000000002.jpg', 60)).data);
    expect(link).toBeNull(); // comprovante de dízimo: só tesoureiro abre
  });
  test('saldo acumulado conta todos os meses anteriores, mesmo com mais de 1.000 lançamentos', async ({ page, banco, entrarComo }) => {
    const base = { ...banco.t.tesouraria_lancamentos[0], membro_id: null, data: '2020-01-10', descricao: 'antigo' };
    for (let i = 0; i < 1200; i++) banco.t.tesouraria_lancamentos.push({ ...base, id: 'a' + i, valor: 1, forma_pagamento: i < 200 ? 'Dinheiro' : 'Pix' });
    await abrirApp(page, entrarComo, 'tesoureiro@teste.invalid');
    await page.click('#nav-tesouraria');
    await expect(page.locator('#aba-tesouraria')).toContainText('1.259,50'); // 1.200 antigos + 100 - 40,50 do mês
    await expect(page.locator('.ts-veio')).toContainText('1.200,00'); // o que veio dos meses anteriores
    await expect(page.locator('#aba-tesouraria')).toContainText('200,00');
    expect(banco.chamadas.filter((c) => c.caminho === '/rest/v1/tesouraria_lancamentos' && c.metodo === 'GET')).toHaveLength(1);
  });
  test('lança uma entrada e o saldo muda', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo, 'tesoureiro@teste.invalid');
    await page.click('#nav-tesouraria');
    await expect(page.locator('#aba-tesouraria')).toContainText('Dízimo João Teste');
    const antes = banco.t.tesouraria_lancamentos.length;
    await page.click('#ts-novo');
    await page.selectOption('#tsf-tipo', 'entrada');
    await page.fill('#tsf-desc', 'Oferta do culto (teste)');
    await page.fill('#tsf-valor', '25.50');
    await page.selectOption('#tsf-cat', 'Ofertas');
    await page.click('#tsf-salvar');
    await expect.poll(() => banco.t.tesouraria_lancamentos.length).toBe(antes + 1);
    expect(banco.t.tesouraria_lancamentos.at(-1)).toMatchObject({ tipo: 'entrada', valor: 25.5, categoria: 'Ofertas' });
    await expect(page.locator('#aba-tesouraria')).toContainText('Oferta do culto (teste)');
  });
});

test.describe('Páginas de impressão (logado)', () => {
  test('listagem de membros', async ({ page, entrarComo }) => {
    await entrarComo('secretaria@teste.invalid');
    await page.goto('/listagem.html');
    await expect(page.locator('body')).toContainText('João Teste da Silva');
    await expect(page.locator('body')).not.toContainText('Roberto Teste Inativo');
  });
  test('listagem sem login não mostra ninguém', async ({ page }) => {
    await page.goto('/listagem.html');
    await expect(page.locator('body')).not.toContainText('João Teste da Silva');
  });
  test('certificado de apresentação da criança', async ({ page, banco, entrarComo }) => {
    await entrarComo('secretaria@teste.invalid');
    await page.goto(`/certificado.html?id=${ID.pedrinho}`);
    await expect(page.locator('body')).toContainText('Pedrinho');
  });
});

test.describe('Página do líder de célula', () => {
  test('marca presença e salva o relatório da célula @celular', async ({ page, banco, entrarComo }) => {
    await entrarComo('lider@teste.invalid');
    await page.goto('/lider.html');
    await expect(page.locator('body')).toContainText('Lucas');
    await page.click(`[data-marcar="${ID.lucas}"]`);
    await expect.poll(() => banco.t.presencas.some((p) => p.atividade_id === ID.celula && p.membro_id === ID.lucas)).toBe(true);
    await expect(page.locator(`[data-marcar="${ID.lucas}"]`)).toContainText('Veio');
    await page.fill('#r-vis', '2');
    await page.fill('#r-dec', '1');
    await page.fill('#r-ofe', '35,00');
    await page.click('#r-salvar');
    await expect.poll(() => banco.t.celula_relatorios.length).toBe(1);
    expect(banco.t.celula_relatorios[0]).toMatchObject({ atividade_id: ID.celula, visitantes: 2, decisoes: 1 });
  });
});

test.describe('Retrospectiva do ano (20/12)', () => {
  test('Painel abre os slides, navega e baixa a imagem; slide com zero não aparece', async ({ page, banco, entrarComo }) => {
    banco.retro = { cultos_escala: 26, servicos: 249, servidores: 54 };
    await abrirApp(page, entrarComo);
    await aba(page, 'painel');
    const ano = new Date().getFullYear();
    await page.click(`[data-rt-abrir="${ano}"]`);
    await expect(page.locator('#rt-slide canvas')).toBeVisible();
    const slides = await page.evaluate(() => rt.slides.map((s) => (s.capa ? 'capa' : s.fim ? 'fim' : s.rot)));
    expect(slides[0]).toBe('capa');
    expect(slides.at(-1)).toBe('fim');
    expect(slides).toContain('vezes que alguém serviu');
    expect(slides).not.toContain('pedidos de oração'); // zero: não aparece
    await page.click('#rt-prox');
    await expect(page.locator('#rt-slide')).toHaveAttribute('data-n', '2');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#rt-slide')).toHaveAttribute('data-n', '1');
    const baixou = page.waitForEvent('download');
    await page.click('#rt-baixar');
    expect((await baixou).suggestedFilename()).toBe(`retrospectiva-${ano}-01.png`);
    await page.click('#rt-fechar');
    await expect(page.locator('#rt-tela')).toHaveCount(0);
  });
});

test.describe('Cuidado pastoral e linha do tempo (20/12)', () => {
  test('ficha mostra a linha do tempo e registra um cuidado sem pedir "sair sem salvar"', async ({ page, banco, entrarComo }) => {
    banco.t.membros.find((m) => m.id === ID.joao).data_batismo = '2026-03-15';
    banco.t.ausencias_contatos = [{ id: crypto.randomUUID(), membro_id: ID.joao, feito_em: '2026-10-01T12:00:00Z', canal: 'whatsapp', feito_por: 'secretaria@teste.invalid', nota: '' }];
    await abrirApp(page, entrarComo);
    await page.evaluate((id) => abrirForm(id), ID.joao);
    await page.click('[data-cd-abrir]');
    await expect(page.locator('#cd-lista')).toContainText('Batismo nas águas');
    await expect(page.locator('#cd-lista')).toContainText('Sentimos falta');
    await page.click('[data-cd-novo]');
    await page.selectOption('#cd-tipo', 'visita');
    await page.fill('#cd-nota', 'Família bem, pediu oração pelo emprego');
    await page.click('#cd-salvar');
    await expect(page.locator('#toast')).toContainText('Cuidado registrado');
    expect(banco.t.cuidados[0]).toMatchObject({ membro_id: ID.joao, tipo: 'visita', nota: 'Família bem, pediu oração pelo emprego' });
    await expect(page.locator('#cd-lista')).toContainText('Cuidado: Visita');
    await expect(page.locator('#cd-lista')).toContainText('pediu oração pelo emprego');
    let perguntou = false;
    page.on('dialog', (d) => { perguntou = true; d.accept(); });
    await page.click('.barra-voltar [data-voltar]');
    expect(perguntou).toBe(false);
  });
});

test.describe('Central de pendências na aba Hoje (20/12)', () => {
  test('mostra só o que tem pendência e leva para o lugar certo', async ({ page, banco, entrarComo }) => {
    banco.t.pedidos_oracao.push({ id: crypto.randomUUID(), criado_em: new Date().toISOString(), nome: 'Ana', telefone: '41999990000', pedido: 'Saúde', sigilo: false, quer_contato: false, situacao: 'novo', observacoes: '', atualizado_em: new Date().toISOString() });
    await abrirApp(page, entrarComo);
    const central = page.locator('#pd-central');
    const novos = banco.t.pedidos_oracao.filter((p) => p.situacao === 'novo').length;
    await expect(central).toContainText(`${novos} pedidos de oração novos`);
    await expect(central).not.toContainText('comprovantes');
    await central.locator('[data-pd-ir="aba:oracao:abertos"]').click();
    await expect(page.locator('#aba-oracao')).toBeVisible();
  });
});

test.describe('Banco de dons na aba Membros (20/12)', () => {
  test('secretaria filtra por dom e vê quem tem', async ({ page, banco, entrarComo }) => {
    banco.t.membros_dons.push({ membro_id: ID.joao, dons: ['Tocar instrumento', 'Elétrica'], outro: '', atualizado_em: new Date().toISOString() });
    banco.t.membros_dons.push({ membro_id: ID.maria, dons: ['Cozinhar'], outro: 'libras', atualizado_em: new Date().toISOString() });
    await abrirApp(page, entrarComo);
    await aba(page, 'membros');
    await page.selectOption('#mb-filtro', 'dons');
    await expect(page.locator('#aba-membros')).toContainText('2 pessoas já marcaram');
    const grafico = page.locator('#dn-grafico');
    await expect(grafico.locator('.dn-barra')).toHaveCount(4);
    await expect(grafico).toContainText('Ninguém marcou ainda');
    await grafico.locator('[data-dn-filtro="Elétrica"]').click();
    await expect(grafico.locator('.dn-explode')).toContainText('João');
    await expect(page.locator('#aba-membros .card.linha')).toHaveCount(1);
    await expect(page.locator('#aba-membros .card.linha')).toContainText('João');
    await grafico.locator('[data-dn-filtro="__outro"]').click();
    await expect(page.locator('#aba-membros .card.linha')).toContainText('libras');
  });
});

test.describe('Rede de ajuda no Painel (20/12)', () => {
  test('registra cesta ligada ao cadastro e ajuda em dinheiro exige forma de pagamento', async ({ page, banco, entrarComo }) => {
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo);
    await aba(page, 'painel');
    await page.click('#aj-novo');
    const joao = banco.t.membros.find((m) => m.id === ID.joao);
    await page.fill('#aj-nome', joao.nome);
    await expect(page.locator('#aj-achou')).toContainText('Ligado ao cadastro');
    await page.fill('#aj-qtd', '2');
    await page.click('#aj-salvar');
    await expect(page.locator('#toast')).toContainText('Ajuda registrada');
    expect(banco.t.ajudas[0]).toMatchObject({ membro_id: ID.joao, tipo: 'cesta', quantidade: 2, telefone: joao.telefone });
    await page.click('#aj-novo');
    await page.fill('#aj-nome', 'Família Vizinha');
    await page.fill('#aj-tel', '41 98888-7777');
    await page.selectOption('#aj-tipo', 'dinheiro');
    await page.fill('#aj-valor', '50');
    await page.click('#aj-salvar');
    await expect(page.locator('#toast')).toContainText('forma de pagamento');
    await page.selectOption('#aj-forma', 'pix');
    await page.click('#aj-salvar');
    await expect.poll(() => banco.t.ajudas.length).toBe(2);
    expect(banco.t.ajudas[1]).toMatchObject({ membro_id: null, nome: 'Família Vizinha', tipo: 'dinheiro', valor: 50, forma_pagamento: 'pix' });
    await expect(page.locator('#aba-painel')).toContainText('cestas este mês');
    await expect(page.locator('#aba-painel')).toContainText('não é da igreja');
    await page.evaluate((id) => abrirForm(id), ID.joao);
    await page.click('[data-cd-abrir]');
    await expect(page.locator('#cd-lista')).toContainText('Recebeu ajuda: Cesta básica (2)');
  });
});

test.describe('Enquetes no Painel (20/12)', () => {
  test('secretaria cria, vê só a contagem e encerra', async ({ page, banco, entrarComo }) => {
    page.on('dialog', (d) => d.accept());
    await abrirApp(page, entrarComo);
    await aba(page, 'painel');
    await page.click('#eq-novo');
    await page.fill('#eq-perg', 'Melhor horário do culto de quarta?');
    await page.fill('#eq-ops', '19h30');
    await page.click('#eq-salvar');
    await expect(page.locator('#toast')).toContainText('2 a 8 opções');
    await page.fill('#eq-ops', '19h30\n20h\n\n20h');
    await page.click('#eq-salvar');
    await expect(page.locator('#toast')).toContainText('Enquete publicada');
    expect(banco.t.enquetes[0]).toMatchObject({ pergunta: 'Melhor horário do culto de quarta?', opcoes: ['19h30', '20h'], so_membros: true });
    banco.t.enquete_votos.push({ enquete_id: banco.t.enquetes[0].id, membro_id: ID.joao, opcao: 1 });
    expect(await page.evaluate(async () => (await sb.from('enquete_votos').select('*')).data)).toEqual([]); // voto secreto
    await page.evaluate(() => eqCarregar());
    await expect(page.locator('#aba-painel')).toContainText('1 voto');
    await page.click('[data-eq-encerrar]');
    await expect(page.locator('#aba-painel')).toContainText('Encerrada');
  });
});

test.describe('Conversa com o pastor na Agenda (20/12)', () => {
  test('secretaria abre horários e vê quem marcou', async ({ page, banco, entrarComo }) => {
    await abrirApp(page, entrarComo);
    await aba(page, 'agenda');
    await page.click('#cv-novo');
    await page.fill('#cv-horas', '14h, 25h');
    await page.click('#cv-salvar');
    await expect(page.locator('#toast')).toContainText('não entendi');
    await page.fill('#cv-horas', '14h, 14h30 15h');
    await page.fill('#cv-local', 'Sala pastoral');
    await page.click('#cv-salvar');
    await expect(page.locator('#toast')).toContainText('3 horários abertos');
    expect(banco.t.conversa_horarios).toHaveLength(3);
    banco.t.conversa_horarios[1].membro_id = ID.joao;
    await page.evaluate(() => cvCarregar());
    await expect(page.locator('#cv-lista')).toContainText('João');
    await expect(page.locator('#cv-lista')).toContainText('livre');
    await expect(page.locator('#cv-lista .btn-wa')).toHaveCount(1);
  });
});

test.describe('Linha de cima do app (20/12)', () => {
  test('mostra data, próximo culto, aniversários, membros, pendências e quem está usando @celular', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    const topo = page.locator('#topo-info');
    await expect(topo).toBeVisible();
    await expect(topo).toContainText('Membros ativos');
    await expect(topo).toContainText('Pendências');
    await expect(topo.locator('.topo-chip')).toHaveCount(5);
    await expect(page.locator('#topo-quem')).toBeVisible();
    await topo.locator('[data-topo-aba="membros"]').click();
    await expect(page.locator('#aba-membros')).toBeVisible();
  });
});

test.describe('Pendências abrem só o que precisa (20/12)', () => {
  test('cadastros incompletos abre o Mutirão; "Membros ativos" volta para a lista normal @celular', async ({ page, entrarComo }) => {
    await abrirApp(page, entrarComo);
    const item = page.locator('[data-pd-ir="aba:membros:incompletos"]');
    await expect(item).toBeVisible();
    const n = Number(await item.locator('b').innerText());
    await item.click();
    await expect(page.locator('#aba-membros')).toContainText('Mutirão do cadastro');
    await expect(page.locator('#mb-filtro')).toHaveValue('incompletos');
    await expect(page.locator('#aba-membros')).toContainText(`${n} de `);
    await page.locator('[data-topo-aba="membros"]').click();
    await expect(page.locator('#mb-filtro')).toHaveValue('ativo');
  });
});
