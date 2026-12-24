// Relatório "Uso do app" (24/12/2026): o que a Minha Somos Um marca e o que a equipe vê.
const { test, expect, abertos } = require('../apoio/fixtures');
const { ID, diasAtras } = require('../apoio/dados');

const marcas = (banco) => Object.fromEntries(banco.t.minha_uso.map((u) => [u.tipo, u.vezes]));

test('Minha Somos Um marca abertura, versículo e convite; cancelar não conta @celular', async ({ page, banco }) => {
  await page.addInitScript(() => {
    window.__cancelar = true;
    navigator.canShare = () => true;
    navigator.share = () => (window.__cancelar ? Promise.reject(new DOMException('x', 'AbortError')) : Promise.resolve());
    document.addEventListener('click', (e) => { if (e.target.closest('a[target=_blank]')) e.preventDefault(); });
  });
  await page.goto('/minha.html?p=' + ID.tokenJoao);
  await expect.poll(() => marcas(banco)).toEqual({ abriu: 1 }); // aberta no navegador: não é instalação
  await page.click('.vs-img');
  await expect(page.locator('.vs-img')).toHaveText(/Enviar imagem/);
  await expect(page.locator('.vs-img')).toBeEnabled();
  expect(marcas(banco).versiculo).toBeUndefined();
  await page.evaluate(() => { window.__cancelar = false; });
  await page.click('.vs-img');
  await expect.poll(() => marcas(banco).versiculo).toBe(1);
  await page.click('.vs-txt');
  await page.click('#at-convite');
  await expect.poll(() => marcas(banco)).toEqual({ abriu: 1, versiculo: 1, versiculo_texto: 1, convite: 1 });
});

test('aberta pelo ícone instalado conta como instalação @celular', async ({ page, banco }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true }); });
  await page.goto('/minha.html?p=' + ID.tokenJoao);
  await expect.poll(() => marcas(banco)).toEqual({ abriu: 1, instalado: 1 });
});

test('link inventado não marca nada', async ({ page, banco }) => {
  await page.goto('/minha.html?p=00000000-0000-4000-8000-000000000000');
  await expect(page.locator('#cadastro')).toContainText('Não reconhecemos este link');
  await page.evaluate(() => sb.rpc('minha_uso_marcar', { p_token: id, p_tipo: 'convite' }));
  expect(banco.t.minha_uso).toEqual([]);
});

test('equipe vê cada grupo com nomes, lembra, copia e baixa @celular', async ({ page, banco, entrarComo, context }) => {
  const agora = new Date().toISOString(), hoje = diasAtras(0);
  const ver = (id, em) => { banco.t.membros.find((m) => m.id === id).minha_visto_em = em; };
  [ID.joao, ID.lucas].forEach((i) => banco.t.envios.push({ id: 'minha__' + i, data: { at: agora }, updated_at: agora }));
  ver(ID.lucas, agora); ver(ID.maria, diasAtras(45) + 'T12:00:00Z');
  banco.t.minha_uso.push({ membro_id: ID.lucas, dia: hoje, tipo: 'abriu', vezes: 3 }, { membro_id: ID.lucas, dia: hoje, tipo: 'instalado', vezes: 1 },
    { membro_id: ID.lucas, dia: hoje, tipo: 'versiculo', vezes: 4 }, { membro_id: ID.maria, dia: hoje, tipo: 'versiculo_texto', vezes: 2 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await entrarComo('secretaria@teste.invalid');
  await page.goto('/index.html#painel');
  await page.click('#adesao [data-ir-aba=uso]');
  const n = page.locator('#uso-numeros .hbarras .item .n');
  for (const [i, v] of [[0, '2'], [1, '2'], [2, '1'], [3, '1'], [4, '0']]) await expect(n.nth(i)).toContainText(new RegExp('^' + v));
  await expect(page.locator('#uso-versiculo')).toContainText('4 com a imagem e 2 só com o texto');
  const lista = page.locator('#uso-lista');
  await expect(lista.locator('.nome')).toHaveText(['João Teste da Silva']); // recebeu e não abriu
  await page.selectOption('#uso-grupo', 'sumiu');
  await expect(lista.locator('.nome')).toHaveText(['Maria Teste da Silva']);
  await page.selectOption('#uso-grupo', 'instalou');
  await expect(lista.locator('.nome')).toHaveText(['Lucas Teste Rocha']);
  await page.selectOption('#uso-grupo', 'sem_link');
  await expect(lista).toContainText('Beatriz <b>Teste</b> Alves');
  await expect(lista).not.toContainText('Pedrinho'); // criança não entra
  await page.selectOption('#uso-grupo', 'parou_antes');
  await page.click(`[data-uso-wa="${ID.joao}"]`);
  expect(decodeURIComponent((await abertos(page)).at(-1))).toContain(ID.tokenJoao);
  await page.click('#uso-copiar');
  const txt = await page.evaluate(() => navigator.clipboard.readText());
  expect(txt).toContain('Versículo compartilhado: 6 neste mês');
  expect(txt).not.toContain('Lucas');
  const [arq] = await Promise.all([page.waitForEvent('download'), page.click('#uso-planilha')]);
  expect(arq.suggestedFilename()).toMatch(/^uso-do-app-/);
});

test('antes do SQL, a aba abre e avisa', async ({ page, banco, entrarComo }) => {
  banco.falhas.push({ quando: (r) => r.caminho.endsWith('/minha_uso_relatorio'), status: 404, corpo: { code: 'PGRST202', message: 'x' } });
  await entrarComo('secretaria@teste.invalid');
  await page.goto('/index.html#uso');
  await expect(page.locator('#aba-uso')).toContainText('Falta um ajuste no banco');
  await expect(page.locator('#uso-numeros')).toBeVisible();
});
