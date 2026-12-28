// Verificação em duas etapas dos administradores: ligar, entrar com o código, perder o celular, trocar a senha.
const { test, expect } = require('../apoio/fixtures');
const ADMIN = 'admin@teste.invalid', SECRETARIA = 'secretaria@teste.invalid';
const ligar = (banco, email, emergencia) => { banco.fatores[email] = [{ id: 'fa000000-0000-4000-8000-000000000001', factor_type: 'totp', status: 'verified', friendly_name: 'Celular' }]; if (emergencia) banco.emergencia[email] = emergencia; };
const entrar = async (page, email = ADMIN) => { await page.goto('/index.html'); await page.fill('#lg-email', email); await page.fill('#lg-senha', 'senha-teste'); await page.click('#lg-entrar'); };
const codigo = async (page, c = '123456') => { await page.fill('#de-codigo', c); await page.click('#de-ok'); };
const membrosVisiveis = (page) => page.evaluate(async () => (await sb.from('membros').select('id')).data.length);

test('com a chave desligada, ninguém é interrompido', async ({ page }) => {
  await entrar(page);
  await expect(page.locator('#app')).toBeVisible();
  await expect(page.locator('#duas-etapas')).toBeHidden();
});

test('SQL ainda não rodado: o app abre como antes', async ({ page, banco }) => {
  banco.falhas.push({ quando: (r) => r.caminho.includes('duas_etapas_'), status: 404, corpo: { code: 'PGRST202', message: 'not found' } });
  await entrar(page);
  await expect(page.locator('#app')).toBeVisible();
  await page.evaluate(() => mostrarAba('mensagens'));
  await expect(page.locator('#acessos .linha').first()).toBeVisible();
  await expect(page.locator('#de-cartao')).toBeEmpty();
});

test('chave ligada: administrador liga a proteção, guarda o código e entra @celular', async ({ page, banco }) => {
  banco.exigirEtapas = true;
  await entrar(page);
  await expect(page.locator('#duas-etapas')).toContainText('Proteger o seu acesso');
  await expect(page.locator('#app')).toBeHidden();
  await expect(page.locator('#de-voltar')).toHaveCount(0); // não dá para pular
  expect(await membrosVisiveis(page)).toBe(0); // e o banco não entrega nada
  await expect.poll(() => page.locator('.de-qr').evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
  await codigo(page, '12'); await expect(page.locator('#de-erro')).toContainText('6 números');
  await codigo(page, '999999'); await expect(page.locator('#de-erro')).toContainText('não deu certo');
  await codigo(page, '123 456');
  await expect(page.locator('#de-emergencia')).toHaveText(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);
  await expect(page.locator('#de-seguir')).toBeDisabled();
  await page.check('#de-guardei'); await page.click('#de-seguir');
  await expect(page.locator('#app')).toBeVisible();
  expect(await membrosVisiveis(page)).toBeGreaterThan(0);
  await page.reload(); // o aparelho fica lembrado
  await expect(page.locator('#app')).toBeVisible();
});

test('secretária não precisa das duas etapas', async ({ page, banco }) => {
  banco.exigirEtapas = true;
  await entrar(page, SECRETARIA);
  await expect(page.locator('#app')).toBeVisible();
});

test('já ligada: senha certa sem o código não abre nada; com o código, abre @celular', async ({ page, banco }) => {
  ligar(banco, ADMIN);
  await entrar(page);
  await expect(page.locator('#duas-etapas')).toContainText('Digite o código do celular');
  expect(await membrosVisiveis(page)).toBe(0);
  await codigo(page, '000000'); await expect(page.locator('#de-erro')).toBeVisible();
  await codigo(page);
  await expect(page.locator('#app')).toBeVisible();
  await page.click('#sair'); await expect(page.locator('#login')).toBeVisible(); await expect(page.locator('#duas-etapas')).toBeHidden();
});

test('sair na tela do código volta para o login', async ({ page, banco }) => {
  ligar(banco, ADMIN);
  await entrar(page);
  await expect(page.locator('#de-codigo')).toBeVisible();
  await page.click('#sair');
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('#duas-etapas')).toBeHidden();
});

