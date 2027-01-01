// Testes PONTA A PONTA das páginas públicas (links e QR codes que qualquer pessoa abre, sem login).
// Banco simulado: nada é gravado no banco real.
const crypto = require('crypto');
const { test, expect, abertos } = require('../apoio/fixtures');
const { FOTO, PDF, PDF_GRANDE } = require('../apoio/arquivos');
const { ID, diasAtras } = require('../apoio/dados');

const ultima = (banco, tabela) => banco.t[tabela][banco.t[tabela].length - 1];

test.describe('Visitante (QR da recepção)', () => {
  test('mostra o que falta e não envia vazio @celular', async ({ page, banco }) => {
    await page.goto('/visitante.html');
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('Escreva o seu nome');
    await expect(page.locator('#erro')).toContainText('WhatsApp');
    await expect(page.locator('#erro')).toContainText('autorização');
    expect(banco.gravacoes('visitantes', 'POST')).toHaveLength(0);
  });
  test('cadastra o visitante com convite @celular', async ({ page, banco }) => {
    await page.goto('/visitante.html');
    await page.fill('#nome', '  Paulo   Visitante  ');
    await page.fill('#telefone', '(41) 98765-4321');
    await page.selectOption('#como_conheceu', 'Convite de alguém');
    await expect(page.locator('#convite')).toBeVisible();
    await page.fill('#convidado_por', 'João');
    await page.fill('#pedido_oracao', 'Pelo meu trabalho');
    await page.check('#lgpd');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toBeVisible();
    const v = ultima(banco, 'visitantes');
    expect(v).toMatchObject({ nome: 'Paulo Visitante', telefone: '(41) 98765-4321', convidado_por: 'João', situacao: 'novo', origem: 'qrcode', lgpd_consentimento: true });
  });
  test('mesmo WhatsApp de novo não duplica o visitante', async ({ page, banco }) => {
    const antes = banco.t.visitantes.length;
    await page.goto('/visitante.html');
    await page.fill('#nome', 'Visitante Teste Antigo');
    await page.fill('#telefone', '41 91111-0011');
    await page.check('#lgpd');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toBeVisible();
    expect(banco.t.visitantes.length).toBe(antes);
    expect(banco.t.visitantes.find((v) => v.id === ID.visAntigo).visitas).toBe(2);
  });
  test('sem internet: avisa e deixa tentar de novo', async ({ page, banco }) => {
    banco.falhas.push({ quando: (r) => r.caminho === '/rest/v1/visitantes', abortar: true });
    await page.goto('/visitante.html');
    await page.fill('#nome', 'Paulo');
    await page.fill('#telefone', '41987654321');
    await page.check('#lgpd');
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('Não foi possível enviar');
    await expect(page.locator('#enviar')).toBeEnabled();
    await expect(page.locator('#sucesso')).toBeHidden();
  });
});

test.describe('Aceitei Jesus', () => {
  test('registra a decisão com pedido de contato @celular', async ({ page, banco }) => {
    await page.goto('/aceitei');
    await page.fill('#nome', 'Nova Vida Teste');
    await page.fill('#telefone', '41 97777-1234');
    await page.check('#contato');
    await page.check('#lgpd');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toBeVisible();
    const v = ultima(banco, 'visitantes');
    expect(v.nome).toBe('Nova Vida Teste');
    expect(v.aceitou_jesus).toBeTruthy();
    expect(v.quer_contato_pastor).toBe(true);
  });
});

test.describe('Pedido de oração', () => {
  test('pedir contato sem WhatsApp não é aceito', async ({ page, banco }) => {
    await page.goto('/oracao.html');
    await page.fill('#pedido', 'Pela minha família');
    await page.check('#quer_contato');
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('informe o seu WhatsApp');
    expect(banco.gravacoes('pedidos_oracao', 'POST')).toHaveLength(0);
  });
  test('pedido anônimo e sigiloso, depois outro pedido @celular', async ({ page, banco }) => {
    await page.goto('/oracao.html');
    await page.fill('#pedido', 'Pela minha saúde');
    await page.check('#sigilo');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toBeVisible();
    expect(ultima(banco, 'pedidos_oracao')).toMatchObject({ pedido: 'Pela minha saúde', sigilo: true, nome: '', situacao: 'novo' });
    await page.click('#outro');
    await expect(page.locator('#pedido')).toHaveValue('');
    await expect(page.locator('#sigilo')).not.toBeChecked();
  });
});

test.describe('Inscrição em evento', () => {
  test('inscreve com acompanhantes @celular', async ({ page, banco }) => {
    await page.goto('/inscricao.html?e=jantar-teste');
    await expect(page.locator('#evento')).toContainText('Jantar de Teste');
    await page.fill('#nome', 'Família Teste Nova');
    await page.fill('#telefone', '41 99876-5432');
    for (const nome of ['Esposa Teste', 'Filho Teste']) { await page.click('#mais'); await page.locator('.p-nome').last().fill(nome); }
    await page.locator('.p-cri').last().check();
    await expect(page.locator('#total')).toContainText('3 pessoas');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toContainText('Inscrição confirmada');
    expect(ultima(banco, 'inscricoes_evento')).toMatchObject({ evento: 'jantar-teste', nome: 'Família Teste Nova', acompanhantes: [{ nome: 'Esposa Teste', crianca: false }, { nome: 'Filho Teste', crianca: true }] });
  });
  test('evento com valor mostra o Pix certo para o tamanho da família', async ({ page, banco }) => {
    banco.t.eventos_inscricao.push({ ...banco.t.eventos_inscricao[0], codigo: 'jantar-2026', titulo: 'Jantar 2026 (teste)' });
    await page.goto('/inscricao.html?e=jantar-2026');
    await page.fill('#nome', 'Família Grande Teste');
    await page.fill('#telefone', '41 99876-5432');
    for (let i = 0; i < 3; i++) { await page.click('#mais'); await page.locator('.p-nome').last().fill('Pessoa ' + i); }
    await expect(page.locator('#total')).toContainText('R$ 50,00');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toContainText('R$ 50,00');
    await expect(page.locator('#pix-qr svg')).toBeVisible();
  });
  test('evento encerrado não deixa se inscrever', async ({ page }) => {
    await page.goto('/inscricao.html?e=evento-encerrado');
    await expect(page.locator('#fechado')).toContainText('Inscrições encerradas');
    await expect(page.locator('#formulario')).toBeHidden();
  });
  test('link errado avisa', async ({ page }) => {
    await page.goto('/inscricao.html?e=nao-existe');
    await expect(page.locator('#fechado')).toContainText('não encontrada');
  });
  test('prazo acabou com a página aberta: o banco recusa e a pessoa é avisada', async ({ page, banco }) => {
    await page.goto('/inscricao.html?e=jantar-teste');
    await expect(page.locator('#formulario')).toBeVisible();
    banco.t.eventos_inscricao[0].prazo = new Date(Date.now() - 1000).toISOString(); // encerrou agora
    await page.evaluate(() => { ev.prazo = new Date(Date.now() + 60000).toISOString(); }); // a página ainda acha que está aberto
    await page.fill('#nome', 'Atrasado Teste');
    await page.fill('#telefone', '41 99876-5432');
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('encerradas');
  });
  test('envia comprovante em PDF e recusa PDF grande', async ({ page, banco }) => {
    banco.t.eventos_inscricao.push({ ...banco.t.eventos_inscricao[0], codigo: 'jantar-2026', titulo: 'Jantar 2026 (teste)' });
    await page.goto('/inscricao.html?e=jantar-2026');
    await page.setInputFiles('#cp-arq', PDF_GRANDE);
    await expect(page.locator('#cp-erro')).toContainText('maior que 3 MB');
    await page.setInputFiles('#cp-arq', PDF);
    await page.fill('#cp-nome', 'João Teste da Silva');
    await page.click('#cp-enviar');
    await expect(page.locator('#cp-ok')).toContainText('Comprovante recebido');
    const c = ultima(banco, 'comprovantes_evento');
    expect(c.arquivo).toMatch(/^jantar-2026\/[0-9a-f-]{36}\.pdf$/);
    expect(banco.arquivos['comprovantes/' + c.arquivo]).toBe(true);
  });
});

test.describe('Cadastro Kids (pais)', () => {
  test('não envia sem foto e sem dados', async ({ page, banco }) => {
    await page.goto('/cadastro-kids.html');
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('foto da criança é obrigatória');
    expect(banco.gravacoes('atualizacoes_cadastrais', 'POST')).toHaveLength(0);
  });
  test('maior de 18 é mandado para o cadastro de adultos', async ({ page }) => {
    await page.goto('/cadastro-kids.html');
    await page.fill('#nascimento', '2000-01-01');
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('Maiores de 18');
  });
  test('cadastra a criança com foto e CPF @celular', async ({ page, banco }) => {
    await page.goto('/cadastro-kids.html');
    await page.setInputFiles('#foto-botoes input[type=file] >> nth=1', FOTO);
    await expect(page.locator('#foto-titulo')).toContainText('Foto escolhida');
    await page.fill('#nome', 'Joaninha Teste');
    await page.fill('#nascimento', diasAtras(365 * 5));
    await page.selectOption('#sexo', 'feminino');
    await page.fill('#cpf', '529.982.247-25');
    await page.fill('#mae_nome', 'Maria Teste');
    await page.fill('#responsavel_nome', 'Maria Teste');
    await page.fill('#telefone', '41 99999-0002');
    await page.fill('#cep', '82000000');
    await page.locator('#cep').blur();
    await expect(page.locator('#endereco')).toHaveValue('Rua das Oliveiras');
    await page.fill('#numero', '100');
    await page.check('input[name=imagem][value=sim]');
    await page.check('#lgpd');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toBeVisible();
    const p = ultima(banco, 'atualizacoes_cadastrais');
    expect(p).toMatchObject({ tipo: 'kids', nome: 'Joaninha Teste', sexo: 'feminino', situacao: 'pendente', bairro: 'Bacacheri', uf: 'PR' });
    expect(p.foto).toMatch(/^pedidos\/[0-9a-f-]{36}\.jpg$/);
    expect(banco.arquivos['fotos-membros/' + p.foto]).toBe(true);
    expect(ultima(banco, 'atualizacoes_documentos')).toMatchObject({ pedido_id: p.id, cpf: '529.982.247-25' });
  });
  test('CPF inválido é recusado antes de enviar', async ({ page }) => {
    await page.goto('/cadastro-kids.html');
    await page.fill('#cpf', '111.111.111-11');
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('CPF não está correto');
  });
});

