// Configuração dos testes automáticos. Veja testes/README.md para rodar.
const { defineConfig, devices } = require('@playwright/test');
process.env.TZ = 'America/Sao_Paulo';
const PORTA = 4173;

const comum = { baseURL: `http://localhost:${PORTA}`, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', trace: 'off', serviceWorkers: 'block' };

module.exports = defineConfig({
  testDir: '.',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: comum,
  webServer: { command: `node apoio/servidor.js`, url: `http://localhost:${PORTA}/index.html`, reuseExistingServer: !process.env.CI, env: { PORTA: String(PORTA) } },
  projects: [
    { name: 'unidade', testDir: './unidade', use: { ...devices['Desktop Chrome'], ...comum } },
    { name: 'integracao', testDir: './integracao', use: { ...devices['Desktop Chrome'], ...comum } },
    { name: 'e2e', testDir: './e2e', use: { ...devices['Desktop Chrome'], ...comum } },
    { name: 'celular', testDir: './e2e', grep: /@celular/, use: { ...devices['Pixel 7'], ...comum } },
    ...(process.env.BANCO_REAL ? [{ name: 'banco-real', testDir: './banco-real', use: comum }] : []),
  ],
});
