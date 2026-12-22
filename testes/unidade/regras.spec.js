// Testes de UNIDADE: as regras de negócio (funções puras) rodando no navegador, sem login.
const { test, expect } = require('../apoio/fixtures');

test.beforeEach(async ({ page, banco }) => { await page.goto('/index.html'); await expect(page.locator('#login')).toBeVisible(); });
const roda = (page, fn, ...args) => page.evaluate(fn, ...args);

test.describe('Datas e idades', () => {
  test('idade conta o aniversário só a partir do dia', async ({ page }) => {
    const r = await roda(page, () => [
      idadeEm('2000-12-12', new Date(2026, 11, 11)), idadeEm('2000-12-12', new Date(2026, 11, 12)), idadeEm('2000-01-01', new Date(2026, 0, 1)),
      idadeEm(null, new Date()),
    ]);
    expect(r).toEqual([25, 26, 26, null]);
  });
  test('faixas Kids / Juniores / Adolescentes / Jovens nas idades-limite', async ({ page }) => {
    const r = await roda(page, () => [0, 8, 9, 11, 12, 17, 18, 29, 30, null].map(faixaDaIdade));
    expect(r).toEqual(['kids', 'kids', 'juniores', 'juniores', 'adolescentes', 'adolescentes', 'jovens', 'jovens', null, null]);
  });
  test('aniversário em 29/02 cai em 28/02 nos anos não bissextos', async ({ page }) => {
    const r = await roda(page, () => [bissexto(2024), bissexto(2026), bissexto(1900), bissexto(2000), isoDe(dataNoAno('2004-02-29', 2027)), isoDe(dataNoAno('2004-02-29', 2028))]);
    expect(r).toEqual([true, false, false, true, '2027-02-28', '2028-02-29']);
  });
  test('próxima data pula para o ano seguinte quando já passou', async ({ page }) => {
    const r = await roda(page, () => [isoDe(proximaData('1990-01-05', new Date(2026, 11, 12))), isoDe(proximaData('1990-12-12', new Date(2026, 11, 12))), isoDe(proximaData('1990-12-31', new Date(2026, 11, 12)))]);
    expect(r).toEqual(['2027-01-05', '2026-12-12', '2026-12-31']);
  });
  test('formatação de datas', async ({ page }) => {
    expect(await roda(page, () => [fmtIso('2026-03-05'), fmtIso(''), fmtData(new Date(2026, 2, 5))])).toEqual(['05/03/2026', '', '5 de março']);
  });
});

test.describe('WhatsApp', () => {
  test('número vira link do WhatsApp com 55 na frente', async ({ page }) => {
    const r = await roda(page, () => ['(41) 99999-0001', '41 3333-4444', '+55 41 99999-0001', '5541999990001', '99999-0001', '', null, 'abc'].map(telefoneWa));
    expect(r).toEqual(['5541999990001', '554133334444', '5541999990001', '5541999990001', '', '', '', '']);
  });
  test('número digitado com 0 antes do DDD (041...) também funciona', async ({ page }) => {
    const r = await roda(page, () => ['041 99999-0001', '(041) 3333-4444', '0 41 99999 0001'].map(telefoneWa));
    expect(r).toEqual(['5541999990001', '554133334444', '5541999990001']);
  });
  test('primeiro nome ignora espaços sobrando', async ({ page }) => {
    expect(await roda(page, () => [primeiroNome('  Maria   da Silva '), primeiroNome(''), primeiroNome(null)])).toEqual(['Maria', '', '']);
  });
});

test.describe('Segurança do texto na tela', () => {
  test('esc() neutraliza HTML (evita código malicioso em nomes)', async ({ page }) => {
    expect(await roda(page, () => esc('<img src=x onerror="alert(1)"> & \'oi\''))).toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;oi&#39;');
    expect(await roda(page, () => [esc(null), esc(undefined), esc(0)])).toEqual(['', '', '0']);
  });
});

test.describe('Importação de planilha', () => {
  test('nomes ficam com maiúsculas certas', async ({ page }) => {
    expect(await roda(page, () => [arrumaNome('JOÃO DA SILVA'), arrumaNome('  maria  DOS santos ')])).toEqual(['João da Silva', 'Maria dos Santos']);
  });
  test('datas em vários formatos viram AAAA-MM-DD', async ({ page }) => {
    const r = await roda(page, () => ['05/03/1990', '5/3/1990', '1990-03-05', '', 'abc'].map(dataIso));
    expect(r[0]).toBe('1990-03-05');
    expect(r[1]).toBe('1990-03-05');
    expect(r[2]).toBe('1990-03-05');
    expect(r[3] || '').toBe('');
    expect(r[4] || '').toBe('');
  });
  test('CSV com aspas, ponto e vírgula e quebra de linha', async ({ page }) => {
    const r = await roda(page, () => lerCsv('nome;telefone\n"Silva; João";41999990001\nMaria;41988887777\n'));
    expect(r[0]).toEqual(['nome', 'telefone']);
    expect(r[1]).toEqual(['Silva; João', '41999990001']);
    expect(r.filter((l) => l.some((c) => c)).length).toBe(3);
  });
});