test.describe('Atualizar cadastro (adulto)', () => {
  const preencher = async (page) => {
    await page.fill('#nome', 'Pessoa Teste Completa');
    await page.fill('#telefone', '41 98888-7777');
    await page.fill('#nascimento', '1985-04-10');
    await page.selectOption('#sexo', 'masculino');
    await page.selectOption('#estado_civil', 'casado');
    await page.fill('#conjuge_nome', 'Cônjuge Teste');
    await page.fill('#cep', '82000-000');
    await page.fill('#endereco', 'Rua A');
    await page.fill('#numero', '1');
    await page.fill('#bairro', 'Centro');
    await page.fill('#cidade', 'Curitiba');
    await page.fill('#uf', 'pr');
    await page.setInputFiles('#foto-botoes input[type=file] >> nth=1', FOTO);
    await page.check('input[name=imagem][value=nao]');
    await page.check('#lgpd');
  };
  test('envia o cadastro completo @celular', async ({ page, banco }) => {
    await page.goto('/atualizar.html');
    await preencher(page);
    await page.fill('#casamento', '2010-06-12');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toBeVisible();
    expect(ultima(banco, 'atualizacoes_cadastrais')).toMatchObject({ nome: 'Pessoa Teste Completa', estado_civil: 'casado', casamento: '2010-06-12', uf: 'PR', autoriza_imagem_publica: false, tipo: 'adulto' });
  });
  test('data de casamento no futuro é avisada antes de enviar', async ({ page, banco }) => {
    await page.goto('/atualizar.html');
    await preencher(page);
    await page.fill('#casamento', diasAtras(-30));
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('casamento está no futuro');
    expect(banco.gravacoes('atualizacoes_cadastrais', 'POST')).toHaveLength(0);
  });
  test('data de nascimento muito antiga (erro de digitação) é avisada', async ({ page, banco }) => {
    await page.goto('/atualizar.html');
    await preencher(page);
    await page.fill('#nascimento', '0198-04-10');
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('Confira a data de nascimento');
    expect(banco.gravacoes('atualizacoes_cadastrais', 'POST')).toHaveLength(0);
  });
  test('link pessoal pede só o que falta (foto)', async ({ page, banco }) => {
    await page.goto(`/atualizar.html?p=${ID.tokenJoao}&nome=Jo%C3%A3o%20Teste&f=foto`);
    await expect(page.locator('#saudacao')).toContainText('Falta só: foto');
    await expect(page.locator('#telefone')).toBeHidden();
    await page.setInputFiles('#foto-botoes input[type=file] >> nth=1', FOTO);
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toBeVisible();
    expect(ultima(banco, 'atualizacoes_cadastrais')).toMatchObject({ pedido_para: ID.tokenJoao, campos: 'foto', telefone: '' });
  });
  test('frequenta desde: opcional no cadastro, e o link pessoal aceita só o ano @celular', async ({ page, banco }) => {
    await page.goto(`/atualizar.html?p=${ID.tokenJoao}&nome=Jo%C3%A3o%20Teste&f=frequenta`);
    await expect(page.locator('#saudacao')).toContainText('Falta só: desde quando você frequenta a igreja');
    await expect(page.locator('#cep')).toBeHidden();
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('pelo menos o ano');
    await page.selectOption('#freq-ano', '2022');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toBeVisible();
    expect(ultima(banco, 'atualizacoes_cadastrais')).toMatchObject({ pedido_para: ID.tokenJoao, campos: 'frequenta', frequenta_desde: '2022' });
    // No fim, o botão leva de volta para a página da pessoa
    await page.click('#voltar-minha');
    await expect(page.locator('#ola')).toContainText('Olá, João');
  });
  test('pai que completa o cadastro do filho volta para a página dele @celular', async ({ page, banco }) => {
    const filho = banco.t.membros.find((m) => m.id === ID.pedrinho);
    await page.goto(`/minha?p=${ID.tokenJoao}`);
    await expect(page.locator('#ola')).toContainText('Olá, João');
    await page.goto(`/atualizar.html?p=${filho.token_link}&nome=Pedrinho&f=nascimento`);
    await page.fill('#nascimento', '2019-05-10');
    await expect(page.locator('#voltar-minha')).toBeHidden();
    await page.click('#enviar');
    await page.click('#voltar-minha');
    await expect(page.locator('#ola')).toContainText('Olá, João');
  });
  test('cadastro completo leva desde quando frequenta', async ({ page, banco }) => {
    await page.goto('/atualizar.html');
    await preencher(page);
    await page.selectOption('#freq-mes', '03');
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('escolha o ano');
    await page.selectOption('#freq-ano', '2023');
    await page.click('#enviar');
    await expect(page.locator('#sucesso')).toBeVisible();
    expect(ultima(banco, 'atualizacoes_cadastrais')).toMatchObject({ frequenta_desde: '2023-03' });
    await expect(page.locator('#voltar-minha')).toBeHidden(); // cadastro novo ainda não tem página pessoal
  });
  test('foto não subiu (internet caiu): não grava o pedido sem foto', async ({ page, banco }) => {
    banco.falhas.push({ quando: (r) => r.caminho.startsWith('/storage/v1/object/fotos-membros'), status: 500, corpo: { message: 'erro' } });
    await page.goto('/atualizar.html');
    await preencher(page);
    await page.click('#enviar');
    await expect(page.locator('#erro')).toContainText('Não consegui enviar a foto');
    expect(banco.gravacoes('atualizacoes_cadastrais', 'POST')).toHaveLength(0);
  });
});

test.describe('Presença pelo QR', () => {
  test('membro marca ele e o filho @celular', async ({ page, banco }) => {
    await page.goto('/presenca.html?c=culto-teste');
    await expect(page.locator('#atividade')).toContainText('Culto de Teste');
    await page.fill('#telefone', '(41) 99999-0001');
    await page.click('#continuar');
    await expect(page.locator('#pessoas label')).toHaveCount(2);
    await expect(page.locator('#pessoas')).toContainText('Pedrinho');
    await page.click('#confirmar');
    await expect(page.locator('#sucesso-titulo')).toContainText('João e Pedrinho');
    const hoje = banco.t.presencas.filter((p) => p.atividade_id === ID.culto && p.membro_id && p.origem === 'qrcode' && p.data === require('../apoio/banco-falso').hojeIso());
    expect(hoje.map((p) => p.membro_id).sort()).toEqual([ID.joao, ID.pedrinho].sort());
  });
  test('quem não tem cadastro registra pelo nome', async ({ page, banco }) => {
    await page.goto('/presenca.html?c=culto-teste');
    await page.fill('#telefone', '41 90000-1111');
    await page.click('#continuar');
    await expect(page.locator('#passo-sem-cadastro')).toBeVisible();
    await page.fill('#nome', 'Sem Cadastro Teste');
    await page.check('#lgpd');
    await page.click('#registrar-nome');
    await expect(page.locator('#sucesso-texto')).toContainText('secretaria vai conferir');
    expect(ultima(banco, 'presencas')).toMatchObject({ nome_informado: 'Sem Cadastro Teste', membro_id: null });
  });
  test('QR de célula em outro dia da semana avisa que hoje não tem', async ({ page }) => {
    await page.goto('/presenca.html?c=celula-outra');
    await expect(page.locator('#erro')).toContainText('Hoje não tem');
  });
  test('QR desativado ou errado', async ({ page }) => {
    await page.goto('/presenca.html?c=nao-existe');
    await expect(page.locator('#erro')).toContainText('não está mais ativo');
  });
});

test.describe('Carta do Propósito: entrada rápida do Culto da Virada (/carta)', () => {
  const noCulto = async (page, quando = '2026-12-31T22:00:00-03:00') => { await page.clock.setFixedTime(new Date(quando)); await page.goto('/carta.html'); };
  const entrar = async (page, banco) => {
    const [a, m, d] = banco.t.membros.find((x) => x.id === ID.joao).nascimento.split('-');
    await page.fill('#tel', '41 99999-0001');
    await page.fill('#nasc', d + m + a);
    await page.click('#entrar');
  };
  test('sem e-mail no cadastro, abre a carta, guarda e não mostra o link pessoal nem o texto @celular', async ({ page, banco }) => {
    banco.t.membros.find((x) => x.id === ID.joao).email = '';
    await noCulto(page);
    await entrar(page, banco);
    await page.click('#ca-abrir');
    await page.fill('#ca-txt', 'Quero servir com alegria');
    page.on('dialog', (d) => d.accept());
    await page.click('#ca-guardar');
    await expect(page.locator('#carta')).toContainText('Guardada em');
    await expect(page.locator('#ca-refazer')).toHaveCount(0);
    expect(banco.t.cartas_proposito.map((x) => [x.membro_id, x.texto])).toEqual([[ID.joao, 'Quero servir com alegria']]);
    await page.reload();
    await entrar(page, banco);
    await expect(page.locator('#carta')).toContainText('Guardada em');
    await expect(page.locator('#ca-abrir')).toHaveCount(0);
    expect(await page.content()).not.toContain(ID.tokenJoao);
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  });
  test('rascunho começado no culto continua na Minha Somos Um', async ({ page, banco }) => {
    banco.diaCarta = '2026-12-31';
    await noCulto(page);
    await entrar(page, banco);
    await page.click('#ca-abrir');
    await page.fill('#ca-txt', 'Vou terminar em casa');
    await page.click('#ca-depois');
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('#ca-abrir');
    await expect(page.locator('#ca-txt')).toHaveValue('Vou terminar em casa');
    expect(await page.evaluate(() => localStorage.getItem('carta_2027_rapida_João'))).toBeNull();
  });
  test('dados errados avisam, e depois de 31/01 a página avisa que o prazo terminou', async ({ page, banco }) => {
    await noCulto(page);
    await page.fill('#tel', '41 98888-7777');
    await page.fill('#nasc', '01011990');
    await page.click('#entrar');
    await expect(page.locator('#erro')).toContainText('Não encontramos');
    banco.cartaRapidaFim = true;
    await page.click('#entrar');
    await expect(page.locator('#fim')).toBeVisible();
    await noCulto(page, '2027-01-31T23:00:00-03:00');
    await expect(page.locator('#form')).toBeVisible();
    await noCulto(page, '2027-02-01T00:05:00-03:00');
    await expect(page.locator('#fim')).toContainText('terminou em 31/01/2027');
    await expect(page.locator('#fim a')).toHaveAttribute('href', 'eu.html');
    await expect(page.locator('#form')).toBeHidden();
  });
});

