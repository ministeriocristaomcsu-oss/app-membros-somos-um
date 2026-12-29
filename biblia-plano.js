// 29/12/2026 · A Bíblia em um ano (pedido do pastor): de Gênesis a Apocalipse em 365 dias, na ordem da Bíblia.
// Só os dados e as contas do plano. Quem usa: biblia-ano.js (Minha Somos Um) e plano-biblia.html (folha para imprimir).
// 1.189 capítulos, sempre inteiros. A divisão equilibra o tamanho do texto (não a quantidade de capítulos) e evita partir livros.
const BP_ANO = 2027;
const BP_LIVROS = [['Gênesis', 50], ['Êxodo', 40], ['Levítico', 27], ['Números', 36], ['Deuteronômio', 34], ['Josué', 24], ['Juízes', 21], ['Rute', 4], ['1 Samuel', 31], ['2 Samuel', 24],
  ['1 Reis', 22], ['2 Reis', 25], ['1 Crônicas', 29], ['2 Crônicas', 36], ['Esdras', 10], ['Neemias', 13], ['Ester', 10], ['Jó', 42], ['Salmos', 150], ['Provérbios', 31], ['Eclesiastes', 12],
  ['Cântico dos Cânticos', 8], ['Isaías', 66], ['Jeremias', 52], ['Lamentações', 5], ['Ezequiel', 48], ['Daniel', 12], ['Oseias', 14], ['Joel', 3], ['Amós', 9], ['Obadias', 1], ['Jonas', 4],
  ['Miqueias', 7], ['Naum', 3], ['Habacuque', 3], ['Sofonias', 3], ['Ageu', 2], ['Zacarias', 14], ['Malaquias', 4],
  ['Mateus', 28], ['Marcos', 16], ['Lucas', 24], ['João', 21], ['Atos', 28], ['Romanos', 16], ['1 Coríntios', 16], ['2 Coríntios', 13], ['Gálatas', 6], ['Efésios', 6], ['Filipenses', 4],
  ['Colossenses', 4], ['1 Tessalonicenses', 5], ['2 Tessalonicenses', 3], ['1 Timóteo', 6], ['2 Timóteo', 4], ['Tito', 3], ['Filemom', 1], ['Hebreus', 13], ['Tiago', 5], ['1 Pedro', 5],
  ['2 Pedro', 3], ['1 João', 5], ['2 João', 1], ['3 João', 1], ['Judas', 1], ['Apocalipse', 22]];
// Quantos capítulos em cada um dos 365 dias (um caractere por dia; a = 10 ... f = 15)
const BP_DIAS = '344534223232322333333333332333242232233222222133233333242233334341334323343233223332424332223334234323232232122222223232322233232333433342344332322224334322234355567455a88757996649794a1f79554544444483434644343334344433233334233223333322234343232233333232322233455354543333264444233233222232222232222223322232222232332223223223233343443325443333445364444235535345544';
// Lista de 365: { n (1 a 365), dia ('2027-01-01'), ref ('Gênesis 1-3'), caps }
const BP_PLANO = (() => {
  const caps = BP_LIVROS.flatMap(([l, q]) => Array.from({ length: q }, (_, i) => [l, i + 1, q]));
  let k = 0;
  return [...BP_DIAS].map((c, i) => {
    const q = parseInt(c, 16), partes = [];
    caps.slice(k, k += q).forEach(([l, n, total]) => { const u = partes.at(-1); if (u && u.l === l) u.ate = n; else partes.push({ l, de: n, ate: n, total }); });
    const d = new Date(BP_ANO, 0, 1 + i);
    return { n: i + 1, caps: q, dia: `${BP_ANO}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      ref: partes.map((p) => (p.total === 1 ? p.l : `${p.l} ${p.de}${p.ate > p.de ? '-' + p.ate : ''}`)).join('; ') };
  });
})();
const bpLink = (ref) => `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}&version=NVI-PT`;
