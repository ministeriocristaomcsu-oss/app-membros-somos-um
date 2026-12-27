// Testes de INTEGRAÇÃO: app (index.html) + login + banco simulado com as mesmas regras de permissão do banco real.
// Confere o que cada perfil vê e consegue fazer, e como o app reage a erros (sem internet, sessão vencida).
const { test, expect } = require('../apoio/fixtures');
const { ID } = require('../apoio/dados');

const ABAS = ['hoje', 'proximos', 'membros', 'kids', 'visitantes', 'presenca', 'painel', 'jornada', 'oracao', 'inscricoes', 'pedidos', 'agenda', 'certificados', 'escalas', 'mensagens', 'celulas', 'patrimonio', 'uso'];
const abrirApp = async (page) => { await page.goto('/index.html'); await expect(page.locator('#app')).toBeVisible(); await expect(page.locator('#aba-hoje')).not.toBeEmpty(); };
const pediu = (banco, tabela) => banco.chamadas.some((c) => c.caminho === '/rest/v1/' + tabela && c.metodo === 'GET');

test.describe('Tela de login', () => {
  test('membro que cai aqui acha o caminho da Minha Somos Um @celular', async ({ page }) => {
    await page.goto('/index.html');
    await page.click('#lg-membro a');
    await expect(page).toHaveURL(/\/eu(\.html)?$/);
    await expect(page.locator('#tel')).toBeVisible();
  });
  test('senha errada mostra aviso e não entra @celular', async ({ page }) => {
    await page.goto('/index.html');
    await page.fill('#lg-email', 'admin@teste.invalid');
    await page.fill('#lg-senha', 'errada');
    await page.click('#lg-entrar');
    await expect(page.locator('#lg-erro')).toContainText('confira o e-mail e a senha');
    await expect(page.locator('#app')).toBeHidden();
  });
  test('e-mail ainda não confirmado tem aviso próprio', async ({ page }) => {
    await page.goto('/index.html');
    await page.fill('#lg-email', 'semconfirmar@teste.invalid');
    await page.fill('#lg-senha', 'senha-teste');
    await page.click('#lg-entrar');
    await expect(page.locator('#lg-erro')).toContainText('Falta confirmar o seu e-mail');
  });
  test('entra com e-mail (com maiúsculas e espaços) e senha certos @celular', async ({ page }) => {
    await page.goto('/index.html');
    await page.fill('#lg-email', '  Admin@Teste.Invalid ');
    await page.fill('#lg-senha', 'senha-teste');
    await page.press('#lg-senha', 'Enter');
    await expect(page.locator('#app')).toBeVisible();
  });
  test('primeiro acesso: manda o link sem pedir senha e só cria a senha na volta', async ({ page, banco }) => {
    await page.goto('/index.html');
    await page.click('[data-modo=criar]');
    await expect(page.locator('#lg-senha')).toBeHidden();
    await page.fill('#lg-email', 'secretaria@teste.invalid');
    await page.click('#lg-entrar');
    await expect(page.locator('#lg-ok')).toContainText('escolha a sua senha');
    expect(banco.emailsEnviados).toEqual([{ tipo: 'primeiro-acesso', para: 'secretaria@teste.invalid' }]);
    const s = banco.sessao('secretaria@teste.invalid');
    await page.goto('about:blank');
    await page.goto(`/index.html#access_token=${s.access_token}&expires_in=3600&expires_at=${s.expires_at}&refresh_token=${s.refresh_token}&token_type=bearer&type=signup`);
    await expect(page.locator('#lg-titulo')).toHaveText('Nova senha');
    await expect(page.locator('#app')).toBeHidden();
    await page.fill('#lg-senha', '123456789'); await page.fill('#lg-senha2', '123456789'); await page.click('#lg-entrar');
    await expect(page.locator('#lg-erro')).toContainText('pelo menos 10');
    await page.fill('#lg-senha', 'uma senha boa'); await page.fill('#lg-senha2', 'outra senha'); await page.click('#lg-entrar');
    await expect(page.locator('#lg-erro')).toContainText('diferentes');
    await page.fill('#lg-senha2', 'uma senha boa'); await page.click('#lg-entrar');
    await expect(page.locator('#app')).toBeVisible();
  });
  test('esqueci a senha manda o link', async ({ page, banco }) => {
    await page.goto('/index.html');
    await page.click('[data-modo=esqueci]');
    await page.fill('#lg-email', 'secretaria@teste.invalid');
    await page.click('#lg-entrar');
    await expect(page.locator('#lg-ok')).toContainText('link');
    expect(banco.emailsEnviados[0]).toEqual({ tipo: 'senha', para: 'secretaria@teste.invalid' });
  });
});

