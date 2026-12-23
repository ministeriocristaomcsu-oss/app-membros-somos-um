// Inventário patrimonial (23/12/2026): aba Patrimônio, ficha do item, lista colada, relatório e etiquetas.
const { test, expect } = require('../apoio/fixtures');
const { ID } = require('../apoio/dados');
const { FOTO } = require('../apoio/arquivos');

const abrir = async (page, entrarComo, email = 'secretaria@teste.invalid') => {
  await entrarComo(email);
  await page.goto('/index.html#patrimonio');
  await expect(page.locator('#pt-lista')).toBeVisible();
};
const doBanco = (banco, nome) => banco.t.patrimonio.find((b) => b.nome === nome);

test('mostra total sem os baixados, e filtra pelo que precisa de atenção @celular', async ({ page, entrarComo }) => {
  await abrir(page, entrarComo);
  const aba = page.locator('#aba-patrimonio');
  await expect(aba).toContainText(/R\$\s4\.675,00/); // 50 x 45,50 + 2 x 1.200
  await expect(aba).toContainText('1 item ainda sem valor');
  await expect(aba).toContainText('Caixa de som <b>JBL</b>'); // nome aparece como texto, não como código
  await expect(page.locator('#pt-lista')).not.toContainText('Fogão velho');
  await page.fill('#pt-busca', 'lucas');
  await expect(page.locator('#pt-lista [data-pt]')).toHaveCount(1);
  await page.fill('#pt-busca', '');
  await page.selectOption('#pt-filtro', 'baixados');
  await expect(page.locator('#pt-lista')).toContainText('Fogão velho');
});

test('cadastra item com foto, responsável do cadastro e compra @celular', async ({ page, banco, entrarComo }) => {
  await abrir(page, entrarComo);
  await page.click('#pt-novo');
  await page.click('#bm-salvar');
  await expect(page.locator('#bm-erro')).toContainText('Escreva o que é o item');
  await page.fill('#bm-nome', 'Mesa de som');
  await page.fill('#bm-local', 'templo');
  await page.fill('#bm-responsavel', 'joão teste da silva');
  await expect(page.locator('#bm-responsavel-ok')).toContainText('Ligado ao cadastro');
  await page.fill('#bm-valor', '1.250,90');
  await page.selectOption('#bm-origem', 'compra');
  await page.fill('#bm-adquirido_em', '2026-01-15');
  await page.click('#bm-salvar');
  await expect(page.locator('#bm-erro')).toContainText('forma de pagamento');
  await page.selectOption('#bm-forma', 'pix');
  await page.locator('#bm-foto-botoes input[type=file]').last().setInputFiles(FOTO);
  await expect(page.locator('#bm-foto img')).toBeVisible();
  await page.click('#bm-salvar');
  await expect(page.locator('#toast')).toContainText('Mesa de som salvo');
  const b = doBanco(banco, 'Mesa de som');
  expect(b).toMatchObject({ local: 'Templo', valor: 1250.9, forma_pagamento: 'pix', responsavel_id: ID.joao, conferido_por: 'secretaria@teste.invalid' });
  expect(banco.arquivos['fotos-membros/' + b.foto]).toBe(true);
});

test('cola uma lista e recebe tudo no mesmo local', async ({ page, banco, entrarComo }) => {
  await abrir(page, entrarComo);
  await page.click('#pt-colar');
  await page.fill('#pt-c-local', 'Cozinha');
  await page.fill('#pt-texto', '10 panelas R$ 35,50\n2x ventilador de parede\nGeladeira');
  await expect(page.locator('#pt-previa')).toContainText('10 × Panelas');
  await page.click('#pt-importar');
  await expect(page.locator('#toast')).toContainText('3 itens incluídos');
  expect(doBanco(banco, 'Panelas')).toMatchObject({ quantidade: 10, valor: 35.5, categoria: 'cozinha', local: 'Cozinha' });
  expect(doBanco(banco, 'Ventilador de parede')).toMatchObject({ quantidade: 2, valor: null, categoria: 'climatizacao' });
});

