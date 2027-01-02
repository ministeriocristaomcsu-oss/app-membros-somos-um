// 29/12/2026 · "A Bíblia em um ano" na Minha Somos Um. Aparece sozinha de 01/01/2027 a 31/01/2028 (janeiro é para terminar).
// Plano: biblia-plano.js. As marcas ficam no cadastro da pessoa (SQL 2026-12-29-biblia-em-um-ano.sql, função minha_biblia)
// e também no aparelho: sem internet (ou sem o SQL) o "Já li" funciona e vai para o banco depois.
// Só a própria pessoa vê. Prévia antes da data: minha.html?ano=2027 (e &dia=2027-05-03); a prévia não grava no banco.
// "Ler agora" abre o texto aqui mesmo (ler-biblia.js). Usa do minha.html: sb, $, esc, id. Usa do tema-ano.js: anoHoje. Usa do agenda.js: MESES_AG. Usa do ideias.js: idSelos.
const bb = { dias: [], datas: [], fila: {}, ver: null, mes: null };
const BB_HOJE = (() => {
  const d = new Date(), real = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  bb.previa = real < '2027-01-01';
  if (!bb.previa) return real <= '2028-01-31' ? (real > '2027-12-31' ? '2027-12-31' : real) : null;
  const q = new URLSearchParams(location.search).get('dia');
  return anoHoje() === BP_ANO ? (BP_PLANO.some((x) => x.dia === q) ? q : '2027-01-01') : null;
})();
window.bibliaAno = BB_HOJE ? { datas: [], capitulos: 0 } : null; // o ideias.js usa nos selos e para esconder o plano antigo
const bbDm = (x) => `${x.dia.slice(8)}/${x.dia.slice(5, 7)}`;
const bbChave = () => `biblia_2027_${(id || '').slice(0, 8)}`; // duas pessoas no mesmo celular não se misturam
const bbGuardar = () => { if (!bb.previa) try { localStorage.setItem(bbChave(), JSON.stringify({ dias: bb.dias, fila: bb.fila })); } catch (e) { /* sem localStorage */ } };

