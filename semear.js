// "Semeie na Casa" (18/12/2026): bloco de dízimos e ofertas da Minha Somos Um, no tema do ano (tema-ano.js).
// - A árvore da casa: os frutos acendem conforme a porcentagem do mês já coberta (só %, nunca valores).
// - "Semear agora": escolhe Dízimo / Oferta / Missões, valor (com calculadora dos 10%), QR e copia e cola,
//   tudo aqui mesmo, sem sair da página.
// - "Já fiz o Pix": avisa só a tesouraria (função minha_semear_aviso) e mostra uma festa de frutos.
// - "Para onde vai": porcentagens do último mês fechado, sem nomes.
// Usa do minha.html: sb, $, esc, id. Usa do pix.js: PIX_IGREJA, pixCopiaECola. Usa lib/qrcode-generator.

const SM = { dados: null, tipo: 'dizimo', forma: 'pix', valor: 0, itens: '', comp: null, aberto: false };
const SM_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SM_TIPOS = {
  dizimo: { nome: 'Dízimo', ico: '🌾', dica: 'A décima parte de tudo o que você recebeu. Digite quanto entrou no mês e a conta é feita para você.' },
  oferta: { nome: 'Oferta', ico: '💝', dica: 'Uma semente de gratidão, do tamanho que o seu coração decidir.' },
  missoes: { nome: 'Missões', ico: '🌍', dica: 'Vai para os missionários que a igreja sustenta. Leva o Evangelho mais longe.' },
  social: { nome: 'Ação social', ico: '🤝', dica: 'Vai direto para a assistência social da igreja: cestas, roupas e cuidado com as famílias que precisam.' },
};
// Formas de contribuir (mesmas chaves de FORMAS_PAGAMENTO, regra de 14/12/2026) + alimentos na ação social
const SM_FORMAS = [
  { k: 'pix', nome: 'Pix', ico: '📱', botao: '🙌 Já fiz o Pix' },
  { k: 'debito', nome: 'Cartão débito', ico: '💳', botao: '🙌 Vou contribuir no culto', como: '💳 <b>Na maquininha, durante o culto.</b> Procure a pessoa da oferta ou a tesouraria. Débito ou crédito (à vista ou parcelado).' },
  { k: 'credito', nome: 'Cartão crédito', ico: '💳', botao: '🙌 Vou contribuir no culto', como: '💳 <b>Na maquininha, durante o culto.</b> Procure a pessoa da oferta ou a tesouraria. Crédito à vista ou parcelado.' },
  { k: 'dinheiro', nome: 'Dinheiro', ico: '💵', botao: '🙌 Vou contribuir no culto', como: '💵 <b>No gazofilácio ou na hora da oferta, no culto.</b> Se quiser, coloque num envelope com o seu nome para a tesouraria registrar.' },
  { k: 'alimento', nome: 'Levar alimentos', ico: '🧺', so: 'social', botao: '🧺 Avisar que vou levar', como: '🧺 <b>Traga no culto e entregue na recepção</b> ou para a equipe da ação social. Alimentos dentro da validade, por favor. 🙏' },
];
const SM_GRUPOS = { casa: '🏠 A casa (aluguel, luz, água, internet, manutenção)', social: '🤝 Ação social', cultos: '🎤 Cultos e ministérios', outros: '📦 Outros gastos da obra' };
const SM_VERSOS = [
  ['Tragam o dízimo todo ao depósito do templo… e vejam se não vou abrir as comportas dos céus.', 'Malaquias 3:10'],
  ['Cada um dê conforme determinou em seu coração, não com pesar ou por obrigação, pois Deus ama quem dá com alegria.', '2 Coríntios 9:7'],
  ['Deem, e lhes será dado: uma boa medida, calcada, sacudida e transbordante.', 'Lucas 6:38'],
  ['Honre o Senhor com todos os seus recursos e com os primeiros frutos de todas as suas plantações.', 'Provérbios 3:9'],
  ['Aquele que semeia pouco também colherá pouco, e aquele que semeia com fartura também colherá fartamente.', '2 Coríntios 9:6'],
];
// Posição dos 12 frutos na copa da árvore (viewBox 0 0 240 230). Enquanto não vira fruto, é uma flor.
const SM_FRUTOS = [[120, 34], [86, 50], [154, 50], [58, 80], [182, 80], [104, 74], [138, 74], [78, 108], [162, 108], [120, 102], [98, 130], [142, 130]];
// Folhagem: [x, y, raio, tom]
const SM_FOLHAS = [[120, 92, 70, 0], [70, 100, 46, 1], [170, 100, 46, 1], [92, 58, 44, 2], [148, 58, 44, 2], [120, 40, 40, 3], [52, 84, 30, 2], [188, 84, 30, 2],
  [86, 132, 34, 0], [154, 132, 34, 0], [120, 128, 40, 1], [66, 60, 22, 3], [174, 60, 22, 3], [120, 70, 34, 3]];
