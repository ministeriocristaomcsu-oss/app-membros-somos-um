// Termo de doação com assinatura digital (23/12/2026): preencher, assinar pelo link, assinar pela igreja e levar ao patrimônio.
const fs = require('fs');
const { test, expect } = require('../apoio/fixtures');
const { ID } = require('../apoio/dados');

const abrir = async (page, entrarComo, email = 'secretaria@teste.invalid') => {
  await entrarComo(email);
  await page.goto('/index.html#patrimonio');
  await page.click('#pt-termos');
  await expect(page.locator('#td-recebida')).toBeVisible();
};
const riscar = async (page, sel) => {
  const pad = page.locator(sel + ' svg'); await pad.scrollIntoViewIfNeeded();
  const r = await pad.boundingBox();
  await page.mouse.move(r.x + r.width * 0.2, r.y + r.height * 0.6); await page.mouse.down();
  for (let i = 1; i <= 24; i++) await page.mouse.move(r.x + r.width * (0.2 + i * 0.025), r.y + r.height * (0.5 + 0.25 * Math.sin(i)));
  await page.mouse.up();
};
const assinar = async (page, cpf = '529.982.247-25') => {
  await page.fill('#documento', cpf); await riscar(page, '#pad'); await page.check('#aceito'); await page.click('#enviar');
};
const novo = (o = {}) => ({ id: crypto.randomUUID(), token: crypto.randomUUID(), numero: 7, tipo: 'recebida', pessoa_id: null, pessoa_nome: 'Ana <b>Doadora</b>', pessoa_telefone: '', itens: [{ nome: 'Fogão <img src=x>', quantidade: 1, estado: 'bom', valor: 400 }], data_entrega: '2026-12-23', observacoes: '',
  texto: '1. Texto do termo. '.repeat(10), codigo: '', pessoa_assinante: '', pessoa_documento: '', pessoa_assinatura: '', pessoa_assinou_em: null, pessoa_ip: '', pessoa_aparelho: '', igreja_assinante: '', igreja_cargo: '', igreja_assinatura: '', igreja_assinou_em: null, patrimonio_em: null, cancelado_em: null, ...o });

test('doação recebida: do preenchimento ao patrimônio @celular', async ({ page, banco, entrarComo }) => {
  await abrir(page, entrarComo);
  await page.click('#td-recebida');
  await page.click('#tm-salvar');
  await expect(page.locator('#tm-erro')).toContainText('Escreva quem está doando');
  await page.fill('#tm-pessoa', 'joão teste da silva');
  await expect(page.locator('#tm-pessoa-ok')).toContainText('Ligado ao cadastro');
  await page.fill('.i-nome', 'Micro-ondas'); await page.fill('.i-valor', '350,50');
  await page.click('#tm-mais');
  await page.locator('.i-nome').nth(1).fill('Detergente'); await page.locator('.i-qtd').nth(1).fill('12');
  await page.click('#tm-salvar');
  await expect(page.locator('#toast')).toContainText('Nº 0001');
  const t = banco.t.termos_doacao[0];
  expect(t).toMatchObject({ pessoa_id: ID.joao, pessoa_nome: 'João Teste da Silva', tipo: 'recebida' });
  const wa = await page.locator('#aba-termos a.btn-wa').getAttribute('href');
  expect(wa).toContain('phone=5541999990001'); expect(decodeURIComponent(wa)).toContain('termo.html?t=' + t.token);
  await expect(page.locator('[data-td-patrimonio]')).toHaveCount(0); // só depois de assinado

  await page.goto('/termo.html?t=' + t.token);
  await expect(page.locator('#folha')).toContainText('Micro-ondas');
  await page.click('#enviar');
  await expect(page.locator('#erro')).toContainText('CPF'); await expect(page.locator('#erro')).toContainText('Faça a sua assinatura');
  await assinar(page, '111.111.111-11');
  await expect(page.locator('#erro')).toContainText('algum número não bate');
  await assinar(page);
  await expect(page.locator('#topo')).toContainText('Termo assinado');
  await expect(page.locator('#folha')).toContainText('529.982.247-25');
  await page.reload();
  await expect(page.locator('#folha')).toContainText('***.982.247-**'); // secretária não vê o CPF inteiro
  await expect(page.locator('#assinar')).toBeHidden();

  await page.goto('/index.html#patrimonio'); await page.click('#pt-termos');
  await expect(page.locator('[data-td-corrigir]')).toHaveCount(0);
  await page.click('[data-td-igreja]');
  await page.fill('#ti-nome', 'Pastor Teste Souza'); await page.fill('#ti-cargo', 'Pastor'); await riscar(page, '#ti-pad'); await page.click('#ti-salvar');
  await expect(page.locator('#toast')).toContainText('Assinado pela igreja');
  await page.selectOption('#td-filtro', 'prontos');
  await page.click('[data-td-patrimonio]');
  await page.uncheck('[data-n="1"]'); await page.fill('#tp-local', 'cozinha'); await page.click('#tp-salvar');
  await expect(page.locator('#aba-termos')).toContainText('No patrimônio: SU-');
  expect(banco.t.patrimonio.find((b) => b.nome === 'Micro-ondas')).toMatchObject({ local: 'Cozinha', categoria: 'cozinha', valor: 350.5, origem: 'doacao', origem_nome: 'João Teste da Silva', termo_id: t.id });
  expect(banco.t.patrimonio.some((b) => b.nome === 'Detergente')).toBe(false);
});

