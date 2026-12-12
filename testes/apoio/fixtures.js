// Peças comuns dos testes: banco simulado ligado à página, login por perfil e
// verificação automática de erros no console (todo teste falha se a página der erro de JavaScript).
const base = require('@playwright/test');
const { BancoFalso } = require('./banco-falso');

const CHAVE_SESSAO = 'sb-kucctooazibqfzlmqsws-auth-token';
// Mensagens do navegador que não são erro do app (recursos bloqueados de propósito no teste)
const IGNORAR = [/Failed to load resource/i, /net::ERR_/i, /favicon/i];

const test = base.test.extend({
  // Sempre ligado (auto): nenhum teste daqui consegue falar com o banco real, mesmo que esqueça de pedir o "banco"
  banco: [async ({ page }, use) => {
    const banco = new BancoFalso();
    await banco.ligar(page);
    // window.open (WhatsApp, impressão) não abre nada: só anota o endereço para o teste conferir
    await page.addInitScript(() => {
      window.__abertos = [];
      window.open = (url) => { window.__abertos.push(String(url)); return { document: { write() {}, close() {} }, focus() {}, print() {}, close() {} }; };
      window.print = () => { window.__impresso = true; };
    });
    await use(banco);
  }, { auto: true }],
  errosDaPagina: [async ({ page }, use, info) => {
    const erros = [];
    page.on('pageerror', (e) => erros.push('Erro de JavaScript: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !IGNORAR.some((r) => r.test(m.text()))) erros.push('Console: ' + m.text()); });
    await use(erros);
    if (!info.annotations.some((a) => a.type === 'erros-esperados')) base.expect(erros, 'a página não pode ter erros de JavaScript').toEqual([]);
  }, { auto: true }],
  // Abre a página já logado com o perfil (sem passar pela tela de login)
  entrarComo: async ({ page, banco }, use) => {
    await use(async (email) => {
      const sessao = banco.sessao(email);
      await page.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, [CHAVE_SESSAO, JSON.stringify(sessao)]);
    });
  },
});

// Lista dos endereços que o app mandou abrir (ex.: links do WhatsApp)
async function abertos(page) { return page.evaluate(() => window.__abertos); }

module.exports = { test, expect: base.expect, abertos, CHAVE_SESSAO };