test('perdeu o celular: código de emergência vale uma vez e pede o celular novo', async ({ page, banco }) => {
  banco.exigirEtapas = true; ligar(banco, ADMIN, 'WXYZ-2345-WXYZ-6789');
  await entrar(page);
  await page.click('#de-perdi');
  await page.fill('#de-emerg', 'AAAA-AAAA-AAAA-AAAA'); await page.click('#de-ok');
  await expect(page.locator('#de-erro')).toContainText('não confere');
  await page.fill('#de-emerg', 'wxyz 2345 wxyz 6789'); await page.click('#de-ok');
  await expect(page.locator('#duas-etapas')).toContainText('Proteger o seu acesso');
  expect(banco.emergencia[ADMIN]).toBeUndefined();
  await codigo(page);
  await page.check('#de-guardei'); await page.click('#de-seguir');
  await expect(page.locator('#app')).toBeVisible();
  expect(banco.fatores[ADMIN]).toHaveLength(1);
});

test('esqueci a senha: quem tem a proteção confirma o código antes de trocar', async ({ page, banco }) => {
  ligar(banco, ADMIN);
  const s = banco.sessao(ADMIN);
  await page.goto(`/index.html#access_token=${s.access_token}&expires_in=3600&expires_at=${s.expires_at}&refresh_token=${s.refresh_token}&token_type=bearer&type=recovery`);
  await expect(page.locator('#de-codigo')).toBeVisible();
  await expect(page.locator('#lg-senha')).toBeHidden();
  await codigo(page);
  await expect(page.locator('#lg-titulo')).toHaveText('Nova senha');
  await page.fill('#lg-senha', 'uma senha boa'); await page.fill('#lg-senha2', 'uma senha boa'); await page.click('#lg-entrar');
  await expect(page.locator('#app')).toBeVisible();
});

test('Ajustes: ligar por vontade própria, desistir no meio e trocar de celular', async ({ page, banco }) => {
  await entrar(page); await expect(page.locator('#app')).toBeVisible();
  await page.evaluate(() => mostrarAba('mensagens'));
  await page.click('#de-ligar'); await page.click('#de-voltar');
  await expect(page.locator('#de-ligar')).toBeVisible();
  expect(banco.fatores[ADMIN]).toHaveLength(0);
  await page.click('#de-ligar'); await codigo(page); await page.check('#de-guardei'); await page.click('#de-seguir');
  await expect(page.locator('#de-cartao')).toContainText('Ligada no seu acesso');
  const antigo = banco.fatores[ADMIN][0].id;
  await page.click('#de-trocar'); await codigo(page); await page.check('#de-guardei'); await page.click('#de-seguir');
  await expect(page.locator('#de-trocar')).toBeVisible();
  expect(banco.fatores[ADMIN]).toHaveLength(1);
  expect(banco.fatores[ADMIN][0].id).not.toBe(antigo);
});

test('Acessos: mostra quem ligou e socorre quem perdeu o celular', async ({ page, banco }) => {
  banco.t.usuarios_autorizados.push({ email: 'pastor@teste.invalid', nome: 'Pastor Teste', administrador: true, tesoureiro: false, midia: false });
  ligar(banco, ADMIN); ligar(banco, 'pastor@teste.invalid');
  await entrar(page); await codigo(page); await expect(page.locator('#app')).toBeVisible();
  await page.evaluate(() => mostrarAba('mensagens'));
  const linha = page.locator('#acessos .linha', { hasText: 'Pastor Teste' });
  await expect(linha).toContainText('Duas etapas ligada');
  await expect(page.locator('#acessos .linha', { hasText: 'Admin Teste' }).getByText('Perdeu o celular')).toHaveCount(0);
  page.on('dialog', (d) => d.accept());
  await linha.getByText('Perdeu o celular').click();
  await expect(linha).toContainText('Falta ligar');
  expect(banco.fatores['pastor@teste.invalid']).toBeUndefined();
});

for (const pagina of ['listagem.html', 'patrimonio.html', 'certificado.html', 'lider.html'])
  test(`${pagina} sem o código manda passar pela entrada do app`, async ({ page, banco, entrarComo }) => {
    ligar(banco, ADMIN); await entrarComo(ADMIN);
    await page.goto('/' + pagina);
    await expect(page.getByText(/Entre no app primeiro|Entre com o seu e-mail e senha/).first()).toBeVisible();
  });
