// "Semeie na Casa" (18/12/2026): bloco de dízimos e ofertas da Minha Somos Um, no tema FRUTIFICAR.
// - A árvore da casa: os frutos acendem conforme a porcentagem do mês já coberta (só %, nunca valores).
// - "Semear agora": escolhe Dízimo / Oferta / Missões, valor (com calculadora dos 10%), QR e copia e cola,
//   tudo aqui mesmo, sem sair da página.
// - "Já fiz o Pix": avisa só a tesouraria (função minha_semear_aviso) e mostra uma festa de frutos.
// - "Para onde vai": porcentagens do último mês fechado, sem nomes.
// Usa do minha.html: sb, $, esc, id. Usa do pix.js: PIX_IGREJA, pixCopiaECola. Usa lib/qrcode-generator.

const SM = { dados: null, tipo: 'dizimo', valor: 0, aberto: false };
const SM_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SM_TIPOS = {
  dizimo: { nome: 'Dízimo', ico: '🌾', dica: 'A décima parte de tudo o que você recebeu. Digite quanto entrou no mês e a conta é feita para você.' },
  oferta: { nome: 'Oferta', ico: '💝', dica: 'Uma semente de gratidão, do tamanho que o seu coração decidir.' },
  missoes: { nome: 'Missões', ico: '🌍', dica: 'Vai para os missionários que a igreja sustenta. Leva o Evangelho mais longe.' },
};
const SM_GRUPOS = { casa: '🏠 A casa (aluguel, luz, água, internet, manutenção)', social: '🤝 Ação social', cultos: '🎤 Cultos e ministérios', outros: '📦 Outros gastos da obra' };
const SM_VERSOS = [
  ['Tragam o dízimo todo ao depósito do templo… e vejam se não vou abrir as comportas dos céus.', 'Malaquias 3:10'],
  ['Cada um dê conforme determinou em seu coração, não com pesar ou por obrigação, pois Deus ama quem dá com alegria.', '2 Coríntios 9:7'],
  ['Deem, e lhes será dado: uma boa medida, calcada, sacudida e transbordante.', 'Lucas 6:38'],
  ['Honre o Senhor com todos os seus recursos e com os primeiros frutos de todas as suas plantações.', 'Provérbios 3:9'],
  ['Aquele que semeia pouco também colherá pouco, e aquele que semeia com fartura também colherá fartamente.', '2 Coríntios 9:6'],
];
// Posição dos 12 frutos na copa da árvore (viewBox 0 0 200 170)
const SM_FRUTOS = [[100, 28], [72, 40], [128, 40], [50, 62], [150, 62], [86, 60], [114, 60], [64, 86], [136, 86], [100, 82], [80, 104], [120, 104]];

const smMoeda = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const smNum = (t) => { const s = String(t || '').replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); const n = Math.round(parseFloat(s) * 100) / 100; return n > 0 && n < 1000000 ? n : 0; };
const smToast = (t) => (typeof mnToast === 'function' ? mnToast(t) : alert(t));

function smArvore(acesos) {
  const frutos = SM_FRUTOS.map(([x, y], i) => `<g class="sm-fruto${i < acesos ? ' on' : ''}" style="--i:${i}"><circle cx="${x}" cy="${y}" r="9"/><path d="M${x} ${y - 9} q3 -6 8 -6" /></g>`).join('');
  return `<svg class="sm-arvore" viewBox="0 0 200 170" role="img" aria-label="Árvore com ${acesos} de 12 frutos">
    <path class="sm-tronco" d="M92 168 C94 140 96 128 90 112 L100 118 L110 112 C104 128 106 140 108 168 Z"/>
    <path class="sm-galho" d="M100 120 C92 108 80 104 70 96 M100 120 C110 106 122 102 132 94 M100 118 L100 92"/>
    <g class="sm-copa"><circle cx="100" cy="58" r="52"/><circle cx="58" cy="76" r="38"/><circle cx="142" cy="76" r="38"/><circle cx="100" cy="92" r="34"/></g>
    ${frutos}</svg>`;
}

async function minhaSemear() {
  const el = $('#semear');
  if (!el) return;
  let d = null;
  if (id) { const r = await sb.rpc('minha_semear', { p_token: id }); if (!r.error) d = r.data; }
  SM.dados = d;
  smRender();
}