test.describe('Permissões por perfil', () => {
  test('quem criou senha mas não foi liberado não vê nada', async ({ page, banco, entrarComo }) => {
    await entrarComo('estranho@teste.invalid');
    await page.goto('/index.html');
    await expect(page.locator('#sem-acesso')).toBeVisible();
    await expect(page.locator('#sem-acesso-email')).toHaveText('estranho@teste.invalid');
    await expect(page.locator('#app')).toBeHidden();
    // Mesmo pedindo direto ao banco (como faria alguém mal-intencionado), não vem nenhum membro
    const r = await page.evaluate(async () => (await sb.from('membros').select('*')).data.length);
    expect(r).toBe(0);
  });
  test('mídia só vê a Agenda (mesmo tentando abrir outra aba)', async ({ page, banco, entrarComo }) => {
    await entrarComo('midia@teste.invalid');
    await page.goto('/index.html#membros');
    await expect(page.locator('#aba-agenda')).toBeVisible();
    await expect(page.locator('nav')).toBeHidden();
    await page.evaluate(() => mostrarAba('membros'));
    await expect(page.locator('#aba-agenda')).toBeVisible();
    await expect(page.locator('#aba-membros')).toBeHidden();
    expect(pediu(banco, 'membros')).toBe(false);
    const r = await page.evaluate(async () => [(await sb.from('membros').select('*')).data.length, (await sb.from('agenda').select('*')).data.length]);
    expect(r[0]).toBe(0);
    expect(r[1]).toBeGreaterThan(0);
  });
  test('líder de célula vai para a página da célula dele', async ({ page, entrarComo }) => {
    await entrarComo('lider@teste.invalid');
    await page.goto('/index.html');
    await expect(page).toHaveURL(/lider\.html/);
    await expect(page.locator('body')).toContainText('Célula Teste');
    await expect(page.locator('body')).not.toContainText('Outra Célula Teste');
    await expect(page.locator('body')).toContainText('Lucas');
    await expect(page.locator('body')).not.toContainText('Carlos'); // membro de outra célula
  });
  test('secretária: sem Tesouraria, sem CPF e sem controle de acessos', async ({ page, banco, entrarComo }) => {
    await entrarComo('secretaria@teste.invalid');
    await abrirApp(page);
    await expect(page.locator('#nav-tesouraria')).toBeHidden();
    expect(pediu(banco, 'membros_documentos')).toBe(false);
    await page.evaluate(() => mostrarAba('mensagens'));
    await expect(page.locator('[data-tesoureiro]')).toHaveCount(0);
    await expect(page.locator('[data-remover-acesso]')).toHaveCount(0);
    const r = await page.evaluate(async () => {
      const a = await sb.from('usuarios_autorizados').insert({ email: 'intruso@teste.invalid', administrador: true });
      const b = await sb.from('tesouraria_lancamentos').select('*');
      return [a.error?.code, b.data.length];
    });
    expect(r).toEqual(['42501', 0]);
  });
  test('tesoureiro vê a Tesouraria com os lançamentos do mês', async ({ page, entrarComo }) => {
    await entrarComo('tesoureiro@teste.invalid');
    await abrirApp(page);
    await expect(page.locator('#nav-tesouraria')).toBeVisible();
    await page.click('#nav-tesouraria');
    await expect(page.locator('#aba-tesouraria')).toContainText('Dízimo João Teste');
    await expect(page.locator('#aba-tesouraria')).toContainText('Conta de luz');
  });
  test('administrador libera acesso para outra pessoa', async ({ page, banco, entrarComo }) => {
    await entrarComo('admin@teste.invalid');
    await abrirApp(page);
    await expect(page.locator('#nav-tesouraria')).toBeHidden(); // admin não é tesoureiro
    await page.evaluate(() => mostrarAba('mensagens'));
    await page.fill('#ac-email', 'Nova.Pessoa@Teste.Invalid');
    await page.fill('#ac-nome', 'Nova Pessoa');
    await page.click('#ac-incluir');
    await expect(page.locator('#aba-mensagens')).toContainText('nova.pessoa@teste.invalid');
    expect(banco.t.usuarios_autorizados.find((u) => u.email === 'nova.pessoa@teste.invalid')).toMatchObject({ administrador: false, midia: false });
  });
  test('administrador vê CPF (tabela separada só de administradores)', async ({ page, banco, entrarComo }) => {
    await entrarComo('admin@teste.invalid');
    await abrirApp(page);
    expect(pediu(banco, 'membros_documentos')).toBe(true);
  });
});