function bbDesenhar(foco) {
  const lido = (x) => bb.dias.includes(x.n), hoje = BP_PLANO.find((x) => x.dia === BB_HOJE), v = bb.ver || (bb.ver = hoje);
  const ini = v.n - 1 - ((new Date(v.dia + 'T12:00').getDay() + 6) % 7), semana = BP_PLANO.slice(Math.max(0, ini), ini + 7); // segunda a domingo
  // Só cobra a partir do primeiro dia que a pessoa marcou: quem chega no meio do ano começa de hoje, sem dívida
  const primeiro = Math.min(...bb.dias), faltam = bb.dias.length ? BP_PLANO.filter((x) => x.n > primeiro && x.dia < BB_HOJE && !lido(x)) : [];
  const total = bb.dias.length, aberto = $('#biblia-ano details')?.open;
  const mes = bb.mes || v.dia.slice(5, 7);
  $('#biblia-ano').innerHTML = `<div class="card la">
    <div class="la-tema">A Bíblia em um ano</div>
    <div class="la-rot">${v === hoje ? 'Leitura de hoje' : `Leitura de ${bbDm(v)}`} · dia ${v.n} de 365</div>
    <h3>${esc(v.ref)}</h3>
    <div class="la-acoes"><a class="bt r la-ler" href="${esc(bpLink(v.ref))}" target="_blank" rel="noopener">Ler agora</a>
      <button type="button" class="bt la-li" aria-pressed="${lido(v)}">${lido(v) ? '✓ Lida' : 'Já li'}</button>
      ${v !== hoje ? '<button type="button" class="bt la-hoje">Voltar para hoje</button>' : ''}</div>
    <div class="la-dias" role="group" aria-label="Leituras da semana">${semana.map((x) => `<button type="button" data-n="${x.n}" class="${lido(x) ? 'ok' : ''}${x === v ? ' on' : ''}" aria-label="${bbDm(x)}: ${esc(x.ref)}${lido(x) ? ', lida' : ''}" ${x === v ? 'aria-current="true"' : ''}>${lido(x) ? '✓' : x.dia.slice(8)}</button>`).join('')}</div>
    <div class="le-barra"><span style="width:${total ? Math.max(2, total / 3.65) : 0}%"></span></div>
    <div class="sub">${total === 365 ? '🙌 Você leu a Bíblia inteira! Glória a Deus!' : total ? `${total} de 365 leituras feitas.` : 'De Gênesis a Apocalipse, junto com toda a igreja. Comece hoje!'}</div>
    ${faltam.length ? `<button type="button" class="la-retomar" data-n="${faltam[0].n}">Retomar de onde parei: ${esc(faltam[0].ref)} (${bbDm(faltam[0])})</button>` : ''}
    <details${aberto ? ' open' : ''}><summary>Ver o plano do ano</summary>
      <select class="la-mes" aria-label="Mês">${MESES_AG.map((m, i) => { const k = String(i + 1).padStart(2, '0'); return `<option value="${k}"${k === mes ? ' selected' : ''}>${m[0].toUpperCase() + m.slice(1)}</option>`; }).join('')}</select>
      <div class="la-lista">${BP_PLANO.filter((x) => x.dia.slice(5, 7) === mes).map((x) => `<button type="button" data-n="${x.n}"><b>${x.dia.slice(8)}</b><span>${esc(x.ref)}</span><i>${lido(x) ? '✓' : ''}</i></button>`).join('')}</div>
      <a class="bt" href="plano-biblia.html">🖨️ Folha para imprimir</a></details>
  </div>`;
  const cx = $('#biblia-ano'), abrir = (n) => { bb.ver = BP_PLANO[n - 1]; bb.mes = null; bbDesenhar(`.la-dias [data-n="${n}"]`); };
  cx.querySelector('.la-li').onclick = () => {
    const sim = !lido(v);
    bb.dias = sim ? [...bb.dias, v.n] : bb.dias.filter((n) => n !== v.n);
    bb.fila[v.n] = sim;
    bbGuardar(); bbDesenhar('.la-li'); bbEnviar();
  };
  // Lê aqui mesmo; segurar o botão ou abrir em outra aba ainda leva ao Bible Gateway
  cx.querySelector('.la-ler').onclick = (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || typeof HTMLDialogElement === 'undefined') return;
    e.preventDefault();
    lerBiblia(v.ref, lido(v) ? null : () => { cx.querySelector('.la-li').click(); mnToast('Glória a Deus! Mais um passo na Palavra. 🙌'); });
  };
  if (v !== hoje) cx.querySelector('.la-hoje').onclick = () => { abrir(hoje.n); };
  cx.querySelectorAll('.la-dias button, .la-retomar').forEach((b) => { b.onclick = () => abrir(+b.dataset.n); });
  cx.querySelectorAll('.la-lista button').forEach((b) => { b.onclick = () => { abrir(+b.dataset.n); cx.scrollIntoView({ block: 'start' }); }; });
  cx.querySelector('.la-mes').onchange = (e) => { bb.mes = e.target.value; bbDesenhar('.la-mes'); };
  if (foco) cx.querySelector(foco)?.focus({ preventScroll: true });
  window.bibliaAno.capitulos = bb.dias.reduce((s, n) => s + (BP_PLANO[n - 1]?.caps || 0), 0);
  window.bibliaAno.datas = bb.datas;
  idSelos();
}

// Manda para o banco o que ainda não foi (uma de cada vez) e traz as marcas de outros aparelhos
async function bbEnviar() {
  if (bb.previa || bb.enviando) return;
  bb.enviando = true;
  let denovo = false;
  try {
    let r = null;
    for (let n = Object.keys(bb.fila)[0]; n; n = Object.keys(bb.fila)[0]) {
      const sim = bb.fila[n];
      r = await sb.rpc('minha_biblia', { p_token: id, p_dia: +n, p_lido: sim });
      if (r.error || !r.data) return; // tenta de novo na próxima vez que abrir
      if (bb.fila[n] === sim) delete bb.fila[n]; // mudou enquanto mandava? manda de novo
    }
    r = r || await sb.rpc('minha_biblia', { p_token: id });
    if (r.error || !r.data) return;
    if (Object.keys(bb.fila).length) { denovo = true; return; } // marcou enquanto esperava a resposta: não apaga a marca nova
    const novo = JSON.stringify([r.data.dias, r.data.datas]) !== JSON.stringify([bb.dias, bb.datas]);
    bb.dias = r.data.dias; bb.datas = r.data.datas;
    bbGuardar();
    if (novo) bbDesenhar(document.activeElement?.classList.contains('la-li') ? '.la-li' : '');
  } catch (e) { /* sem internet: fica no aparelho */ } finally { bb.enviando = false; if (denovo) bbEnviar(); }
}

function minhaBiblia() {
  if (!id || !BB_HOJE) return;
  try { const g = JSON.parse(localStorage.getItem(bbChave()) || '{}'); bb.dias = g.dias || []; bb.fila = g.fila || {}; } catch (e) { /* sem localStorage */ }
  bbDesenhar();
  bbEnviar();
}