function smRender() {
  const d = SM.dados || {}, el = $('#semear');
  const mes = d.mes ? SM_MESES[+d.mes.slice(5, 7) - 1] : SM_MESES[new Date().getMonth()];
  const pct = typeof d.pct === 'number' ? Math.max(0, d.pct) : null;
  const acesos = pct == null ? 6 : Math.min(12, Math.floor(pct / (100 / 12)));
  const verso = SM_VERSOS[Math.floor(Date.now() / 864e5) % SM_VERSOS.length];
  let frase;
  if (pct == null) frase = `<div class="sm-frase">Cada semente faz a casa de Deus <b>frutificar</b>.</div>`;
  else if (pct >= 100) frase = `<div class="sm-pct">🎉 <b>${pct}%</b></div><div class="sm-frase">A casa de ${esc(mes)} já frutificou! O que vier a mais vira <b>ação social, missões e cuidado com a casa</b>.</div>`;
  else frase = `<div class="sm-pct"><b>${pct}%</b></div><div class="sm-frase">da casa de ${esc(mes)} já está de pé. Faltam <b>${12 - acesos} ${12 - acesos === 1 ? 'fruto' : 'frutos'}</b> para fechar o mês.</div>`;
  const pessoal = d.recebido ? `<div class="sm-obrigado">🌿 Recebemos a sua semente em ${esc(mes)}. Deus abençoe a sua fidelidade!</div>`
    : (d.avisos || []).length ? `<div class="sm-obrigado">🌱 A tesouraria já recebeu o seu aviso. Obrigado por semear!</div>` : '';
  const destinos = (d.destinos || []).filter((x) => x.pct > 0);
  const mesD = d.mes_destinos ? SM_MESES[+d.mes_destinos.slice(5, 7) - 1] : '';
  el.innerHTML = `<section class="semear" id="sm-bloco">
    <div class="sm-rot">Frutificar</div>
    <h3>Semeie na Casa</h3>
    ${smArvore(acesos)}
    ${pct != null ? `<div class="sm-barra" aria-hidden="true"><span style="width:${Math.min(100, pct)}%"></span></div>` : ''}
    ${frase}
    ${pessoal}
    <button type="button" class="sm-btn" id="sm-abrir"${SM.aberto ? ' hidden' : ''}>🌱 Semear agora</button>
    <div id="sm-painel"${SM.aberto ? '' : ' hidden'}></div>
    ${destinos.length ? `<details class="sm-destinos"><summary>Para onde vai a sua semente?</summary>
      <p class="sm-mini">Como a igreja usou o que entrou em ${esc(mesD)}:</p>
      ${destinos.map((x) => `<div class="sm-dest"><span>${esc(SM_GRUPOS[x.grupo] || x.grupo)}</span><b>${x.pct}%</b><i style="width:${x.pct}%"></i></div>`).join('')}
      <p class="sm-mini">Só porcentagens. Nenhum nome nem valor de ninguém aparece aqui.</p></details>` : ''}
    <blockquote class="sm-verso">"${esc(verso[0])}"<cite>${esc(verso[1])}</cite></blockquote>
  </section>`;
  $('#sm-abrir').onclick = () => { SM.aberto = true; $('#sm-abrir').hidden = true; $('#sm-painel').hidden = false; smPainel(); $('#sm-painel').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  if (SM.aberto) smPainel();
  // O atalho "Dízimos e ofertas" da grade abre o painel aqui mesmo
  document.querySelectorAll('a.atalho[href="pix.html"]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); if (!SM.aberto) $('#sm-abrir').click(); else $('#sm-painel').scrollIntoView({ behavior: 'smooth' }); }));
}

function smPainel() {
  const t = SM_TIPOS[SM.tipo];
  const chips = SM.tipo === 'dizimo' ? '' : `<div class="sm-chips">${[20, 50, 100, 200].map((v) => `<button type="button" class="sm-chip${SM.valor === v ? ' on' : ''}" data-v="${v}">R$ ${v}</button>`).join('')}</div>`;
  $('#sm-painel').innerHTML = `
    <div class="sm-tipos" role="tablist">${Object.entries(SM_TIPOS).map(([k, x]) => `<button type="button" role="tab" class="sm-tipo${k === SM.tipo ? ' on' : ''}" data-t="${k}" aria-selected="${k === SM.tipo}">${x.ico}<br>${x.nome}</button>`).join('')}</div>
    <p class="sm-mini">${esc(t.dica)}</p>
    ${SM.tipo === 'dizimo' ? `<label class="sm-lab" for="sm-renda">Quanto entrou este mês? <span>(fica só no seu celular)</span></label>
      <input class="sm-in" id="sm-renda" inputmode="decimal" placeholder="Ex.: 2.500,00" autocomplete="off">
      <div class="sm-calc" id="sm-calc"></div>` : chips}
    <label class="sm-lab" for="sm-valor">Valor ${SM.tipo === 'dizimo' ? 'do dízimo' : ''} <span>(opcional)</span></label>
    <input class="sm-in" id="sm-valor" inputmode="decimal" placeholder="Ex.: 50,00" autocomplete="off" value="${SM.valor ? String(SM.valor.toFixed(2)).replace('.', ',') : ''}">
    <div class="sm-qr" id="sm-qr"></div>
    <div class="sm-chave">Pix ${esc(PIX_IGREJA.tipo)} · <b>${esc(PIX_IGREJA.chaveMostrar)}</b><br><span>Ministério Cristão Somos Um · ${esc(PIX_IGREJA.banco)}</span></div>
    <button type="button" class="sm-btn" id="sm-copiar">📋 Copiar Pix copia e cola</button>
    <button type="button" class="sm-sec" id="sm-chave">Copiar só a chave (CNPJ)</button>
    <p class="sm-mini">Abra o app do seu banco → Pix → "Pix copia e cola" e cole. Confira o nome <b>Ministério Cristão Somos Um</b>.</p>
    ${SM.dados ? '<button type="button" class="sm-feito" id="sm-feito">🙌 Já fiz o Pix</button>' : ''}`;
  document.querySelectorAll('.sm-tipo').forEach((b) => (b.onclick = () => { SM.tipo = b.dataset.t; SM.valor = 0; smPainel(); }));
  document.querySelectorAll('.sm-chip').forEach((b) => (b.onclick = () => { SM.valor = +b.dataset.v; smPainel(); }));
  const desenhar = () => {
    const qr = qrcode(0, 'M'); qr.addData(pixCopiaECola(SM.valor)); qr.make();
    $('#sm-qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  };
  $('#sm-valor').oninput = () => { SM.valor = smNum($('#sm-valor').value); document.querySelectorAll('.sm-chip').forEach((c) => c.classList.toggle('on', +c.dataset.v === SM.valor)); desenhar(); };
  if ($('#sm-renda')) $('#sm-renda').oninput = () => {
    const r = smNum($('#sm-renda').value), dz = Math.round(r * 10) / 100;
    $('#sm-calc').innerHTML = r ? `10% de ${smMoeda(r)} = <b>${smMoeda(dz)}</b>` : '';
    SM.valor = dz; $('#sm-valor').value = dz ? dz.toFixed(2).replace('.', ',') : ''; desenhar();
  };
  const copiar = async (txt, msg) => { try { await navigator.clipboard.writeText(txt); smToast(msg); } catch (e) { prompt('Copie o texto abaixo:', txt); } };
  $('#sm-copiar').onclick = () => copiar(pixCopiaECola(SM.valor), 'Copiado! Abra o app do banco e escolha "Pix copia e cola".');
  $('#sm-chave').onclick = () => copiar(PIX_IGREJA.chave, 'Chave copiada!');
  if ($('#sm-feito')) $('#sm-feito').onclick = smFeito;
  desenhar();
}

async function smFeito() {
  const b = $('#sm-feito');
  b.disabled = true;
  const { data, error } = await sb.rpc('minha_semear_aviso', { p_token: id, p_tipo: SM.tipo, p_valor: SM.valor || null });
  if (error || !data?.ok) { b.disabled = false; return smToast(data?.motivo === 'limite' ? 'Você já avisou bastante hoje. Obrigado!' : 'Não consegui avisar agora. Confira a internet e tente de novo.'); }
  (SM.dados = SM.dados || {}).avisos = [...(SM.dados.avisos || []), { tipo: SM.tipo }];
  SM.aberto = false; SM.valor = 0;
  smRender();
  smFesta();
}

// Festa: frutos e corações caindo + agradecimento
function smFesta() {
  const verso = SM_VERSOS[0];
  const f = document.createElement('div');
  f.className = 'sm-festa';
  const pecas = ['🍎', '🍇', '❤️', '🌱', '🍊', '🍒'];
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  f.innerHTML = (reduzir ? '' : Array.from({ length: 28 }, (_, i) => `<span style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.12}s;animation-duration:${2.2 + (i % 5) * 0.3}s">${pecas[i % pecas.length]}</span>`).join(''))
    + `<div class="sm-festa-card" role="dialog" aria-modal="true" aria-labelledby="sm-festa-t"><div style="font-size:44px">🌳</div><b id="sm-festa-t">Obrigado por semear!</b>
      <p>A sua fidelidade faz a casa de Deus <b>frutificar</b>. A tesouraria vai conferir e lançar.</p>
      <p class="sm-mini">"${esc(verso[0])}" ${esc(verso[1])}</p>
      <button type="button" class="sm-btn" id="sm-festa-ok">Amém! 🙏</button></div>`;
  document.body.appendChild(f);
  $('#sm-festa-ok').focus();
  $('#sm-festa-ok').onclick = () => f.remove();
}