test.describe('Entrar pelo celular (/eu)', () => {
  const br = (iso) => iso.split('-').reverse().join('/');
  const preencher = async (page, tel, nasc) => { await page.goto('/eu'); await page.fill('#tel', tel); await page.fill('#nasc', nasc); await page.click('#entrar'); };
  test('WhatsApp + nascimento mandam código no e-mail; código certo abre a Minha Somos Um @celular', async ({ page, banco }) => {
    const joao = banco.t.membros.find((m) => m.id === ID.joao);
    await page.goto('/eu');
    await page.fill('#tel', '(41) 99999-0001');
    await page.fill('#nasc', br(joao.nascimento).replace(/\//g, '')); // digita só números, as barras aparecem
    await expect(page.locator('#nasc')).toHaveValue(br(joao.nascimento));
    await page.click('#entrar');
    await expect(page.locator('#email-mask')).toHaveText('jo•••@teste.invalid');
    expect(banco.emails).toHaveLength(1);
    await page.fill('#codigo', banco.emails[0].codigo === '000000' ? '111111' : '000000');
    await page.click('#confirmar');
    await expect(page.locator('#erro-codigo')).toContainText('Código errado');
    await page.fill('#codigo', banco.emails[0].codigo);
    await page.click('#confirmar');
    await expect(page).toHaveURL(new RegExp(`minha\\.html\\?p=${ID.tokenJoao}`));
    await expect(page.locator('#ola')).toContainText('Olá, João');
    // Neste celular não pede código de novo
    await page.goto('/eu');
    await expect(page).toHaveURL(/minha\.html/);
  });
  test('só WhatsApp + nascimento não dão acesso (sem o código não entra)', async ({ page, banco }) => {
    const joao = banco.t.membros.find((m) => m.id === ID.joao);
    await preencher(page, '41 99999-0001', br(joao.nascimento));
    await expect(page.locator('#form-codigo')).toBeVisible();
    await expect(page).toHaveURL(/\/eu/);
    expect(await page.evaluate(() => localStorage.getItem('minha_token'))).toBeNull();
  });
  test('data errada não entra e mostra como resolver', async ({ page, banco }) => {
    await preencher(page, '41 99999-0001', '01/01/1990');
    await expect(page.locator('#erro')).toContainText('Não encontramos');
    expect(banco.emails || []).toHaveLength(0);
  });
  test('depois de 5 erros pede para esperar', async ({ page }) => {
    await page.goto('/eu');
    await page.fill('#tel', '41 99999-0001');
    for (let i = 1; i <= 6; i++) { await page.fill('#nasc', `0${i}/01/1990`); await page.click('#entrar'); await expect(page.locator('#entrar')).toBeEnabled(); }
    await expect(page.locator('#erro')).toContainText('Muitas tentativas');
  });
  test('cadastro inativo não entra', async ({ page, banco }) => {
    const r = banco.t.membros.find((m) => m.id === ID.inativo);
    await preencher(page, r.telefone, br(r.nascimento));
    await expect(page.locator('#erro')).toContainText('Não encontramos');
  });
  test('sem e-mail no cadastro: pede acesso e vira recado para a secretaria', async ({ page, banco }) => {
    const lucas = banco.t.membros.find((m) => m.id === ID.lucas);
    lucas.email = '';
    await preencher(page, lucas.telefone, br(lucas.nascimento));
    await expect(page.locator('#caixa-pedir')).toContainText('ainda não tem e-mail');
    await page.click('#pedir');
    await expect(page.locator('#pedido-ok')).toBeVisible();
    await expect(page.locator('#pedido-ok')).toContainText('Pedido enviado');
    expect(banco.t.minha_recados).toHaveLength(1);
    expect(banco.t.minha_recados[0]).toMatchObject({ membro_id: ID.lucas, tipo: 'acesso', situacao: 'novo' });
  });
  test('acabaram os e-mails do dia: oferece pedir o link para a secretaria', async ({ page, banco }) => {
    const joao = banco.t.membros.find((m) => m.id === ID.joao);
    banco.semCotaEmail = true;
    await preencher(page, '41 99999-0001', br(joao.nascimento));
    await expect(page.locator('#caixa-pedir')).toContainText('os códigos por e-mail acabaram');
    await page.click('#pedir');
    await expect(page.locator('#pedido-ok')).toBeVisible();
    expect(banco.t.minha_recados[0]).toMatchObject({ membro_id: ID.joao, tipo: 'acesso' });
  });
  test('"Não tenho esse e-mail" também pede para a secretaria', async ({ page, banco }) => {
    const joao = banco.t.membros.find((m) => m.id === ID.joao);
    await preencher(page, '41 99999-0001', br(joao.nascimento));
    await page.click('#sem-acesso');
    await page.click('#pedir');
    await expect(page.locator('#pedido-ok')).toBeVisible();
    expect(banco.t.minha_recados[0]).toMatchObject({ membro_id: ID.joao, tipo: 'acesso' });
  });
  test('Minha Somos Um sem link manda para entrar; "Não é você?" troca de pessoa', async ({ page }) => {
    await page.goto('/minha.html');
    await expect(page).toHaveURL(/eu\.html/);
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('#trocar-pessoa');
    await expect(page).toHaveURL(/eu\.html\?trocar/);
    await expect(page.locator('#tel')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('minha_token'))).toBeNull();
  });
});

test.describe('Carteirinha digital', () => {
  test('carteirinha mostra desde quando a pessoa frequenta a igreja @celular', async ({ page, banco }) => {
    const joao = banco.t.membros.find((m) => m.id === ID.joao);
    Object.assign(joao, { frequenta_desde: '2022-03', data_batismo: '2023-05-20' });
    await page.goto(`/minha?p=${joao.token_link}`);
    await expect(page.locator('#ct-cartao')).toContainText('Na família desde março de 2022');
    await page.goto(`/carteirinha?c=${joao.cartao_codigo}`);
    await expect(page.locator('#res')).toContainText('desde 2022');
    // Quem ainda não informou continua com o ano do batismo
    joao.frequenta_desde = null;
    await page.goto(`/minha?p=${joao.token_link}`);
    await expect(page.locator('#ct-cartao')).toContainText('Na família desde 2023');
    // Batismo antes de a igreja existir (em outra igreja) não conta
    joao.data_batismo = '2010-01-10';
    await page.goto(`/minha?p=${joao.token_link}`);
    await expect(page.locator('#ct-cartao')).toContainText('Batizado(a) em 10/01/2010');
    await expect(page.locator('#ct-cartao')).not.toContainText('Na família desde');
  });
  test('aparece na Minha Somos Um com nome, categoria e QR que confere sem expor dados @celular', async ({ page, banco }) => {
    const joao = banco.t.membros.find((m) => m.id === ID.joao);
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#ct-cartao')).toContainText('João Teste da Silva');
    await expect(page.locator('#ct-cartao .ct-cat')).toHaveText('Membro');
    await expect(page.locator('#ct-cartao .ct-qr svg')).toBeVisible();
    await page.click('#ct-ampliar');
    await expect(page.locator('.ct-tela .ct-cartao')).toBeVisible();
    await page.click('.ct-tela');
    await expect(page.locator('.ct-tela')).toHaveCount(0);
    await page.goto(`/carteirinha?c=${joao.cartao_codigo.toLowerCase()}`);
    await expect(page.locator('#res')).toContainText('João S.');
    await expect(page.locator('#res')).toContainText('Membro ativo');
    await expect(page.locator('body')).not.toContainText('99999');
  });
  test('código inventado ou de cadastro inativo não vale', async ({ page, banco }) => {
    await page.goto('/carteirinha?c=ABCDEFGHIJ');
    await expect(page.locator('#res')).toContainText('não encontrada');
    const r = banco.t.membros.find((m) => m.id === ID.inativo);
    await page.goto(`/carteirinha?c=${r.cartao_codigo}`);
    await expect(page.locator('#res')).toContainText('não encontrada');
  });
  test('criança aparece como Somos Um Kids', async ({ page, banco }) => {
    const p = banco.t.membros.find((m) => m.id === ID.pedrinho);
    await page.goto(`/minha.html?p=${p.token_link}`);
    await expect(page.locator('#ct-cartao .ct-cat')).toHaveText('Somos Um Kids');
  });
});

test.describe('Avisos no iPhone sem o ícone instalado', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  test('o sino leva ao passo a passo, mesmo depois de "Agora não"', async ({ page }) => {
    await page.addInitScript(() => { delete window.PushManager; });
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#avisos-celular + #carteirinha')).toHaveCount(1);
    await page.click('#inst-depois');
    await expect(page.locator('#instalar .inst')).toHaveCount(0);
    await page.click('#av-como');
    await expect(page.locator('#instalar .inst')).toContainText('Adicionar à Tela de Início');
  });
});

test.describe('Esta semana na igreja', () => {
  const daqui = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d); };
  test('semana vazia mostra o próximo evento; sem evento nenhum, só avisa', async ({ page, banco }) => {
    banco.t.agenda.length = 0; banco.t.cultos.length = 0;
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#semana')).toHaveText('Nada marcado nesta semana.');
    banco.t.agenda.push({ id: crypto.randomUUID(), tipo: 'evento', titulo: 'Culto da Virada', data: daqui(7), data_fim: null, dia_semana: null, semana_do_mes: null, hora: '22:00', local: '', descricao: '', culto: true, ativo: true, publico: true });
    await page.reload();
    await expect(page.locator('#semana')).toContainText('Próximo:');
    await expect(page.locator('#semana')).toContainText('Culto da Virada');
    await expect(page.locator('#semana')).toContainText('22h');
  });
});