test('leitura da lista e do valor', async ({ page, entrarComo }) => {
  await abrir(page, entrarComo);
  const r = await page.evaluate(() => [ptLerLista('- Caixa de som JBL 15\n123\n3 TVs - R$ 2.000\nMesa R$ 1,2,3'), ptValor('1.500'), ptValor('1500.5'), ptValor(''), Number.isNaN(ptValor('abc'))]);
  expect(r[0].itens).toEqual([{ nome: 'Caixa de som JBL 15', quantidade: 1, valor: null, categoria: 'som' }, { nome: 'TVs', quantidade: 3, valor: 2000, categoria: 'video' }]);
  expect(r[0].ignoradas).toEqual(['123', 'Mesa R$ 1,2,3']);
  expect(r.slice(1)).toEqual([1500, 1500.5, null, true]);
});

test('confere, devolve empréstimo e dá baixa', async ({ page, banco, entrarComo }) => {
  await abrir(page, entrarComo);
  await expect(page.locator('#pt-lista')).toContainText('(atrasado)');
  await expect(page.locator('#pt-lista a.btn-wa')).toHaveAttribute('href', /phone=5541999990001/);
  await page.click('[data-pt-devolveu]');
  await expect.poll(() => doBanco(banco, 'Projetor').situacao).toBe('em_uso');
  expect(doBanco(banco, 'Projetor').emprestado_id).toBeNull();
  await page.click('[data-pt-kpi=conferir]');
  await page.click('[data-pt-conferi]');
  await expect(page.locator('#pt-lista')).toContainText('Nenhum item com esse filtro');
  await page.click('[data-pt-kpi=ativos]');
  await page.click('#pt-lista [data-pt-abrir] >> text=Cadeira plástica');
  await expect(page.locator('#bm-excluir')).toHaveCount(0); // só administrador
  await page.selectOption('#bm-situacao', 'baixado');
  await page.click('#bm-salvar');
  await expect(page.locator('#bm-erro')).toContainText('data e o motivo');
  await page.fill('#bm-baixa_motivo', 'Quebraram');
  await page.click('#bm-salvar');
  await expect.poll(() => doBanco(banco, 'Cadeira plástica').situacao).toBe('baixado');
});

test('só administrador exclui; mídia não vê', async ({ page, banco, entrarComo }) => {
  await abrir(page, entrarComo);
  await page.evaluate(async () => { await sb.from('patrimonio').delete().eq('numero', 1); });
  expect(doBanco(banco, 'Cadeira plástica')).toBeTruthy();
  expect(banco.pode('patrimonio', 'select', banco.t.patrimonio[0], { autorizado: false, midia: true, admin: false })).toBe(false);
});

test('administrador exclui pela ficha', async ({ page, banco, entrarComo }) => {
  page.on('dialog', (d) => d.accept());
  await abrir(page, entrarComo, 'admin@teste.invalid');
  await page.click('#pt-lista [data-pt-abrir] >> text=Cadeira plástica');
  await page.click('#bm-excluir');
  await expect(page.locator('#toast')).toContainText('Item excluído');
  expect(doBanco(banco, 'Cadeira plástica')).toBeFalsy();
});

test('QR code da etiqueta abre a ficha do item', async ({ page, entrarComo }) => {
  await entrarComo('secretaria@teste.invalid');
  await page.goto('/?bem=2');
  await expect(page.locator('#bm-nome')).toHaveValue('Caixa de som <b>JBL</b>');
  await expect(page.locator('#bm-responsavel')).toHaveValue('Lucas Teste Rocha');
  await expect(page.locator('#bm-responsavel-ok')).toContainText('Ligado');
});

test('relatório e etiquetas; sem login não mostra nada', async ({ page, entrarComo }) => {
  await page.goto('/patrimonio.html');
  await expect(page.locator('#conteudo')).toContainText('Entre no app primeiro');
  await entrarComo('secretaria@teste.invalid');
  await page.goto('/patrimonio.html');
  await expect(page.locator('tr.total')).toContainText(/R\$\s4\.675,00/);
  await expect(page.locator('#conteudo')).not.toContainText('Fogão velho');
  const [baixado] = await Promise.all([page.waitForEvent('download'), page.click('#p-planilha')]);
  expect(baixado.suggestedFilename()).toMatch(/^patrimonio-\d{4}-\d\d-\d\d\.csv$/);
  await page.selectOption('#p-ver', 'etiquetas');
  await expect(page.locator('.etiqueta')).toHaveCount(3);
  await page.goto('/patrimonio.html?ver=etiquetas&n=2');
  await expect(page.locator('.etiqueta')).toHaveCount(1);
});