test('igreja doa parte de um item do patrimônio e o resto continua', async ({ page, banco, entrarComo }) => {
  page.on('dialog', (d) => d.accept());
  await abrir(page, entrarComo);
  await page.click('#td-entregue');
  await page.fill('#tm-pessoa', 'Igreja Irmã de Teste');
  await page.fill('.i-nome', 'SU-0001 Cadeira plástica');
  await expect(page.locator('.i-ok')).toContainText('SU-0001 do patrimônio');
  await page.fill('.i-qtd', '60'); await page.click('#tm-salvar');
  await expect(page.locator('#tm-erro')).toContainText('só tem 50');
  await page.fill('.i-qtd', '10'); await page.click('#tm-salvar');
  await expect(page.locator('[data-td-igreja]')).toBeVisible();
  await page.goto('/termo.html?t=' + banco.t.termos_doacao[0].token);
  await expect(page.locator('#folha')).toContainText('RECEBEDOR(A) aceita');
  await page.fill('#nome', 'Carlos Responsável'); await assinar(page, '11.222.333/0001-81');
  await expect(page.locator('#folha')).toContainText('CNPJ 11.222.333/0001-81');
  await expect(page.locator('#folha')).toContainText('por Igreja Irmã de Teste');
  await page.goto('/index.html#patrimonio'); await page.click('#pt-termos');
  await page.click('[data-td-baixa]');
  await expect(page.locator('#toast')).toContainText('Baixa feita');
  expect(banco.t.patrimonio.find((b) => b.numero === 1)).toMatchObject({ quantidade: 40, situacao: 'em_uso' });
});

test('termo corrigido durante a leitura pede para ler de novo; cancelado não abre @celular', async ({ page, banco }) => {
  const t = novo(); banco.t.termos_doacao.push(t);
  await page.goto('/termo.html?t=' + t.token);
  await expect(page.locator('#folha')).toContainText('Ana <b>Doadora</b>'); // nome é texto, nunca código
  await expect(page.locator('#folha td img')).toHaveCount(0);
  t.observacoes = 'Entrega na sexta';
  await page.fill('#nome', 'Ana Doadora'); await assinar(page);
  await expect(page.locator('#erro')).toContainText('corrigiu o termo');
  expect(t.pessoa_assinou_em).toBeNull();
  await page.click('#enviar');
  await expect(page.locator('#topo')).toContainText('Termo assinado');
  t.cancelado_em = '2026-12-23T12:00:00Z'; await page.reload();
  await expect(page.locator('#topo')).toContainText('foi cancelado'); await expect(page.locator('#folha')).toBeEmpty();
  await page.goto('/termo.html?t=' + crypto.randomUUID());
  await expect(page.locator('#topo')).toContainText('não encontrado');
});

test('baixa o PDF do termo assinado; administrador vê o CPF completo @celular', async ({ page, banco, entrarComo }) => {
  const traco = 'M50 100L100 60L150 140L200 60L250 140L300 60L350 140L420 90';
  const t = novo({ pessoa_assinante: 'Ana Doadora', pessoa_documento: '***.982.247-**', pessoa_assinatura: traco, pessoa_assinou_em: '2026-12-23T12:00:00Z', igreja_assinante: 'Pastor Teste', igreja_cargo: 'Pastor', igreja_assinatura: traco, igreja_assinou_em: '2026-12-23T12:10:00Z' });
  banco.t.termos_doacao.push(t); banco.t.termos_doacao_documentos.push({ termo_id: t.id, documento: '52998224725' });
  await entrarComo('admin@teste.invalid');
  await page.goto('/termo.html?t=' + t.token);
  await expect(page.locator('#folha')).toContainText('529.982.247-25');
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.click('#pdf')]);
  expect(pdf.suggestedFilename()).toBe('termo-de-doacao-0007.pdf');
  expect(fs.statSync(await pdf.path()).size).toBeGreaterThan(20000);
});

test('ninguém grava assinatura direto na tabela, nem muda termo assinado', async ({ page, banco, entrarComo }) => {
  const t = novo({ pessoa_assinou_em: '2026-12-23T12:00:00Z' }); banco.t.termos_doacao.push(t);
  await abrir(page, entrarComo);
  const r = await page.evaluate(async (id) => {
    const a = await sb.from('termos_doacao').update({ igreja_assinou_em: '2026-12-23' }).eq('id', id);
    const b = await sb.from('termos_doacao').update({ observacoes: 'mudei' }).eq('id', id).select();
    return [a.error?.code, b.data?.length];
  }, t.id);
  expect(r).toEqual(['42501', 0]); expect(t.observacoes).toBe('');
});

test('CPF e CNPJ: confere os dígitos, inclusive CNPJ com letras', async ({ page, banco }) => {
  await page.goto('/termo.html');
  const r = await page.evaluate(() => ['529.982.247-25', '529.982.247-26', '50.959.252/0001-10', '12.ABC.345/01DE-35', '12.ABC.345/01DE-36', '00000000000'].map(tdDocumento));
  expect(r).toEqual(['52998224725', '', '50959252000110', '12ABC34501DE35', '', '']);
});