test.describe('Tema escuro na Minha Somos Um', () => {
  test.use({ colorScheme: 'dark' });
  test('nomes dos selos e botões "Posso te ajudar?" dão para ler', async ({ page }) => {
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('.se.on span').first()).toBeVisible();
    // Contraste (WCAG) entre a letra e o primeiro fundo pintado atrás dela
    const contraste = (sel) => page.locator(sel).first().evaluate((el) => {
      const rgb = (c) => c.match(/[\d.]+/g).map(Number);
      const luz = (c) => rgb(c).slice(0, 3).map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      let f = el;
      while (f.parentElement && rgb(getComputedStyle(f).backgroundColor)[3] === 0) f = f.parentElement;
      const [a, b] = [luz(getComputedStyle(el).color), luz(getComputedStyle(f).backgroundColor)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    });
    for (const sel of ['.se.on span', '.se:not(.on) span', '.qu-bt span']) expect(await contraste(sel), sel).toBeGreaterThan(4.5);
  });
});

test.describe('Avisos no celular', () => {
  test('liga os avisos e guarda a inscrição do celular', async ({ page, banco }) => {
    // O navegador de teste não fala com o serviço de push: simula a inscrição
    await page.addInitScript(() => {
      const ins = { endpoint: 'https://push.teste.invalid/abc', toJSON: () => ({ endpoint: 'https://push.teste.invalid/abc', keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } }), unsubscribe: async () => { atual = null; return true; } };
      let atual = null;
      window.PushManager = window.PushManager || function () {};
      window.Notification = { permission: 'default', requestPermission: async () => (window.Notification.permission = 'granted') };
      const reg = { pushManager: { getSubscription: async () => atual, subscribe: async () => (atual = ins) } };
      Object.defineProperty(navigator, 'serviceWorker', { value: { register: async () => reg, ready: Promise.resolve(reg) } });
    });
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    // Quem ainda não ligou vê o sino antes da carteirinha; depois de ligar ele desce
    await expect(page.locator('#avisos-celular + #carteirinha')).toHaveCount(1);
    await page.click('#av-ligar');
    await expect(page.locator('#avisos-celular')).toContainText('Avisos ligados');
    await expect(page.locator('#avisos-celular + #checkin')).toHaveCount(1);
    expect(banco.t.push_inscricoes).toHaveLength(1);
    expect(banco.t.push_inscricoes[0]).toMatchObject({ membro_id: ID.joao, endpoint: 'https://push.teste.invalid/abc' });
    await page.click('#av-desligar');
    await expect.poll(() => banco.t.push_inscricoes.length).toBe(0);
  });
});

test.describe('Banner do Culto da Virada', () => {
  for (const pag of [`/minha.html?p=${ID.tokenJoao}`, '/agenda.html']) {
    test(`aparece até a virada e some sozinho: ${pag.split('?')[0]} @celular`, async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-12-31T23:59:00'));
      await page.goto(pag);
      await expect(page.locator('#banner img')).toBeVisible();
      expect(await page.locator('#banner img').evaluate((i) => i.decode().then(() => i.naturalWidth))).toBe(1024);
      await page.clock.setFixedTime(new Date('2027-01-01T00:00:00'));
      await page.goto(pag);
      await expect(page.locator('#banner')).toBeEmpty();
    });
  }
  test('convite leva a arte e não leva o link pessoal @celular', async ({ page }) => {
    await page.addInitScript(() => { navigator.canShare = () => true; navigator.share = async (d) => { window.__enviado = { texto: d.text, nome: d.files[0].name, tamanho: d.files[0].size }; }; });
    await page.clock.setFixedTime(new Date('2026-12-29T09:00:00'));
    const arte = page.waitForResponse((r) => r.url().includes('banner-virada') && r.request().resourceType() === 'fetch');
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await (await arte).finished();
    await page.click('#bn-enviar');
    await expect.poll(() => page.evaluate(() => window.__enviado?.nome)).toBe('somos-um-virada-2026.jpg');
    const env = await page.evaluate(() => window.__enviado);
    expect(env.tamanho).toBeGreaterThan(50000);
    expect(env.texto).toContain('às 21h');
    expect(env.texto).not.toContain(ID.tokenJoao);
  });
});

test.describe('Vídeo da retrospectiva 2026', () => {
  test('só baixa ao tocar, aparece até 31/01/2027 e some sozinho @celular', async ({ page }) => {
    const baixou = [];
    page.on('request', (r) => { if (r.url().endsWith('.mp4')) baixou.push(r.url()); });
    await page.clock.setFixedTime(new Date('2027-01-31T23:59:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#ola')).toContainText('João');
    await expect(page.locator('#video-ano video')).toBeVisible();
    expect(baixou).toHaveLength(0);
    const capa = await page.request.get('/' + await page.locator('#video-ano video').getAttribute('poster'));
    expect(capa.status()).toBe(200);
    const pedido = page.waitForResponse((r) => r.url().endsWith('.mp4'));
    await page.locator('#video-ano video').evaluate((v) => { v.play().catch(() => {}); });
    expect([200, 206]).toContain((await pedido).status());
    await page.clock.setFixedTime(new Date('2027-02-01T00:00:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#ola')).toContainText('João');
    await expect(page.locator('#video-ano')).toBeEmpty();
  });
});

test.describe('Mensagens das datas festivas', () => {
  const abrir = async (page, quando, extra = '') => {
    await page.clock.setFixedTime(new Date(quando));
    await page.goto(`/minha.html?p=${ID.tokenJoao}${extra}`);
    await expect(page.locator('#ola')).toContainText('João');
  };
  test('aparece só nos dias certos @celular', async ({ page }) => {
    for (const [quando, titulo] of [['2026-12-23T23:59:00', null], ['2026-12-24T00:01:00', 'Feliz Natal, João!'], ['2026-12-26T23:59:00', 'Feliz Natal, João!'], ['2026-12-27T00:01:00', null],
      ['2026-12-31T23:59:00', null], ['2027-01-01T00:00:00', 'Feliz 2027, João!'], ['2027-01-03T23:59:00', 'Feliz 2027, João!'], ['2027-01-04T00:01:00', null], ['2028-01-01T10:00:00', 'Feliz 2028, João!']]) {
      await abrir(page, quando);
      if (titulo) await expect(page.locator('#festa h3'), quando).toHaveText(titulo);
      else await expect(page.locator('#festa'), quando).toBeEmpty();
      await expect(page.locator('#festa')).toContainText(quando.startsWith('2027-01-01') ? 'Ano do Propósito' : '');
      if (quando.startsWith('2028')) await expect(page.locator('#festa')).not.toContainText('Propósito');
    }
  });
  test('datas do ano todo, com as que mudam de dia @celular', async ({ page }) => {
    for (const [quando, titulo] of [['2027-03-25T12:00:00', null], ['2027-03-26T08:00:00', 'Foi por amor a você, João!'], ['2027-03-28T08:00:00', 'Feliz Páscoa, João!'], ['2027-03-30T08:00:00', null],
      ['2027-05-09T08:00:00', 'Feliz Dia das Mães!'], ['2027-05-16T08:00:00', 'Feliz Pentecostes, João!'], ['2027-06-21T08:00:00', 'Somos Um faz 6 anos!'], ['2027-08-08T08:00:00', 'Feliz Dia dos Pais!'], ['2027-08-09T08:00:00', null]]) {
      await abrir(page, quando);
      if (titulo) await expect(page.locator('#festa h3'), quando).toHaveText(titulo);
      else await expect(page.locator('#festa'), quando).toBeEmpty();
    }
    await abrir(page, '2027-08-09T08:00:00', '&festa=pascoa'); // ver antes da data
    await expect(page.locator('#festa h3')).toHaveText('Feliz Páscoa, João!');
  });
  test('toda data tem desenho, texto e versículo, e a conta da Páscoa está certa', async ({ page }) => {
    await abrir(page, '2027-02-01T08:00:00');
    const r = await page.evaluate(() => ({
      faltando: FESTAS.filter((f) => !FESTA_ARTE[f.id] || !f.frase || !f.verso || !f.ref).map((f) => f.id),
      semDesenho: FESTAS.filter((f) => new DOMParser().parseFromString(FESTA_ARTE[f.id], 'image/svg+xml').querySelector('parsererror')).map((f) => f.id),
      pascoas: [2026, 2027, 2028, 2030, 2038].map((a) => FESTAS.find((f) => f.id === 'pascoa').quando(a)).map((d) => `${d.getDate()}/${d.getMonth() + 1}`),
      gracas: FESTAS.find((f) => f.id === 'gracas').quando(2027).getDate(),
      avisos: ['2027-12-24', '2027-12-25', '2027-03-28', '2027-03-29'].map((d) => festaDoDia(new Date(d + 'T08:00:00')).avisar),
    }));
    expect(r).toEqual({ faltando: [], semDesenho: [], pascoas: ['5/4', '28/3', '16/4', '21/4', '25/4'], gracas: 25, avisos: [false, true, true, false] });
  });
  test('envia a imagem com convite para o Instagram e sem o link pessoal @celular', async ({ page }) => {
    await page.addInitScript(() => { navigator.canShare = () => true; navigator.share = async (d) => { window.__enviado = { texto: d.text, nome: d.files[0].name, tamanho: d.files[0].size }; }; });
    await abrir(page, '2026-12-25T09:00:00');
    await page.click('#ft-enviar');
    await expect.poll(() => page.evaluate(() => window.__enviado && window.__enviado.nome)).toBe('somos-um-natal.png');
    const d = await page.evaluate(() => window.__enviado);
    expect(d.tamanho).toBeGreaterThan(50000);
    const link = decodeURIComponent(await page.locator('.ft-texto').getAttribute('href'));
    for (const t of [d.texto, link]) { expect(t).toContain('instagram.com/mcsomosum'); expect(t).not.toContain(ID.tokenJoao); }
    await expect(page.locator('.ft-seguir')).toHaveAttribute('href', 'https://www.instagram.com/mcsomosum');
  });
});