test.describe('Todas as abas abrem sem erro', () => {
  for (const email of ['admin@teste.invalid', 'secretaria@teste.invalid']) {
    test(`todas as abas como ${email.split('@')[0]} @celular`, async ({ page, entrarComo }) => {
      await entrarComo(email);
      await abrirApp(page);
      for (const aba of ABAS) {
        await page.evaluate((a) => mostrarAba(a), aba);
        await expect(page.locator('#aba-' + aba)).toBeVisible();
        await expect(page.locator('#aba-' + aba)).not.toBeEmpty();
      }
    });
  }
});

test.describe('Desempenho e erros de conexão', () => {
  test('abrir o app carrega os membros uma vez só', async ({ page, banco, entrarComo }) => {
    await entrarComo('secretaria@teste.invalid');
    await abrirApp(page);
    await page.waitForTimeout(800);
    expect(banco.gravacoes('membros', 'GET').length).toBe(1);
  });
  test('sem internet ao conferir o acesso: não diz que a pessoa não foi liberada @celular', async ({ page, banco, entrarComo }) => {
    test.info().annotations.push({ type: 'erros-esperados' });
    await entrarComo('secretaria@teste.invalid');
    banco.falhas.push({ quando: (r) => r.caminho === '/rest/v1/usuarios_autorizados', abortar: true });
    await page.goto('/index.html');
    await expect(page.locator('#sem-conexao')).toBeVisible();
    await expect(page.locator('#sem-acesso')).toBeHidden();
    banco.falhas.length = 0;
    await page.click('#sem-conexao-tentar');
    await expect(page.locator('#app')).toBeVisible();
    await expect(page.locator('#sem-conexao')).toBeHidden();
  });
  test('sem internet ao abrir: mostra aviso de erro', async ({ page, banco, entrarComo }) => {
    test.info().annotations.push({ type: 'erros-esperados' });
    await entrarComo('secretaria@teste.invalid');
    banco.falhas.push({ quando: (r) => r.caminho === '/rest/v1/membros', abortar: true });
    await page.goto('/index.html');
    await expect(page.locator('#toast')).toContainText('Erro ao carregar');
  });
  test('erro do servidor ao salvar membro: avisa e não perde o formulário', async ({ page, banco, entrarComo }) => {
    await entrarComo('secretaria@teste.invalid');
    await abrirApp(page);
    await page.evaluate((id) => abrirForm(id), ID.carlos);
    banco.falhas.push({ quando: (r) => r.caminho === '/rest/v1/membros' && r.metodo === 'PATCH', status: 500, corpo: { code: 'XX000', message: 'erro simulado' } });
    await page.locator('#aba-form button', { hasText: /Salvar/ }).first().click();
    await expect(page.locator('#toast')).toContainText(/erro|não/i);
    await expect(page.locator('#aba-form')).toBeVisible();
  });
  test('sessão vencida: volta para a tela de login', async ({ page, banco, entrarComo }) => {
    await entrarComo('secretaria@teste.invalid');
    await abrirApp(page);
    banco.sessaoExpirada = true;
    await page.evaluate(() => sb.auth.signOut().catch(() => {}));
    await expect(page.locator('#login')).toBeVisible();
    await expect(page.locator('#app')).toBeHidden();
  });
});

test.describe('Proteção contra código malicioso nos dados', () => {
  test('nome com HTML aparece como texto, não vira código', async ({ page, entrarComo }) => {
    await entrarComo('secretaria@teste.invalid');
    await abrirApp(page);
    await page.evaluate(() => mostrarAba('membros'));
    await expect(page.locator('#aba-membros')).toContainText('Beatriz <b>Teste</b> Alves');
    await expect(page.locator('#aba-membros b', { hasText: /^Teste$/ })).toHaveCount(0);
    await page.evaluate((id) => abrirForm(id), ID.beatriz);
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
  });
});