test.describe('Pix', () => {
  // CRC16 calculado aqui no teste, de forma independente do app
  const crc = (t) => { let c = 0xffff; for (const ch of t) { c ^= ch.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return c.toString(16).toUpperCase().padStart(4, '0'); };
  test('código Pix copia e cola é válido (CRC e campos)', async ({ page }) => {
    const [sem, com] = await roda(page, () => [pixCopiaECola(), pixCopiaECola(30)]);
    for (const p of [sem, com]) {
      expect(p.startsWith('000201')).toBeTruthy();
      expect(p).toContain('br.gov.bcb.pix');
      expect(p).toContain('50959252000110');
      expect(p.slice(-4)).toBe(crc(p.slice(0, -4)));
    }
    expect(sem).not.toContain('5405');
    expect(com).toContain('540530.00');
  });
  test('nome e cidade respeitam o limite do Banco Central (25 e 15 letras, sem acento)', async ({ page }) => {
    const r = await roda(page, () => PIX_IGREJA);
    expect(r.nome.length).toBeLessThanOrEqual(25);
    expect(r.cidade.length).toBeLessThanOrEqual(15);
    expect(r.nome + r.cidade).toMatch(/^[A-Z0-9 ]+$/);
  });
});

test.describe('Valores das inscrições', () => {
  test('faixa de preço por número de pessoas', async ({ page }) => {
    expect(await roda(page, () => [1, 3, 4, 20].map((n) => eventoValor('jantar-2026', n)))).toEqual([30, 30, 50, 50]);
    expect(await roda(page, () => eventoValor('evento-sem-valor', 2))).toBeNull();
    expect(await roda(page, () => reais(30))).toBe('R$ 30,00');
  });
});

test.describe('Agenda', () => {
  test('hora sempre no mesmo formato', async ({ page }) => {
    expect(await roda(page, () => ['19:00', '19h', '19h30', '9h', '19:30', 'a definir', ''].map(agHora))).toEqual(['19h', '19h', '19h30', '9h', '19h30', 'a definir', '']);
  });
  test('culto fixo + evento com data + culto da escala, sem repetir o culto do dia', async ({ page }) => {
    const r = await roda(page, () => {
      const ini = new Date(2026, 11, 1); // terça, 1/12/2026
      const itens = [
        { tipo: 'fixo', titulo: 'Culto de Domingo', dia_semana: 0, hora: '19h', culto: true, ativo: true },
        { tipo: 'fixo', titulo: 'Oração (1ª quarta)', dia_semana: 3, semana_do_mes: 1, hora: '20h', ativo: true },
        { tipo: 'evento', titulo: 'Cantata', data: '2026-12-20', hora: '19h', culto: true, ativo: true },
        { tipo: 'evento', titulo: 'Desativado', data: '2026-12-10', ativo: false },
      ];
      const cultos = [{ data: '2026-12-13', hora: '19h', nome: 'Culto da Família' }];
      return expandirAgenda(itens, cultos, ini, 31).map((e) => agIso(e.data) + ' ' + e.titulo);
    });
    expect(r).toEqual(['2026-12-02 Oração (1ª quarta)', '2026-12-06 Culto de Domingo', '2026-12-13 Culto da Família', '2026-12-20 Cantata', '2026-12-27 Culto de Domingo']);
  });
});

test.describe('Escalas', () => {
  test('avisa pessoa em duas funções, culto seguido e dia indisponível', async ({ page }) => {
    const r = await roda(page, () => {
      es.vols = [{ id: 'v1', nome: 'Ana', dias: ['dom'] }, { id: 'v2', nome: 'Beto', dias: [] }];
      esIndexar();
      es.avisos = {};
      es.cultos = [
        { id: 'c1', date: '2026-12-06', funcoes: ['recepcao', 'palco'], assign: { recepcao: ['Beto'], palco: ['Beto'] } }, // domingo
        { id: 'c2', date: '2026-12-08', funcoes: ['recepcao', 'palco'], assign: { recepcao: ['Ana', 'Beto'], palco: [] } }, // terça
      ];
      const A = esAnalisar();
      return { c1: A.c1.avisos.map((a) => a.text), c2: A.c2.avisos.map((a) => a.text), vazias: A.c2.vazias, sit: esSituacao(es.cultos[1], A).t };
    });
    expect(r.c1.join(' | ')).toContain('duas funções');
    expect(r.c2.join(' | ')).toContain('Beto também serviu no culto anterior');
    expect(r.c2.join(' | ')).toContain('Ana não está disponível terça');
    expect(r.vazias).toEqual(['Apoio de Palco']);
    expect(r.sit).toBe('bad');
  });
  test('dia par/ímpar do mês', async ({ page }) => {
    expect(await roda(page, () => [esParidadeOk({ paridade: 'par' }, '2026-12-06'), esParidadeOk({ paridade: 'par' }, '2026-12-07'), esParidadeOk({ paridade: 'impar' }, '2026-12-07'), esParidadeOk({}, '2026-12-07')])).toEqual([true, false, true, true]);
  });
});

test.describe('Frequenta a igreja desde', () => {
  test('aceita data completa, mês e ano ou só o ano, e recusa o que não existe', async ({ page }) => {
    const r = await roda(page, () => [['12', '03', '2022'], ['', '03', '2022'], ['', '', '2022'], ['', '', ''], ['5', '', '2022'], ['5', '03', ''], ['31', '02', '2022'], ['', '', '2999']]
      .map(([d, m, a]) => { const x = freqMontar(d, m, a, '1990-06-10'); return x.erro ? 'erro' : x.valor; }));
    expect(r).toEqual(['2022-03-12', '2022-03', '2022', null, 'erro', 'erro', 'erro', 'erro']);
    expect(await roda(page, () => ['2022-03-12', '2022-03', '2022'].map(freqTexto))).toEqual(['12/03/2022', 'março de 2022', '2022']);
  });
  test('não aceita antes da fundação da igreja (21/06/2021) nem antes do nascimento', async ({ page }) => {
    const r = await roda(page, () => [['20', '06', '2021', ''], ['21', '06', '2021', ''], ['', '05', '2021', ''], ['', '06', '2021', ''], ['', '', '2021', ''], ['', '', '2015', ''], ['', '', '2022', '2023-01-01']]
      .map(([d, m, a, n]) => { const x = freqMontar(d, m, a, n); return x.erro ? 'erro' : x.valor; }));
    expect(r).toEqual(['erro', '2021-06-21', 'erro', '2021-06', '2021', 'erro', 'erro']);
  });
});

test.describe('Tesouraria', () => {
  test('troca de mês atravessa o ano', async ({ page }) => {
    expect(await roda(page, () => [tsMudaMes('2026-12', 1), tsMudaMes('2026-01', -1), tsFimMes('2026-12'), tsData('2026-03-05')])).toEqual(['2027-01', '2025-12', '2027-01-01', '05/03/2026']);
  });
  test('sugere o membro do dízimo pelo nome no extrato', async ({ page }) => {
    const r = await roda(page, () => {
      estado.membros = [{ id: '1', nome: 'Maria Aparecida Souza' }, { id: '2', nome: 'Maria Feijó' }, { id: '3', nome: 'João Souza' }];
      return [tsSugerirMembro('Pix recebido - Maria Feijó')?.id, tsSugerirMembro('Dízimo Maria Aparecida')?.id, tsSugerirMembro('Pix recebido - Maria')?.id ?? null];
    });
    expect(r).toEqual(['2', '1', null]);
  });
});

test.describe('Versículo do dia: reserva de 366 (um por dia do calendário)', () => {
  test('lista completa, sem repetir, com referência', async ({ page }) => {
    await page.addScriptTag({ url: '/versiculo.js' });
    const r = await roda(page, () => ({
      n: VERSICULOS_RESERVA.length,
      unicos: new Set(VERSICULOS_RESERVA.map((v) => v[1])).size,
      ruins: VERSICULOS_RESERVA.filter(([t, ref]) => !t || t.length > 450 || !/^[1-3]? ?\S+ \d+:\d+(-\d+)?$/.test(ref)).map((v) => v[1]),
      natal: VERSICULOS_RESERVA[359][1], anoNovo: VERSICULOS_RESERVA[0][1],
    }));
    expect(r).toEqual({ n: 366, unicos: 366, ruins: [], natal: 'Lucas 2:10-11', anoNovo: 'Lamentações 3:22-23' });
  });
  for (const [dia, ref] of [['2026-12-25T12:00:00', 'Lucas 2:10-11'], ['2027-01-01T08:00:00', 'Lamentações 3:22-23'], ['2028-02-29T08:00:00', 'Deuteronômio 6:6-7'], ['2027-03-01T08:00:00', 'Isaías 53:5']]) {
    test(`sem internet, ${dia.slice(0, 10)} mostra ${ref}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(dia));
      await page.route('**/api/versiculo', (rota) => rota.fulfill({ status: 502, body: '{}' }));
      await page.evaluate(() => { localStorage.removeItem('versiculo_dia'); const d = document.createElement('div'); d.id = 'versiculo'; document.body.prepend(d); });
      await page.addScriptTag({ url: '/versiculo.js' });
      await expect(page.locator('#versiculo')).toContainText(ref);
    });
  }
});