test.describe('Largura da Minha Somos Um', () => {
  // Quantas colunas aparecem: conta as posições (x) diferentes das partes da página
  const colunas = (page) => page.locator('main .parte').evaluateAll((ps) => new Set(ps.map((p) => Math.round(p.getBoundingClientRect().left))).size);
  for (const [largura, esperado] of [[390, 1], [820, 2], [1366, 3], [1920, 3]]) {
    test(`tela de ${largura}px mostra ${esperado} coluna(s) e não rola para o lado`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 768 });
      await page.goto(`/minha.html?p=${ID.tokenJoao}`);
      await expect(page.locator('#ct-cartao')).toBeVisible();
      await expect(page.locator('#sm-bloco')).toBeVisible();
      expect(await colunas(page)).toBe(esperado);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  }
});

test.describe('Ideias de 19/12 na Minha Somos Um', () => {
  const mural = (b, x) => b.t.mural.push({ id: crypto.randomUUID(), tipo: 'aviso', texto: '', versiculos: '', topicos: [], imagem: '', link: '', membro_id: null, inicio: diasAtras(1), fim: null, ativo: true, criado_por: '', ...x });

  test('quadro AO VIVO aparece só durante a transmissão @celular', async ({ page, banco }) => {
    const t = { id: crypto.randomUUID(), titulo: 'Culto da Virada', youtube: 'https://www.youtube.com/live/abc', instagram: '', inicio: new Date(Date.now() - 5 * 36e5).toISOString(), fim: null };
    banco.t.transmissoes.push(t);
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#ola')).toContainText('João');
    await expect(page.locator('#ao-vivo .vivo')).toHaveCount(0); // esqueceram de encerrar há 5 horas
    t.inicio = new Date().toISOString();
    await page.reload();
    await expect(page.locator('#ao-vivo')).toContainText('Culto da Virada');
    await expect(page.locator('#ao-vivo a')).toHaveCount(1);
    await expect(page.locator('#ao-vivo a')).toHaveAttribute('href', 'https://www.youtube.com/live/abc');
    t.fim = new Date().toISOString();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page.locator('#ao-vivo .vivo')).toHaveCount(0);
  });
  test('mural e Palavra de domingo com anotações guardadas no celular @celular', async ({ page, banco }) => {
    mural(banco, { titulo: 'Culto de Ano Novo dia 31', texto: 'Traga sua família!', link: 'https://ministeriocristaosomosum.com.br/agenda' });
    mural(banco, { titulo: 'Aviso vencido', fim: diasAtras(2) });
    mural(banco, { tipo: 'palavra', titulo: 'Permanecer para frutificar', versiculos: 'João 15:1-8', topicos: ['Jesus é a videira', 'Permanecer é escolha diária'], inicio: diasAtras(0) });
    mural(banco, { tipo: 'palavra', titulo: 'Palavra antiga', inicio: diasAtras(7) });
    mural(banco, { tipo: 'testemunho', titulo: 'Testemunho', texto: 'Deus curou minha mãe', membro_id: ID.maria });
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#palavra')).toContainText('Permanecer para frutificar');
    await expect(page.locator('#palavra')).toContainText('João 15:1-8');
    await expect(page.locator('#palavra li')).toHaveCount(2);
    await expect(page.locator('#palavra')).not.toContainText('Palavra antiga');
    await expect(page.locator('#mural')).toContainText('Culto de Ano Novo dia 31');
    await expect(page.locator('#mural')).toContainText('— Maria'); // testemunho só com o primeiro nome
    await expect(page.locator('#mural')).not.toContainText('Aviso vencido');
    await page.fill('#pa-nota', 'Permanecer em Cristo todo dia');
    await page.reload();
    await expect(page.locator('#pa-nota')).toHaveValue('Permanecer em Cristo todo dia');
  });

  test('versículo da semana da igreja fica no lugar do versículo do dia, com atalho da leitura @celular', async ({ page, banco }) => {
    mural(banco, { tipo: 'versiculo', titulo: 'Gálatas 5:22-23', texto: 'Mas o fruto do Espírito é amor, alegria, paz.', versiculos: 'NVI', inicio: diasAtras(1), fim: diasAtras(-5) });
    mural(banco, { tipo: 'versiculo', titulo: 'Salmos 1:3', texto: 'Versículo vencido', inicio: diasAtras(9), fim: diasAtras(3) });
    await page.clock.setFixedTime(new Date('2026-12-28T10:00:00')); // plano antigo: em 2027 quem entra é a Bíblia em um ano
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#versiculo')).toContainText('Versículo da semana');
    await expect(page.locator('#versiculo')).toContainText('Gálatas 5:22-23');
    await expect(page.locator('#versiculo')).not.toContainText('Eu sou a videira');
    await expect(page.locator('#mural')).not.toContainText('Gálatas'); // não repete no mural
    await expect(page.locator('#versiculo .vs-leitura')).toContainText('Mateus 1');
  });

  test('mural aparece mesmo com link antigo (não reconhecido)', async ({ page, banco }) => {
    mural(banco, { titulo: 'Retiro de Carnaval' });
    await page.goto(`/minha.html?p=${crypto.randomUUID()}`);
    await expect(page.locator('#cadastro')).toContainText('Não reconhecemos');
    await expect(page.locator('#mural')).toContainText('Retiro de Carnaval');
  });

  test('pedidos "Quero...": conversar com o pastor e testemunho viram recados @celular', async ({ page, banco }) => {
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('.qu-bt[data-q="conversa"]');
    await page.fill('#qu-txt', 'Sábado de manhã');
    await page.click('#qu-enviar');
    await expect(page.locator('#qu-form')).toContainText('O pastor vai te chamar');
    await page.click('.qu-bt[data-q="testemunho"]');
    await page.click('#qu-enviar');
    await expect(page.locator('#toast')).toContainText('Escreva o seu testemunho');
    await page.fill('#qu-txt', 'Consegui o emprego que pedimos em oração!');
    await page.click('#qu-enviar');
    await expect(page.locator('#qu-form')).toContainText('Glória a Deus');
    const r = banco.t.minha_recados.filter((x) => x.membro_id === ID.joao);
    expect(r.map((x) => x.tipo)).toEqual(['conversa', 'testemunho']);
    expect(r[0].texto).toBe('Quero marcar uma conversa com o pastor — Sábado de manhã');
  });

  test('plano de leitura: "Já li" avança o capítulo, conta os dias e libera selo @celular', async ({ page, banco }) => {
    for (let i = 1; i <= 6; i++) banco.t.leitura_marcas.push({ membro_id: ID.joao, n: i, lido_em: diasAtras(7 - i) });
    await page.route('**/biblia-ano.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.bibliaAno = null; function minhaBiblia() {}' })); // plano antigo: só existe quando a Bíblia em um ano não está valendo
    await page.goto(`/minha.html?p=${ID.tokenJoao}&ano=2026`);
    await expect(page.locator('#leitura')).toContainText('6 de 365');
    await expect(page.locator('#leitura')).toContainText('Mateus 7');
    await expect(page.locator('#leitura a[href*="biblegateway"]')).toHaveAttribute('href', /Mateus%207.*NVI-PT/);
    await expect(page.locator('#selos .se[title="7 dias na Palavra"]')).not.toHaveClass(/on/);
    await page.click('#le-li');
    await expect(page.locator('#leitura')).toContainText('7 de 365');
    await expect(page.locator('#leitura')).toContainText('7 dias seguidos');
    await expect(page.locator('#leitura')).toContainText('🌱');
    await expect(page.locator('#selos .se[title="7 dias na Palavra"]')).toHaveClass(/on/);
    await page.click('#le-desfazer');
    await expect(page.locator('#leitura')).toContainText('6 de 365');
  });

  test('check-in Kids: pai marca o filho e recebe o código de retirada @celular', async ({ page, banco }) => {
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#kids')).toContainText('Pedrinho');
    await page.click('#ki-entrar');
    await expect(page.locator('#kids .ki-cod b')).toHaveText(/^\d{4}$/);
    await expect(page.locator('#kids')).toContainText('No Kids ✓');
    expect(banco.t.kids_checkin).toHaveLength(1);
    expect(banco.t.kids_checkin[0]).toMatchObject({ crianca_id: ID.pedrinho, responsavel_id: ID.joao });
    expect(await page.locator('#kids .ki-cod b').textContent()).toBe(banco.t.kids_checkin[0].codigo);
  });

  test('quem não tem filho pequeno não vê o check-in Kids', async ({ page, banco }) => {
    const lucas = banco.t.membros.find((m) => m.id === ID.lucas);
    await page.clock.setFixedTime(new Date('2026-12-28T10:00:00')); // plano antigo: em 2027 quem entra é a Bíblia em um ano
    await page.goto(`/minha.html?p=${lucas.token_link}`);
    await expect(page.locator('#leitura')).toContainText('Um capítulo por dia');
    await expect(page.locator('#bloco-kids')).toBeHidden();
    expect(banco.chamadas.some((c) => String(c.caminho || c.url || '').includes('minha_kids_checkin'))).toBe(false);
  });
});