const SM_VIDA = [
  ['🏠', 'Mantém a casa de Deus de portas abertas em cada culto'],
  ['🤝', 'Leva comida e cuidado às famílias da ação social'],
  ['🌍', 'Sustenta os missionários que a igreja ajuda'],
  ['🧸', 'Cuida das crianças, dos jovens e de cada vida resgatada'],
];
const SM_CHAMADAS = ['Quem semeia com alegria, colhe com fartura.', 'A sua fidelidade é semente de milagres.', 'Juntos, somos uma árvore que dá frutos.', 'Honre a Deus com as primícias e veja Ele agir.'];

const smMoeda = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const smNum = (t) => { const s = String(t || '').replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); const n = Math.round(parseFloat(s) * 100) / 100; return n > 0 && n < 1000000 ? n : 0; };
const smToast = (t) => (typeof mnToast === 'function' ? mnToast(t) : alert(t));

// A árvore nasce da mão vermelha da Somos Um: a mão que semeia sustenta a obra.
function smArvore(acesos) {
  const tons = ['url(#smF0)', 'url(#smF1)', 'url(#smF2)', 'url(#smF3)'];
  const folhas = SM_FOLHAS.map(([x, y, r, t]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${tons[t]}"/>`).join('');
  const raios = [-30, -15, 0, 15, 30].map((g, i) => `<path class="sm-raio" style="--i:${i}" d="M120 -20 L${120 + g * 4.2 - 10} 170 L${120 + g * 4.2 + 10} 170 Z" fill="url(#smRaio)"/>`).join('');
  const frutos = SM_FRUTOS.map(([x, y], i) => i < acesos
    ? `<g class="sm-fruto on" style="--i:${i}"><path d="M${x} ${y - 10} q1 -6 -2 -9" stroke="#5a3a1c" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M${x - 1} ${y - 15} q8 -6 13 0 q-7 5 -13 0z" fill="#6fbf7f"/>
        <circle cx="${x}" cy="${y}" r="10.5" fill="url(#smFruto)"/><ellipse cx="${x - 3.5}" cy="${y - 4}" rx="3.2" ry="2.2" fill="#fff" opacity=".8"/></g>`
    : `<g class="sm-flor" style="--i:${i}">${[0, 72, 144, 216, 288].map((g) => `<ellipse cx="${x}" cy="${y - 4.5}" rx="3.1" ry="4.8" fill="#fff" stroke="#f3c6c0" stroke-width=".6" transform="rotate(${g} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="2.7" fill="#f2b13c"/></g>`).join('');
  const brilhos = [[34, 40], [208, 30], [24, 130], [218, 120], [120, 2]].map(([x, y], i) => `<path class="sm-brilho" style="--i:${i}" d="M${x} ${y - 7} L${x + 1.6} ${y - 1.6} L${x + 7} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 7} L${x - 1.6} ${y + 1.6} L${x - 7} ${y} L${x - 1.6} ${y - 1.6} Z" fill="#f2b13c"/>`).join('');
  return `<div class="sm-arvore-box"><svg class="sm-arvore" viewBox="0 0 240 280" role="img" aria-label="Árvore nascendo da mão da Somos Um, com ${acesos} de 12 frutos">
    <defs>
      <linearGradient id="smRaio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></linearGradient>
      <linearGradient id="smTronco" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a2a17"/><stop offset=".45" stop-color="#8a5a34"/><stop offset="1" stop-color="#3d2212"/></linearGradient>
      <radialGradient id="smF0" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#3f7d57"/><stop offset="1" stop-color="#1F4D3A"/></radialGradient>
      <radialGradient id="smF1" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#4f9566"/><stop offset="1" stop-color="#245a40"/></radialGradient>
      <radialGradient id="smF2" cx="35%" cy="25%" r="75%"><stop offset="0" stop-color="#6aae78"/><stop offset="1" stop-color="#2c6447"/></radialGradient>
      <radialGradient id="smF3" cx="35%" cy="25%" r="70%"><stop offset="0" stop-color="#93cf8f"/><stop offset="1" stop-color="#3a7a50"/></radialGradient>
      <radialGradient id="smFruto" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#ff5a4f"/><stop offset=".6" stop-color="#CE0A0E"/><stop offset="1" stop-color="#8a0508"/></radialGradient>
    </defs>
    ${raios}
    <path d="M115 238 C114 214 114 196 108 176 C100 164 88 156 76 150 L80 146 C94 150 106 158 112 166 C112 152 106 140 102 132 L108 130 C114 140 120 152 121 164 C123 152 129 140 137 130 L143 134 C135 144 131 156 131 168 C139 158 151 150 165 146 L167 151 C153 156 141 166 135 178 C129 196 127 218 125 238 Z" fill="url(#smTronco)"/>
    <g class="sm-copa">${folhas}${frutos}</g>
    ${brilhos}
  </svg><img class="sm-mao" src="img/mao-somos-um.png" alt=""></div>`;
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
  if (pct == null) frase = `<div class="sm-frase">Cada flor espera virar fruto. A sua semente ${anoNovoVisual() ? 'sustenta o <b>propósito de Deus</b> nesta casa' : 'faz a casa de Deus <b>frutificar</b>'}. 🌸</div>`;
  else if (pct >= 100) frase = `<div class="sm-pct">🎉 <b>${pct}%</b></div><div class="sm-frase">A casa de ${esc(mes)} já frutificou! O que vier a mais vira <b>ação social, missões e cuidado com a casa</b>.</div>`;
  else frase = `<div class="sm-pct"><b>${pct}%</b></div><div class="sm-frase">da casa de ${esc(mes)} já está de pé. Cada flor espera virar fruto: faltam <b>${12 - acesos}</b> para fechar o mês. 🌸</div>`;
  const pessoal = d.recebido ? `<div class="sm-obrigado">🌿 Recebemos a sua semente em ${esc(mes)}. Deus abençoe a sua fidelidade!</div>`
    : (d.avisos || []).length ? `<div class="sm-obrigado">🌱 A tesouraria já recebeu o seu aviso. Obrigado por semear!</div>` : '';
  const destinos = (d.destinos || []).filter((x) => x.pct > 0);
  const mesD = d.mes_destinos ? SM_MESES[+d.mes_destinos.slice(5, 7) - 1] : '';
  el.innerHTML = `<section class="semear" id="sm-bloco">
    <div class="sm-rot"><img src="img/mao-somos-um.png" alt="">${anoNovoVisual() ? esc(anoTema().nome) : 'Frutificar'}</div>
    <h3>Semeie na Casa</h3>
    <p class="sm-chamada">${esc(SM_CHAMADAS[Math.floor(Date.now() / 864e5) % SM_CHAMADAS.length])}</p>
    ${smArvore(acesos)}
    ${pct != null ? `<div class="sm-barra" aria-hidden="true"><span style="width:${Math.min(100, pct)}%"></span></div>` : ''}
    ${frase}
    ${pessoal}
    <div class="sm-vida"><div class="sm-vida-t">O que a sua semente faz</div>${SM_VIDA.map(([i, t]) => `<div class="sm-vida-l"><span>${i}</span>${esc(t)}</div>`).join('')}</div>
    <button type="button" class="sm-btn" id="sm-abrir"${SM.aberto ? ' hidden' : ''}>🌱 Semear agora</button>
    <div id="sm-painel"${SM.aberto ? '' : ' hidden'}></div>
    ${destinos.length ? `<details class="sm-destinos"><summary>Para onde vai a sua semente?</summary>
      <p class="sm-mini">Como a igreja usou o que entrou em ${esc(mesD)}:</p>
      ${destinos.map((x) => `<div class="sm-dest"><span>${esc(SM_GRUPOS[x.grupo] || x.grupo)}</span><b>${x.pct}%</b><i style="width:${x.pct}%"></i></div>`).join('')}
      <p class="sm-mini">Só porcentagens. Nenhum nome nem valor de ninguém aparece aqui.</p></details>` : ''}
    <blockquote class="sm-verso">"${esc(verso[0])}"<cite>${esc(verso[1])}</cite></blockquote>
    <div class="sm-assina">Ministério Cristão Somos Um · Resgatando Vidas</div>
  </section>`;
  $('#sm-abrir').onclick = () => { SM.aberto = true; $('#sm-abrir').hidden = true; $('#sm-painel').hidden = false; smPainel(); $('#sm-painel').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  if (SM.aberto) smPainel();
  // O atalho "Dízimos e ofertas" da grade abre o painel aqui mesmo
  document.querySelectorAll('a.atalho[href="pix.html"]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); if (!SM.aberto) $('#sm-abrir').click(); else $('#sm-painel').scrollIntoView({ behavior: 'smooth' }); }));
}

function smPainel() {
  const t = SM_TIPOS[SM.tipo];
  const formas = SM_FORMAS.filter((f) => !f.so || f.so === SM.tipo);
  if (!formas.some((f) => f.k === SM.forma)) SM.forma = 'pix';
  const f = SM_FORMAS.find((x) => x.k === SM.forma);
  const ehDinheiro = SM.forma !== 'alimento';
  const chips = SM.tipo === 'dizimo' ? '' : `<div class="sm-chips">${[20, 50, 100, 200].map((v) => `<button type="button" class="sm-chip${SM.valor === v ? ' on' : ''}" data-v="${v}">R$ ${v}</button>`).join('')}</div>`;
  const valorHtml = !ehDinheiro ? '' : `${SM.tipo === 'dizimo' ? `<label class="sm-lab" for="sm-renda">Quanto entrou este mês? <span>(fica só no seu celular)</span></label>
      <input class="sm-in" id="sm-renda" inputmode="decimal" placeholder="Ex.: 2.500,00" autocomplete="off">
      <div class="sm-calc" id="sm-calc"></div>` : chips}
    <label class="sm-lab" for="sm-valor">Valor ${SM.tipo === 'dizimo' ? 'do dízimo' : ''} <span>(opcional)</span></label>
    <input class="sm-in" id="sm-valor" inputmode="decimal" placeholder="Ex.: 50,00" autocomplete="off" value="${SM.valor ? String(SM.valor.toFixed(2)).replace('.', ',') : ''}">`;
  const pixHtml = `<div class="sm-qr" id="sm-qr"></div>
    <div class="sm-chave">Pix ${esc(PIX_IGREJA.tipo)} · <b>${esc(PIX_IGREJA.chaveMostrar)}</b><br><span>Ministério Cristão Somos Um · ${esc(PIX_IGREJA.banco)}</span></div>
    <button type="button" class="sm-btn" id="sm-copiar">📋 Copiar Pix copia e cola</button>
    <button type="button" class="sm-sec" id="sm-chave">Copiar só a chave (CNPJ)</button>
    <p class="sm-mini">Abra o app do seu banco → Pix → "Pix copia e cola" e cole. Confira o nome <b>Ministério Cristão Somos Um</b>.</p>`;
  const alimentoHtml = `<label class="sm-lab" for="sm-itens">O que você vai trazer? <span>(opcional)</span></label>
    <textarea class="sm-in" id="sm-itens" rows="3" maxlength="300" placeholder="Ex.: 1 cesta básica, 5 kg de arroz, leite, roupas de criança">${esc(SM.itens || '')}</textarea>
    <div class="sm-itens">${['Arroz', 'Feijão', 'Óleo', 'Leite', 'Macarrão', 'Cesta básica', 'Produtos de limpeza', 'Roupas'].map((x) => `<button type="button" class="sm-chip" data-item="${esc(x)}">+ ${esc(x)}</button>`).join('')}</div>`;
  $('#sm-painel').innerHTML = `
    <div class="sm-passo">1. O que você quer semear?</div>
    <div class="sm-tipos" role="tablist">${Object.entries(SM_TIPOS).map(([k, x]) => `<button type="button" role="tab" class="sm-tipo${k === SM.tipo ? ' on' : ''}" data-t="${k}" aria-selected="${k === SM.tipo}">${x.ico}<br>${x.nome}</button>`).join('')}</div>
    <p class="sm-mini">${esc(t.dica)}</p>
    <div class="sm-passo">2. Como você quer contribuir?</div>
    <div class="sm-formas">${formas.map((x) => `<button type="button" class="sm-forma${x.k === SM.forma ? ' on' : ''}" data-f="${x.k}">${x.ico} ${esc(x.nome)}</button>`).join('')}</div>
    ${valorHtml}
    ${SM.forma === 'pix' ? pixHtml : `<div class="sm-como">${f.como}</div>`}
    ${SM.forma === 'alimento' ? alimentoHtml : ''}
    ${SM.dados && ehDinheiro ? `<div class="sm-passo">3. Comprovante <span>(opcional)</span></div>
      <p class="sm-mini" style="margin-top:0">${SM.forma === 'pix' ? 'Depois de fazer o Pix, anexe o print ou o PDF do comprovante. Só a tesouraria vê.' : 'Se tiver o comprovante da maquininha, tire uma foto e anexe. Só a tesouraria vê.'}</p>
      <input type="file" id="sm-arq" accept="image/*,application/pdf" hidden>
      <button type="button" class="sm-sec sm-anexar" id="sm-anexar">${SM.comp ? '🔁 Trocar o comprovante' : '📎 Anexar comprovante (print ou PDF)'}</button>
      <div id="sm-comp-previa">${SM.comp ? smPreviaHtml() : ''}</div><div class="sm-erro" id="sm-comp-erro" hidden></div>` : ''}
    ${SM.dados ? `<button type="button" class="sm-feito" id="sm-feito">${f.botao}${SM.comp && ehDinheiro ? ' e enviar comprovante' : ''}</button>` : ''}`;
  document.querySelectorAll('.sm-tipo').forEach((b) => (b.onclick = () => { SM.tipo = b.dataset.t; SM.valor = 0; smPainel(); }));
  document.querySelectorAll('.sm-forma').forEach((b) => (b.onclick = () => { SM.forma = b.dataset.f; smPainel(); }));
  document.querySelectorAll('.sm-chip[data-v]').forEach((b) => (b.onclick = () => { SM.valor = +b.dataset.v; smPainel(); }));
  document.querySelectorAll('.sm-chip[data-item]').forEach((b) => (b.onclick = () => { const el = $('#sm-itens'); el.value = (el.value.trim() ? el.value.trim() + ', ' : '') + b.dataset.item; SM.itens = el.value; }));
  if ($('#sm-itens')) $('#sm-itens').oninput = () => { SM.itens = $('#sm-itens').value; };
  const desenhar = () => {
    if (!$('#sm-qr')) return;
    const qr = qrcode(0, 'M'); qr.addData(pixCopiaECola(SM.valor)); qr.make();
    $('#sm-qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  };
  if ($('#sm-valor')) $('#sm-valor').oninput = () => { SM.valor = smNum($('#sm-valor').value); document.querySelectorAll('.sm-chip[data-v]').forEach((c) => c.classList.toggle('on', +c.dataset.v === SM.valor)); desenhar(); };
  if ($('#sm-renda')) $('#sm-renda').oninput = () => {
    const r = smNum($('#sm-renda').value), dz = Math.round(r * 10) / 100;
    $('#sm-calc').innerHTML = r ? `10% de ${smMoeda(r)} = <b>${smMoeda(dz)}</b>` : '';
    SM.valor = dz; $('#sm-valor').value = dz ? dz.toFixed(2).replace('.', ',') : ''; desenhar();
  };
  const copiar = async (txt, msg) => { try { await navigator.clipboard.writeText(txt); smToast(msg); } catch (e) { prompt('Copie o texto abaixo:', txt); } };
  if ($('#sm-copiar')) $('#sm-copiar').onclick = () => copiar(pixCopiaECola(SM.valor), 'Copiado! Abra o app do banco e escolha "Pix copia e cola".');
  if ($('#sm-chave')) $('#sm-chave').onclick = () => copiar(PIX_IGREJA.chave, 'Chave copiada!');
  if ($('#sm-feito')) $('#sm-feito').onclick = smFeito;
  if ($('#sm-anexar')) {
    $('#sm-anexar').onclick = () => $('#sm-arq').click();
    $('#sm-arq').onchange = async () => {
      const arq = $('#sm-arq').files && $('#sm-arq').files[0];
      $('#sm-arq').value = '';
      if (!arq) return;
      const erro = $('#sm-comp-erro'); erro.hidden = true;
      try {
        if (arq.type === 'application/pdf' || /\.pdf$/i.test(arq.name || '')) {
          if (arq.size > 3 * 1024 * 1024) throw new Error('Esse PDF é maior que 3 MB. Mande um print do comprovante.');
          SM.comp = { blob: arq, tipo: 'pdf', nome: arq.name || 'comprovante.pdf' };
        } else SM.comp = { blob: await smPrepararImagem(arq), tipo: 'jpg' };
        if (SM.comp.tipo === 'jpg') SM.comp.url = URL.createObjectURL(SM.comp.blob);
        smPainel();
      } catch (e) { erro.textContent = e.message; erro.hidden = false; }
    };
  }
  if ($('#sm-tirar')) $('#sm-tirar').onclick = () => { SM.comp = null; smPainel(); };
  desenhar();
}

function smPreviaHtml() {
  return `<div class="sm-previa">${SM.comp.tipo === 'pdf' ? `<span class="sm-pdf">📄 ${esc(SM.comp.nome)}</span>` : `<img src="${SM.comp.url}" alt="Prévia do comprovante">`}
    <button type="button" class="sm-tirar" id="sm-tirar" aria-label="Tirar o comprovante">✕</button></div>`;
}

// Foto reduzida no celular (até 1600px, JPG). Mesma regra do comprovante das inscrições.
async function smPrepararImagem(arq) {
  let img;
  try { img = await createImageBitmap(arq); } catch {
    const url = URL.createObjectURL(arq);
    try { img = new Image(); img.src = url; await img.decode(); } catch { img = null; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  if (!img) {
    if (/jpe?g/i.test(arq.type) && arq.size <= 3 * 1024 * 1024) return arq;
    throw new Error('Não consegui abrir essa imagem. Tire um print do comprovante e escolha o print.');
  }
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
  const k = Math.min(1, 1600 / Math.max(w, h));
  const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0, cv.width, cv.height);
  const b = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.85));
  if (!b) throw new Error('O celular ficou sem memória para preparar a imagem. Feche outros aplicativos e tente de novo.');
  return b;
}

async function smFeito() {
  const b = $('#sm-feito');
  b.disabled = true;
  const alimento = SM.forma === 'alimento';
  let comprovante = null;
  if (SM.comp && !alimento) {
    b.textContent = 'Enviando o comprovante…';
    comprovante = `${crypto.randomUUID()}.${SM.comp.tipo}`;
    const up = await sb.storage.from('comprovantes-semear').upload(comprovante, SM.comp.blob, { contentType: SM.comp.tipo === 'pdf' ? 'application/pdf' : 'image/jpeg' });
    if (up.error) { smPainel(); return smToast('Não consegui enviar o comprovante. Confira a internet e tente de novo.'); }
  }
  const { data, error } = await sb.rpc('minha_semear_aviso', { p_token: id, p_tipo: SM.tipo, p_valor: alimento ? null : SM.valor || null, p_forma: SM.forma, p_itens: alimento ? String(SM.itens || '').trim().slice(0, 300) : '', ...(comprovante ? { p_comprovante: comprovante } : {}) });
  if (error || !data?.ok) { b.disabled = false; if (comprovante) smPainel(); return smToast(data?.motivo === 'limite' ? 'Você já avisou bastante hoje. Obrigado!' : 'Não consegui avisar agora. Confira a internet e tente de novo.'); }
  (SM.dados = SM.dados || {}).avisos = [...(SM.dados.avisos || []), { tipo: SM.tipo }];
  const forma = SM.forma;
  const levouComp = !!comprovante;
  SM.aberto = false; SM.valor = 0; SM.itens = ''; SM.comp = null;
  smRender();
  smFesta(forma, levouComp);
}

// Festa: frutos e corações caindo + agradecimento
function smFesta(forma = 'pix', levouComp = false) {
  const verso = SM_VERSOS[0];
  const f = document.createElement('div');
  f.className = 'sm-festa';
  const pecas = ['🍎', '🍇', '❤️', '🌱', '🍊', '🍒'];
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  f.innerHTML = (reduzir ? '' : Array.from({ length: 28 }, (_, i) => `<span style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.12}s;animation-duration:${2.2 + (i % 5) * 0.3}s">${pecas[i % pecas.length]}</span>`).join(''))
    + `<div class="sm-festa-card" role="dialog" aria-modal="true" aria-labelledby="sm-festa-t"><img src="img/mao-somos-um.png" alt=""><b id="sm-festa-t">Obrigado por semear!</b>
      <p>${forma === 'alimento' ? 'A sua doação vai abençoar famílias. A equipe da ação social já foi avisada.' : forma === 'pix' ? `A sua fidelidade ${anoNovoVisual() ? 'sustenta o <b>propósito de Deus</b> nesta casa' : 'faz a casa de Deus <b>frutificar</b>'}. ${levouComp ? 'O comprovante chegou na tesouraria.' : 'A tesouraria vai conferir e lançar.'}` : `A sua fidelidade ${anoNovoVisual() ? 'sustenta o <b>propósito de Deus</b> nesta casa' : 'faz a casa de Deus <b>frutificar</b>'}. A tesouraria já sabe que você vai contribuir no culto.`}</p>
      <p class="sm-mini">"${esc(verso[0])}" ${esc(verso[1])}</p>
      <button type="button" class="sm-btn" id="sm-festa-ok">Amém! 🙏</button></div>`;
  document.body.appendChild(f);
  $('#sm-festa-ok').focus();
  $('#sm-festa-ok').onclick = () => f.remove();
}
