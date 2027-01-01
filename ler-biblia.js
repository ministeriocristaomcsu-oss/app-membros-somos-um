// 01/01/2027 · Ler a Bíblia dentro da Minha Somos Um (pedido do Anderson). Abre por cima da página, com a leitura do dia.
// Textos em biblia/viva e biblia/livre (licenças livres: biblia/LEIA-ME.md). Usa do biblia-plano.js: BP_LIVROS, bpLink.
// Versões na ordem em que aparecem; a primeira é a que abre. Com uma só, o seletor some.
const LB_VERSOES = [
  { k: 'viva', nome: 'Nova Bíblia Viva', credito: 'Biblica® Open Nova Bíblia Viva 2007 © 2007, 2010 Biblica, Inc. Licença <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" target="_blank" rel="noopener">CC BY-SA 4.0</a>, sem as notas de rodapé. Original em <a href="https://open.bible" target="_blank" rel="noopener">open.bible</a>.' },
  { k: 'livre', nome: 'Almeida (Bíblia Livre)', credito: 'Bíblia Livre © 2018 Diego Santos, Mario Sérgio e Marco Teles. Licença <a href="https://creativecommons.org/licenses/by/3.0/br/" target="_blank" rel="noopener">CC BY 3.0 BR</a>, sem as notas de rodapé. Original em <a href="https://ebible.org/porbr2018/" target="_blank" rel="noopener">ebible.org</a>.' },
];
const lb = { livros: {}, ref: '' };
const lbLer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lbGravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem localStorage */ } };
const lbVersao = () => LB_VERSOES.find((v) => v.k === lbLer('biblia_versao')) || LB_VERSOES[0];

// 'Obadias; Jonas 1-4' → [{ i: 31, l: 'Obadias', cap: 1, unico: true }, { i: 32, l: 'Jonas', cap: 1 }, ...]
function lbCapitulos(ref) {
  return ref.split('; ').flatMap((p) => {
    const i = BP_LIVROS.findIndex(([l]) => p === l || (p.startsWith(l + ' ') && /^\d/.test(p.slice(l.length + 1)))), [l, total] = BP_LIVROS[i];
    const [de, ate] = (p.slice(l.length + 1) || '1').split('-').map(Number);
    return Array.from({ length: (ate || de) - de + 1 }, (_, n) => ({ i: i + 1, l, cap: de + n, unico: total === 1 }));
  });
}
async function lbLivro(versao, i) {
  const k = `${versao}/${String(i).padStart(2, '0')}`;
  if (!lb.livros[k]) {
    const r = await fetch(`biblia/${k}.json`);
    if (!r.ok) throw new Error('livro ' + k);
    lb.livros[k] = await r.json();
  }
  return lb.livros[k];
}
function lbCapHtml(c, versos) {
  let h = '', aberto = false;
  for (const [n, t, tipo] of versos) {
    if (!t) continue; // versículo que o texto original traz só em nota
    if (tipo === 2) { h += `${aberto ? '</p>' : ''}<p class="lb-sub">${esc(t)}</p>`; aberto = false; continue; }
    if (tipo === 1 || !aberto) { h += `${aberto ? '</p>' : ''}<p>`; aberto = true; }
    h += `${n ? `<sup>${esc(n)}</sup>` : ''}${esc(t).replace(/\n/g, '<br>')} `;
  }
  return `<section><h3>${esc(c.l)}${c.unico ? '' : ' ' + c.cap}</h3>${h}${aberto ? '</p>' : ''}</section>`;
}
async function lbMostrar() {
  const v = lbVersao(), cx = $('#lb-texto'), ref = lb.ref;
  cx.innerHTML = '<p class="lb-aviso">Abrindo…</p>';
  $('#lb-credito').innerHTML = v.credito;
  try {
    const caps = lbCapitulos(ref), partes = [];
    for (const c of caps) partes.push(lbCapHtml(c, (await lbLivro(v.k, c.i))[c.cap - 1]));
    if (lb.ref !== ref || lbVersao() !== v) return; // trocou enquanto abria
    cx.innerHTML = partes.join('');
  } catch (e) {
    if (lb.ref !== ref) return;
    cx.innerHTML = '<p class="lb-aviso">Não consegui abrir o texto. Confira a internet.</p><button type="button" class="bt r" id="lb-denovo">Tentar de novo</button>';
    $('#lb-denovo').onclick = lbMostrar;
  }
}
function lbTamanho(passo = 0) {
  const t = Math.min(28, Math.max(15, (+lbLer('biblia_letra') || 19) + passo));
  if (passo) lbGravar('biblia_letra', t);
  $('#lb-texto').style.fontSize = t + 'px';
}
const lbFechar = () => { const d = $('#ler-biblia'); if (d?.open) d.close(); };
// marcar: função que marca "Já li" (nula quando a leitura já está marcada)
function lerBiblia(ref, marcar) {
  let d = $('#ler-biblia');
  if (!d) {
    document.body.insertAdjacentHTML('beforeend', `<dialog id="ler-biblia" aria-labelledby="lb-ref">
      <div class="lb-topo"><button type="button" id="lb-voltar">← Voltar</button><b id="lb-ref"></b>
        <span><button type="button" id="lb-menos" aria-label="Diminuir a letra">A−</button><button type="button" id="lb-mais" aria-label="Aumentar a letra">A+</button></span></div>
      <div class="lb-rolagem"><div class="lb-folha">
        ${LB_VERSOES.length > 1 ? `<div class="lb-versoes" role="group" aria-label="Versão da Bíblia">${LB_VERSOES.map((v) => `<button type="button" data-v="${v.k}">${v.nome}</button>`).join('')}</div>` : ''}
        <div id="lb-texto"></div>
        <button type="button" class="bt r" id="lb-li">✓ Já li</button>
        <p><a id="lb-nvi" target="_blank" rel="noopener">Ler na NVI, no site Bible Gateway</a></p>
        <p id="lb-credito"></p></div></div></dialog>`);
    d = $('#ler-biblia');
    $('#lb-voltar').onclick = () => history.back();
    $('#lb-menos').onclick = () => lbTamanho(-2);
    $('#lb-mais').onclick = () => lbTamanho(2);
    d.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { lbGravar('biblia_versao', b.dataset.v); lbMarcarVersao(); lbMostrar(); }; });
    d.addEventListener('cancel', (e) => { e.preventDefault(); history.back(); }); // tecla Esc
    d.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
    window.addEventListener('popstate', lbFechar); // o "voltar" do Android fecha a leitura, não a página
  }
  lb.ref = ref;
  $('#lb-ref').textContent = ref;
  $('#lb-nvi').href = bpLink(ref);
  $('#lb-li').hidden = !marcar;
  $('#lb-li').onclick = () => { marcar(); history.back(); };
  lbMarcarVersao(); lbTamanho();
  history.pushState({ lerBiblia: 1 }, '');
  document.documentElement.style.overflow = 'hidden';
  d.showModal();
  d.querySelector('.lb-rolagem').scrollTop = 0;
  lbMostrar();
}
function lbMarcarVersao() { document.querySelectorAll('#ler-biblia [data-v]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === lbVersao().k)); }