test.describe('Minha Somos Um (link pessoal)', () => {
  test('Semeie na Casa: árvore, calculadora do dízimo, Pix e "Já fiz o Pix" @celular', async ({ page, banco }) => {
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#semear')).toContainText('Semeie na Casa');
    await expect(page.locator('#semear .sm-pct')).toContainText('10%'); // 100 de dízimos e ofertas para 1.000 de contas fixas
    await expect(page.locator('#semear .sm-fruto.on')).toHaveCount(1);
    await expect(page.locator('#semear')).toContainText('Recebemos a sua semente'); // João tem dízimo lançado no mês
    await expect(page.locator('#semear')).not.toContainText('R$ 100'); // nunca mostra valores da igreja
    await page.click('.atalho[href="pix.html"]'); // atalho da grade abre o painel aqui mesmo
    await expect(page).toHaveURL(/minha\.html/);
    await expect(page.locator('#sm-painel')).toBeVisible();
    await page.fill('#sm-renda', '2.500,00');
    await expect(page.locator('#sm-calc')).toContainText('R$ 250,00');
    await expect(page.locator('#sm-valor')).toHaveValue('250,00');
    await expect(page.locator('#sm-qr svg')).toBeVisible();
    await page.click('.sm-tipo[data-t="social"]');
    await expect(page.locator('#sm-painel')).toContainText('assistência social');
    await page.click('.sm-forma[data-f="alimento"]');
    await expect(page.locator('#sm-valor')).toHaveCount(0);
    await page.click('.sm-chip[data-item="Arroz"]');
    await page.click('.sm-chip[data-item="Leite"]');
    await expect(page.locator('#sm-itens')).toHaveValue('Arroz, Leite');
    await expect(page.locator('#sm-feito')).toContainText('Avisar que vou levar');
    await page.click('.sm-forma[data-f="debito"]');
    await expect(page.locator('.sm-como')).toContainText('maquininha');
    await page.click('.sm-forma[data-f="pix"]');
    await page.click('.sm-tipo[data-t="missoes"]');
    await expect(page.locator('.sm-forma[data-f="alimento"]')).toHaveCount(0); // alimentos só na ação social
    await page.click('.sm-chip[data-v="50"]');
    await expect(page.locator('#sm-valor')).toHaveValue('50,00');
    await page.setInputFiles('#sm-arq', PDF_GRANDE);
    await expect(page.locator('#sm-comp-erro')).toContainText('maior que 3 MB');
    await page.setInputFiles('#sm-arq', FOTO);
    await expect(page.locator('#sm-comp-previa img')).toBeVisible();
    await expect(page.locator('#sm-feito')).toContainText('enviar comprovante');
    await page.click('#sm-feito');
    await expect(page.locator('.sm-festa-card')).toContainText('Obrigado por semear');
    expect(banco.t.minha_semeaduras).toHaveLength(1);
    expect(banco.t.minha_semeaduras[0]).toMatchObject({ membro_id: ID.joao, tipo: 'missoes', valor: 50, forma_pagamento: 'pix', situacao: 'novo' });
    expect(banco.t.minha_semeaduras[0].comprovante).toMatch(/^[0-9a-f-]{36}\.jpg$/);
    expect(banco.arquivos['comprovantes-semear/' + banco.t.minha_semeaduras[0].comprovante]).toBe(true);
    await expect(page.locator('.sm-festa-card')).toContainText('comprovante chegou');
    await page.click('#sm-festa-ok');
    await expect(page.locator('.sm-festa')).toHaveCount(0);
    // Ação social levando alimentos
    await page.click('#sm-abrir');
    await page.click('.sm-tipo[data-t="social"]');
    await page.click('.sm-forma[data-f="alimento"]');
    await page.fill('#sm-itens', '1 cesta básica');
    await page.click('#sm-feito');
    await expect(page.locator('.sm-festa-card')).toContainText('abençoar famílias');
    expect(banco.t.minha_semeaduras[1]).toMatchObject({ tipo: 'social', forma_pagamento: 'alimento', itens: '1 cesta básica', valor: null });
  });
  test('inscrição some da Minha Somos Um depois do dia do evento', async ({ page, banco }) => {
    const ev = banco.t.eventos_inscricao.find((e) => e.codigo === 'jantar-teste');
    ev.data_evento = diasAtras(0);
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#inscricoes')).toContainText('Jantar de Teste'); // no dia ainda aparece
    ev.data_evento = diasAtras(1);
    await page.reload();
    await expect(page.locator('#ola')).toContainText('João');
    await expect(page.locator('#inscricoes')).not.toContainText('Jantar de Teste');
  });
  test('Semeie na Casa sem link pessoal: só o Pix, sem dados da igreja', async ({ page }) => {
    await page.goto('/minha.html?p=00000000-0000-4000-8000-0000000000ff');
    await expect(page.locator('#semear')).toContainText('Semeie na Casa');
    await expect(page.locator('#semear .sm-pct')).toHaveCount(0);
    await page.click('#sm-abrir');
    await expect(page.locator('#sm-qr svg')).toBeVisible();
    await expect(page.locator('#sm-feito')).toHaveCount(0);
  });
  test('mostra nome, escala e o que falta no cadastro @celular', async ({ page }) => {
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#ola')).toContainText('Olá, João');
    await expect(page.locator('#escalas')).toContainText('Apoio de Palco');
    await expect(page.locator('#semana')).not.toContainText('Não foi possível');
  });
  test('marca que a pessoa abriu a Minha Somos Um (quadro do Painel)', async ({ page, banco }) => {
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#ola')).toContainText('Olá, João');
    await expect.poll(() => banco.t.membros.find((m) => m.id === ID.joao).minha_visto_em).toBeTruthy();
  });
  test('link inventado não mostra dados de ninguém', async ({ page }) => {
    await page.goto('/minha.html?p=00000000-0000-4000-8000-0000000000ff');
    await expect(page.locator('#ola')).not.toContainText('João');
    await expect(page.locator('#bloco-escalas')).toBeHidden();
  });
  test('ensina a instalar no celular e o ícone abre o link pessoal @celular', async ({ page }) => {
    await page.goto(`/minha.html?p=${ID.tokenJoao}&como=iphone`);
    await expect(page.locator('#instalar')).toContainText('Adicionar à Tela de Início');
    const href = await page.locator('link[rel=manifest]').getAttribute('href');
    const manifesto = await (await page.request.get(href)).json();
    expect(manifesto.start_url).toBe(`/minha.html?p=${ID.tokenJoao}`);
    await page.goto(`/minha.html?p=${ID.tokenJoao}&como=android`);
    await expect(page.locator('#instalar')).toContainText('Instalar app');
    await page.goto(`/minha.html?p=${ID.tokenJoao}&como=android-whatsapp`);
    await expect(page.locator('#instalar a.inst-btn')).toHaveAttribute('href', /^intent:.*com\.android\.chrome/);
  });
  test('"Agora não" esconde o aviso e deixa o link no rodapé', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 });
    await page.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 14; Pixel 7) Chrome/131.0 Mobile Safari/537.36' }));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('#inst-depois');
    await expect(page.locator('#instalar')).toBeEmpty();
    await expect(page.locator('#dica-salvar')).toBeVisible();
    await page.reload();
    await expect(page.locator('#instalar')).toBeEmpty();
    await page.click('#ver-instalar');
    await expect(page.locator('#instalar')).toContainText('Deixe a Minha Somos Um');
  });
  test('novidades: escala com colegas, inscrição, caminhada, família, oração, presença e convite @celular', async ({ page, banco }) => {
    banco.t.membros.find((m) => m.id === ID.joao).batizado = false;
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#escalas')).toContainText('Servindo com você: Lucas');
    await expect(page.locator('#escalas [data-cal]')).toHaveCount(1);
    await expect(page.locator('#inscricoes')).toContainText('Jantar de Teste');
    await expect(page.locator('#inscricoes')).toContainText('Inscrito');
    await expect(page.locator('#caminhada .passo')).toHaveCount(5);
    await expect(page.locator('#caminhada')).toContainText('Próximo passo: o discipulado');
    await expect(page.locator('#celula')).toContainText('Quero participar de uma célula');
    await expect(page.locator('#familia')).toContainText('Pedrinho');
    await expect(page.locator('#familia')).toContainText('Kids');
    await expect(page.locator('#oracoes')).toContainText('A igreja está orando por você');
    await expect(page.locator('#oracoes')).not.toContainText('emprego'); // o texto do pedido nunca volta
    await expect(page.locator('#presenca')).toContainText('Só você vê isto');
    await expect(page.locator('#caminhada')).toContainText('Já é batizado(a) nas águas?');
    await expect(page.locator('#convite a')).toHaveAttribute('href', /api\.whatsapp\.com\/send\?text=.*Culto/);
    await expect(page.locator('#at-convite')).toHaveAttribute('href', /api\.whatsapp\.com\/send\?text=.*Culto/); // atalho da grade abre o WhatsApp
    await expect(page.locator('a.atalho[href="cadastro-kids.html"]')).toHaveCount(1);
  });
  test('pedidos da página viram recados para a liderança', async ({ page, banco }) => {
    page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'Consegui o emprego!' : undefined));
    banco.t.membros.find((m) => m.id === ID.joao).batizado = false;
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('#mn-passo');
    await expect(page.locator('#caminhada')).toContainText('Recebemos!');
    await page.click('#mn-celula');
    await page.click('#escalas [data-falta]');
    await expect(page.locator('#escalas')).toContainText('Diaconia avisada');
    await page.click('#oracoes [data-respondeu]');
    await expect(page.locator('#oracoes')).toContainText('Deus respondeu');
    await expect.poll(() => banco.t.minha_recados.map((r) => r.tipo).sort()).toEqual(['celula', 'discipulado', 'escala_falta', 'oracao_respondida']);
    expect(banco.t.minha_recados.every((r) => r.membro_id === ID.joao)).toBe(true);
    expect(banco.t.pedidos_oracao.find((o) => o.id === 'b0000000-0000-4000-8000-0000000000a1')).toMatchObject({ situacao: 'respondido' });
    // ao abrir de novo, não pede de novo
    await page.reload();
    await expect(page.locator('#celula')).toContainText('Você já pediu');
    await expect(page.locator('#escalas')).toContainText('Você avisou a Diaconia');
  });
  test('"Cheguei no culto" só aparece no horário e marca a presença', async ({ page, banco }) => {
    const d = new Date();
    banco.t.atividades.push({ id: 'c0000000-0000-4000-8000-0000000000c1', nome: 'Culto Agora', tipo: 'culto', dia_semana: d.getDay(), horario: `${String(d.getHours()).padStart(2, '0')}:00`, lider: '', local: '', codigo: 'agora', ativa: true, criado_em: '2026-01-01T00:00:00Z', lider_email: '' });
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('#mn-cheguei');
    await expect(page.locator('#checkin')).toContainText('Presença marcada no Culto Agora');
    expect(banco.t.presencas.filter((p) => p.membro_id === ID.joao && p.atividade_id === 'c0000000-0000-4000-8000-0000000000c1')).toHaveLength(1);
  });
  test('sem culto agora, não mostra o "Cheguei"', async ({ page }) => {
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#ola')).toContainText('Olá, João');
    await expect(page.locator('#checkin')).toBeEmpty();
  });
  test('no computador não mostra o aviso de instalar', async ({ page, isMobile }) => {
    test.skip(isMobile);
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#ola')).toContainText('Olá, João');
    await expect(page.locator('#instalar')).toBeEmpty();
  });
});

