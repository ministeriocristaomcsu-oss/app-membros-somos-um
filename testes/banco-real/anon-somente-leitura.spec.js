// Teste contra o banco REAL, só de LEITURA (não grava nada): confere que alguém de fora,
// usando a chave pública que está no site, não consegue ler nenhum dado dos membros.
// Roda só quando pedido: npm run banco-real
const { test, expect } = require('@playwright/test');

const URL_BANCO = 'https://kucctooazibqfzlmqsws.supabase.co';
const CHAVE_PUBLICA = 'sb_publishable_4yxH3tJotLPLK3LDiYb01A_7dsS2xpn'; // a mesma que está no index.html (é pública por natureza)
const cab = { apikey: CHAVE_PUBLICA, Authorization: `Bearer ${CHAVE_PUBLICA}`, 'Content-Type': 'application/json' };

const PRIVADAS = ['membros', 'membros_documentos', 'atualizacoes_cadastrais', 'atualizacoes_documentos', 'visitantes', 'visitantes_contatos', 'pedidos_oracao',
  'tesouraria_lancamentos', 'tesouraria_contas_fixas', 'usuarios_autorizados', 'resumo_destinatarios', 'resumos_enviados', 'agenda', 'transmissoes', 'atividades', 'presencas',
  'celula_membros', 'celula_relatorios', 'certificados', 'inscricoes_evento', 'comprovantes_evento', 'config_mensagens', 'mensagens_enviadas', 'cultos',
  'voluntarios', 'avisos', 'envios', 'ausencias_contatos', 'presencas_resumo', 'ultima_presenca', 'patrimonio', 'termos_doacao', 'termos_doacao_documentos', 'minha_uso', 'cartas_proposito', 'propositos', 'biblia_marcas'];

for (const tabela of PRIVADAS) {
  test(`público não lê ${tabela}`, async ({ request }) => {
    const r = await request.get(`${URL_BANCO}/rest/v1/${tabela}?select=*&limit=1`, { headers: cab });
    const corpo = await r.json();
    if (r.ok()) expect(corpo, `${tabela} devolveu dados para quem não tem login`).toEqual([]);
    else expect([401, 403, 404]).toContain(r.status());
  });
}

test('público lê só a lista de eventos com inscrição (é de propósito)', async ({ request }) => {
  const r = await request.get(`${URL_BANCO}/rest/v1/eventos_inscricao?select=codigo,titulo&limit=1`, { headers: cab });
  expect(r.ok()).toBeTruthy();
});

test('link pessoal inventado não devolve ninguém', async ({ request }) => {
  const r = await request.post(`${URL_BANCO}/rest/v1/rpc/minha_somos_um`, { headers: cab, data: { p_token: '00000000-0000-4000-8000-000000000000' } });
  expect(r.ok()).toBeTruthy();
  expect(await r.json()).toBeNull();
});

test('presença com QR inexistente não revela nomes', async ({ request }) => {
  const r = await request.post(`${URL_BANCO}/rest/v1/rpc/presenca_familia`, { headers: cab, data: { p_codigo: 'nao-existe-qa', p_telefone: '41999999999' } });
  expect(await r.json()).toEqual([]);
});

for (const fn of ['usuario_autorizado', 'usuario_administrador', 'usuario_tesoureiro', 'usuario_midia']) {
  test(`público não chama a função interna ${fn}`, async ({ request }) => {
    const r = await request.post(`${URL_BANCO}/rest/v1/rpc/${fn}`, { headers: cab, data: {} });
    expect(r.ok()).toBeFalsy();
  });
}

test('fotos dos membros não abrem sem login', async ({ request }) => {
  const r = await request.post(`${URL_BANCO}/storage/v1/object/list/fotos-membros`, { headers: cab, data: { prefix: '', limit: 5 } });
  const corpo = await r.json().catch(() => []);
  expect(Array.isArray(corpo) ? corpo.length : 0).toBe(0);
});

// O e-mail das 7h (Edge Function) NÃO é testado aqui de propósito: chamar a função poderia mandar e-mails de verdade.
