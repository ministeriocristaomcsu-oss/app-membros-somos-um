// Testes de SEGURANÇA: cada um repete um abuso e confere que ele não funciona mais.
const { test, expect } = require('../apoio/fixtures');
const { ID } = require('../apoio/dados');
const abrir = async (page, entrarComo) => { await entrarComo('secretaria@teste.invalid'); await page.goto('/index.html'); await expect(page.locator('#aba-hoje')).not.toBeEmpty(); };

for (const campos of ['', 'email,nascimento']) test(`pedido do link geral não troca e-mail e nascimento sem conferir (campos="${campos}")`, async ({ page, banco, entrarComo }) => {
  const m = banco.t.membros.find((x) => x.id === ID.joao); m.email = 'joao@teste.invalid'; const nasc = m.nascimento;
  Object.assign(banco.t.atualizacoes_cadastrais.find((p) => p.id === ID.pedido), { nome: m.nome, telefone: m.telefone, email: 'invasor@teste.invalid', nascimento: '1999-01-01', campos, foto: '' });
  await abrir(page, entrarComo); await page.evaluate(() => mostrarAba('pedidos'));
  let aviso = ''; page.once('dialog', (d) => { aviso = d.message(); d.dismiss(); });
  await page.locator(`[data-pedido="${ID.pedido}"] .ped-membro`).selectOption(ID.joao);
  await page.locator(`[data-pedido="${ID.pedido}"] .ped-aplicar`).click();
  await expect.poll(() => banco.t.atualizacoes_cadastrais.find((p) => p.id === ID.pedido).situacao).toBe('aplicado');
  expect(aviso).toContain('invasor@teste.invalid');
  expect(m.email).toBe('joao@teste.invalid'); expect(m.nascimento).toBe(nasc);
});
test('trocar o link pessoal invalida o antigo', async ({ page, banco, entrarComo }) => {
  const m = banco.t.membros.find((x) => x.id === ID.joao), antigo = m.token_link;
  await abrir(page, entrarComo); page.on('dialog', (d) => d.accept());
  await page.evaluate((id) => abrirForm(id), ID.joao); await page.click('#f-trocar-link');
  await expect(page.locator('#toast')).toContainText('Link trocado');
  expect(m.token_link).not.toBe(antigo);
  expect(await page.evaluate((id) => estado.membros.find((x) => x.id === id).token_link, ID.joao)).toBe(m.token_link);
});
test('a política de conteúdo (CSP) não bloqueia nada do app', async ({ page, entrarComo }) => {
  const erros = []; page.on('console', (c) => /Content Security Policy|Permissions-Policy/i.test(c.text()) && erros.push(c.text()));
  await abrir(page, entrarComo);
  for (const a of await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-aba]')].map((b) => b.dataset.aba))])) { await page.evaluate((x) => mostrarAba(x), a); await page.waitForTimeout(150); }
  for (const p of ['minha', 'eu', 'agenda', 'visitante', 'pix', 'oracao', 'inscricao', 'atualizar', 'presenca', 'cadastro-kids', 'aceitei', 'lider', 'certificado', 'carteirinha', 'listagem', 'cartaz']) { await page.goto(`/${p}.html`); await page.waitForTimeout(150); }
  expect(erros).toEqual([]);
});