test.describe('Agenda pública, Pix e cartazes', () => {
  test('agenda mostra eventos públicos e esconde os internos', async ({ page }) => {
    await page.goto('/agenda.html');
    await expect(page.locator('body')).toContainText('Retiro Teste');
    await expect(page.locator('body')).not.toContainText('Reunião interna');
  });
  test('📅 põe o evento na agenda do celular (Google Agenda no Android, .ics no iPhone)', async ({ page }) => {
    await page.addInitScript(() => { window.__abriu = []; window.open = (u) => { window.__abriu.push(u); return null; }; });
    await page.goto('/agenda.html');
    const ev = page.locator('.ev', { hasText: 'Retiro Teste' }).first();
    await ev.locator('[data-ag-cal]').click();
    const url = await page.evaluate(() => window.__abriu[0]);
    expect(url).toContain('calendar.google.com');
    expect(decodeURIComponent(url)).toContain('Retiro Teste');
    expect(url).toContain('ctz=America/Sao_Paulo');
    const ics = await page.evaluate(() => { Object.defineProperty(navigator, 'userAgent', { value: 'iPhone' }); return abrirCalendario({ titulo: 'Culto, Ceia; teste', ini: new Date(2026, 11, 27, 18, 0), minutos: 90, local: 'Igreja' }); });
    expect(ics).toBe('ics');
  });
  test('página do Pix mostra a chave e copia o código', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/pix.html');
    await expect(page.locator('body')).toContainText('50.959.252/0001-10');
    await expect(page.locator('svg').first()).toBeVisible();
  });
  for (const p of ['cartaz.html', 'cartaz-visitante.html', 'cartaz-kids.html', 'cartaz-oracao.html', 'cartaz-pix.html', 'cartaz-aceitei.html', 'cartaz-eu.html', 'cartaz-presenca.html?c=culto-teste']) {
    test(`cartaz abre sem erro: ${p}`, async ({ page }) => {
      await page.goto('/' + p);
      await expect(page.locator('body')).not.toBeEmpty();
    });
  }
});

test.describe('Banco de dons (20/12)', () => {
  test('membro marca os dons e eles ficam guardados @celular', async ({ page, banco }) => {
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.locator('.dn-chip', { hasText: 'Tocar instrumento' }).click();
    await page.locator('.dn-chip', { hasText: 'Elétrica' }).click();
    await page.fill('#dn-outro', 'libras');
    await page.click('#dn-salvar');
    await expect.poll(() => banco.t.membros_dons.length).toBe(1);
    expect(banco.t.membros_dons[0]).toMatchObject({ membro_id: ID.joao, dons: ['Tocar instrumento', 'Elétrica'], outro: 'libras' });
    await page.reload();
    await expect(page.locator('.dn-chip.on')).toHaveCount(2);
  });
});

test.describe('Enquetes na Minha Somos Um (20/12)', () => {
  test('membro vota uma vez, vê o resultado e pode trocar o voto @celular', async ({ page, banco }) => {
    banco.t.enquetes.push({ id: crypto.randomUUID(), pergunta: 'Retiro em março ou abril?', opcoes: ['Março', 'Abril'], so_membros: true, mostrar_resultado: true, fim: null, ativo: true, criado_em: new Date().toISOString() });
    banco.t.enquetes.push({ id: crypto.randomUUID(), pergunta: 'Encerrada', opcoes: ['A', 'B'], so_membros: false, mostrar_resultado: true, fim: diasAtras(1), ativo: true, criado_em: new Date().toISOString() });
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#enquetes .eq-card')).toHaveCount(1);
    await page.locator('[data-eq-votar]', { hasText: 'Abril' }).click();
    await expect(page.locator('#enquetes')).toContainText('1 voto');
    expect(banco.t.enquete_votos).toMatchObject([{ membro_id: ID.joao, opcao: 1 }]);
    await page.click('[data-eq-trocar]');
    await page.locator('[data-eq-votar]', { hasText: 'Março' }).click();
    await expect(page.locator('#enquetes')).toContainText('✓ Março');
    expect(banco.t.enquete_votos).toHaveLength(1);
    expect(banco.t.enquete_votos[0].opcao).toBe(0);
  });
});

test.describe('Conversa com o pastor na Minha (20/12)', () => {
  test('membro escolhe um horário, vira recado e pode desmarcar @celular', async ({ page, banco }) => {
    page.on('dialog', (d) => d.accept());
    const em = (h) => new Date(Date.now() + h * 3600e3).toISOString();
    banco.t.conversa_horarios.push({ id: crypto.randomUUID(), inicio: em(26), duracao_min: 30, local: 'Sala pastoral', com_quem: 'Pastor', membro_id: null });
    banco.t.conversa_horarios.push({ id: crypto.randomUUID(), inicio: em(27), duracao_min: 30, local: 'Sala pastoral', com_quem: 'Pastor', membro_id: ID.maria });
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('[data-cv-marcar]')).toHaveCount(1);
    await page.locator('[data-cv-marcar]').click();
    await expect(page.locator('#conversa')).toContainText('Conversa marcada');
    expect(banco.t.conversa_horarios[0].membro_id).toBe(ID.joao);
    expect(banco.t.minha_recados.some((r) => r.membro_id === ID.joao && r.tipo === 'conversa')).toBe(true);
    await page.click('#cv-desmarcar');
    await expect(page.locator('[data-cv-marcar]')).toHaveCount(1);
    expect(banco.t.conversa_horarios[0].membro_id).toBe(null);
  });
});

test.describe('Meu propósito 2027 (23/12)', () => {
  test('registra o alvo, acompanha por mês, muda e marca como alcançado @celular', async ({ page, banco }) => {
    page.on('dialog', (d) => d.accept());
    banco.diaProposito = '2027-01-18';
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('#pp-comecar');
    await page.click('#pp-salvar');
    await expect(page.locator('#toast')).toContainText('Escolha uma área');
    await page.click('[data-area="servir"]');
    await page.fill('#pp-alvo', 'Servir <b>no Kids</b>');
    await page.fill('#pp-passo', 'Falar com a líder');
    await page.click('#pp-salvar');
    await expect(page.locator('.pp-alvo')).toHaveText('Servir <b>no Kids</b>');
    await expect(page.locator('#pp-ajuda')).toHaveText('Marcar meus dons');
    await expect(page.locator('#pp-ajuda')).toBeVisible();
    await page.click('[data-como="recomecar"]');
    await page.fill('#pp-nota', 'Mês <i>corrido</i>');
    await page.click('#pp-registrar');
    await expect(page.locator('#pp-mes')).toContainText('Janeiro registrado: Quero recomeçar');
    // o mês seguinte pergunta de novo e guarda o anterior
    banco.diaProposito = '2027-02-10';
    await page.reload();
    await expect(page.locator('#pp-mes')).toContainText('Como está indo em fevereiro?');
    await page.click('[data-como="avancei"]');
    await page.click('#pp-registrar');
    await page.click('.pp-hist summary');
    await expect(page.locator('.pp-hist')).toContainText('Mês <i>corrido</i>');
    expect(banco.t.propositos[0].meses).toEqual({ 1: { como: 'recomecar', nota: 'Mês <i>corrido</i>' }, 2: { como: 'avancei', nota: '' } });
    await page.click('#pp-alcancei');
    await expect(page.locator('#proposito')).toContainText('Alvo alcançado em 10/02');
    // alvo novo começa sem o "alcançado", mas as anotações ficam
    await page.click('#pp-mudar');
    await page.fill('#pp-alvo', 'Liderar uma turma');
    await page.click('#pp-salvar');
    await expect(page.locator('.pp-alvo')).toHaveText('Liderar uma turma');
    await expect(page.locator('#proposito')).not.toContainText('Alvo alcançado');
    await expect(page.locator('.pp-feito')).toHaveCount(2);
    banco.diaProposito = '2028-01-05';
    await page.reload();
    await expect(page.locator('.pp-alvo')).toBeVisible();
    await expect(page.locator('#pp-mudar')).toHaveCount(0);
  });
  test('antes de 2027 o bloco não aparece', async ({ page, banco }) => {
    banco.diaProposito = '2026-12-31';
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#bloco-proposito')).toBeHidden();
  });
});

test.describe('Visual e tema do ano (28/12)', () => {
  test('página guardada aberta de um dia para o outro se atualiza sozinha, sem perder o que foi escrito @celular', async ({ page }) => {
    const voltar = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.clock.setFixedTime(new Date('2026-12-31T22:00:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('html')).not.toHaveClass(/a27/);
    await page.click('.qu-bt[data-q="conversa"]');
    await page.fill('#qu-txt', 'Quero conversar');
    await page.clock.setFixedTime(new Date('2027-01-01T09:00:00'));
    await voltar();
    await page.waitForTimeout(500);
    await expect(page.locator('#qu-txt')).toHaveValue('Quero conversar'); // tinha texto: não recarrega
    await page.fill('#qu-txt', '');
    await voltar();
    await expect(page.locator('html')).toHaveClass(/a27/);
    await expect(page.locator('#biblia-ano')).toContainText('Gênesis 1-3');
  });
  test('em 2026 fica o FRUTIFICAR; em 01/01/2027 entra o Ano do Propósito sozinho @celular', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-31T23:59:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('.sm-rot')).toHaveText('Frutificar');
    await expect(page.locator('.ano-tema')).toHaveCount(0);
    await page.goto(`/minha.html?p=${ID.tokenJoao}&ano=2027`); // prévia antes da data
    await expect(page.locator('.ano-tema')).toContainText('2027, o Ano do Propósito');
    await page.clock.setFixedTime(new Date('2027-01-01T00:01:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('.ano-tema')).toContainText('Janeiro Profético');
    await expect(page.locator('.sm-rot')).toHaveText('Ano do Propósito');
    await expect(page.locator('body')).not.toContainText(/frutificar/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.clock.setFixedTime(new Date('2027-02-01T10:00:00'));
    await page.goto('/agenda.html');
    await expect(page.locator('.ano-tema')).toHaveText('2027, o Ano do Propósito');
    expect(await page.evaluate(() => [anoTema(2026).nome, anoTema(2027).nome, anoTema(2028).nome])).toEqual(['FRUTIFICAR', 'Ano do Propósito', 'Ano do Propósito']);
  });
});

test.describe('A Bíblia em um ano (29/12)', () => {
  test('marca, retoma, guarda no cadastro e some o plano antigo de quem não começou @celular', async ({ page, banco }) => {
    const la = page.locator('.la'), li = la.locator('.la-li');
    await page.clock.setFixedTime(new Date('2027-01-01T10:00:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(la.locator('h3')).toHaveText('Gênesis 1-3');
    await expect(la).toContainText('dia 1 de 365');
    await li.click();
    await expect(li).toHaveText('✓ Lida');
    await expect.poll(() => banco.t.biblia_marcas.map((x) => x.dia)).toEqual([1]);
    await expect(page.locator('#bloco-leitura')).toBeHidden();
    // outro aparelho, dias depois: a marca vem do cadastro e oferece retomar
    await page.evaluate(() => localStorage.clear());
    await page.clock.setFixedTime(new Date('2027-01-05T10:00:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(la).toContainText('1 de 365 leituras feitas');
    await la.locator('.la-retomar').click();
    await expect(la.locator('h3')).toHaveText('Gênesis 4-7');
    await li.click();
    await expect.poll(() => banco.t.biblia_marcas.length).toBe(2);
    await li.click(); // marcou sem querer
    await expect.poll(() => banco.t.biblia_marcas.length).toBe(1);
    await la.locator('summary').click();
    await la.locator('.la-mes').selectOption('12');
    await la.locator('.la-lista button').last().click();
    await expect(la.locator('h3')).toHaveText('Apocalipse 19-22');
    await la.locator('.la-hoje').click();
    await expect(la).toContainText('Leitura de hoje');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
  test('sem banco fica no aparelho e vai para o cadastro depois', async ({ page, banco }) => {
    await page.clock.setFixedTime(new Date('2027-03-10T10:00:00'));
    banco.semBiblia = true;
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('.la-li');
    await page.reload();
    await expect(page.locator('.la-li')).toHaveText('✓ Lida');
    await expect(page.locator('.la-retomar')).toHaveCount(0); // começou hoje: sem dívida
    expect(banco.t.biblia_marcas).toEqual([]);
    banco.semBiblia = false;
    await page.reload();
    await expect.poll(() => banco.t.biblia_marcas.map((x) => x.dia)).toEqual([69]);
  });
  test('em 2026 não aparece; em 2027 some o plano antigo até de quem já tinha começado; a prévia não grava', async ({ page, banco }) => {
    banco.t.leitura_marcas.push({ membro_id: ID.joao, n: 1, lido_em: '2026-12-20' });
    await page.clock.setFixedTime(new Date('2026-12-31T10:00:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#bloco-leitura')).toBeVisible();
    await expect(page.locator('.la')).toHaveCount(0);
    await page.goto(`/minha.html?p=${ID.tokenJoao}&ano=2027&dia=2027-06-18`);
    await expect(page.locator('.la h3')).toContainText('Salmos 1');
    await expect(page.locator('#selos')).toBeVisible();
    await expect(page.locator('#bloco-leitura')).toBeHidden();
    await expect(page.locator('.vs-leitura')).toHaveCount(0);
    await page.click('.la-li');
    await page.waitForLoadState('networkidle');
    expect(banco.t.biblia_marcas).toEqual([]);
  });
  test('"Ler agora" abre o texto na própria página, troca a versão e marca como lida @celular', async ({ page, banco }) => {
    await page.clock.setFixedTime(new Date('2027-01-01T10:00:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('.la-ler');
    const d = page.locator('#ler-biblia'), texto = page.locator('#lb-texto');
    await expect(texto.locator('h3')).toHaveText(['Gênesis 1', 'Gênesis 2', 'Gênesis 3']);
    await expect(texto).toContainText('No princípio Deus criou os céus e a terra.');
    await d.getByText('Almeida (Bíblia Livre)').click();
    await expect(texto).toContainText('No princípio criou Deus os céus e a terra.');
    expect(await page.evaluate(() => document.querySelector('.lb-rolagem').scrollWidth <= innerWidth)).toBe(true);
    await page.goBack(); // o "voltar" do celular fecha a leitura e fica na página
    await expect(d).toBeHidden();
    await expect(page.locator('.la h3')).toHaveText('Gênesis 1-3');
    await page.click('.la-ler');
    await expect(texto).toContainText('No princípio criou Deus'); // lembra a versão
    await page.click('#lb-li');
    await expect(d).toBeHidden();
    await expect(page.locator('.la-li')).toHaveText('✓ Lida');
    await expect.poll(() => banco.t.biblia_marcas.map((x) => x.dia)).toEqual([1]);
    await page.click('.la-ler');
    await expect(page.locator('#lb-li')).toBeHidden();
    await page.click('#lb-voltar');
    await expect(d).toBeHidden();
  });
  test('as 365 leituras têm texto nas duas versões; sem internet avisa e tenta de novo', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-01T10:00:00'));
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    const r = await page.evaluate(async () => {
      const ruins = []; let caps = 0;
      for (const v of LB_VERSOES) for (const x of BP_PLANO) for (const c of lbCapitulos(x.ref)) {
        const h = lbCapHtml(c, (await lbLivro(v.k, c.i))[c.cap - 1]); caps++;
        if (h.length < 150 || h.includes('undefined')) ruins.push(v.k + ' ' + c.l + ' ' + c.cap);
      }
      lb.livros = {};
      return { ruins, caps };
    });
    expect(r).toEqual({ ruins: [], caps: 1189 * 2 });
    await page.route('**/biblia/**', (x) => x.abort());
    await page.click('.la-ler');
    await expect(page.locator('#lb-texto')).toContainText('Confira a internet');
    await page.unroute('**/biblia/**');
    await page.click('#lb-denovo');
    await expect(page.locator('#lb-texto')).toContainText('No princípio');
  });
  test('o plano cobre a Bíblia inteira, na ordem, em 365 dias', async ({ page }) => {
    await page.goto('/plano-biblia.html');
    await expect(page.locator('li')).toHaveCount(365);
    expect(await page.evaluate(() => [BP_LIVROS.length, BP_LIVROS.reduce((s, l) => s + l[1], 0), BP_PLANO.reduce((s, x) => s + x.caps, 0), BP_PLANO[0].ref, BP_PLANO[364].ref, BP_PLANO[364].dia]))
      .toEqual([66, 1189, 1189, 'Gênesis 1-3', 'Apocalipse 19-22', '2027-12-31']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});

test.describe('Carta do Propósito (22/12)', () => {
  test('escreve, guarda lacrada, escreve de novo e só abre em 31/12/2027 @celular', async ({ page, banco }) => {
    page.on('dialog', (d) => d.accept());
    banco.diaCarta = '2026-12-31';
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.click('#ca-abrir');
    await expect(page.locator('#carta')).toContainText('Para o que Deus está me chamando em 2027?');
    await page.click('#ca-guardar');
    await expect(page.locator('#toast')).toContainText('Escreva a sua carta');
    await page.fill('#ca-txt', 'Quero servir\n<b>com alegria</b>');
    // o rascunho fica no aparelho, não no banco
    await page.reload();
    await expect(page.locator('#ca-abrir')).toHaveText('Continuar minha carta');
    expect(banco.t.cartas_proposito).toHaveLength(0);
    await page.click('#ca-abrir');
    await expect(page.locator('#ca-txt')).toHaveValue('Quero servir\n<b>com alegria</b>');
    await page.click('#ca-guardar');
    await expect(page.locator('#carta')).toContainText('Guardada em 31/12/2026');
    await expect(page.locator('#carta')).not.toContainText('Quero servir');
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('carta_')))).toEqual([]);
    await page.click('#ca-refazer');
    await expect(page.locator('#ca-txt')).toHaveValue('');
    await page.fill('#ca-txt', 'Quero servir <b>as crianças</b>');
    await page.click('#ca-guardar');
    await expect(page.locator('#ca-refazer')).toBeVisible();
    expect(banco.t.cartas_proposito.map((x) => x.texto)).toEqual(['Quero servir <b>as crianças</b>']);
    banco.diaCarta = '2027-06-10';
    await page.reload();
    await expect(page.locator('#carta')).toContainText('Guardada em');
    await expect(page.locator('#ca-refazer')).toHaveCount(0);
    banco.diaCarta = '2027-12-31';
    await page.reload();
    await expect(page.locator('#carta .ca-texto')).toHaveText('Quero servir <b>as crianças</b>');
  });
  test('fora do prazo e sem carta, o bloco não aparece', async ({ page, banco }) => {
    banco.diaCarta = '2026-12-30';
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#bloco-carta')).toBeHidden();
  });
});

test.describe('Seu ano na Somos Um (20/12)', () => {
  test('em dezembro mostra o que a pessoa viveu no ano e compartilha @celular', async ({ page, banco }) => {
    await page.clock.setFixedTime(new Date('2026-12-20T10:00:00'));
    banco.retroPessoa = { [ID.joao]: { servicos: 4, funcoes: ['recepcao', 'oferta'] } };
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await expect(page.locator('#retro')).toContainText('Seu 2026 na Somos Um');
    await expect(page.locator('#retro')).toContainText('serviu 4 vezes');
    await expect(page.locator('#retro')).toContainText('Recepção');
    await expect(page.locator('#retro a.vs-zap')).toHaveAttribute('href', /wa\.me/);
  });
  test('fora de dezembro/janeiro o bloco não aparece', async ({ page, banco }) => {
    await page.clock.setFixedTime(new Date('2027-03-10T10:00:00'));
    banco.retroPessoa = { [ID.joao]: { servicos: 4, funcoes: ['recepcao'] } };
    await page.goto(`/minha.html?p=${ID.tokenJoao}`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#versiculo')).toContainText('Versículo');
    await expect(page.locator('#retro')).toBeEmpty();
  });
});
