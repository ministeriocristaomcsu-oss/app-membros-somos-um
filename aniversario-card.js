// Card (imagem PNG) dos aniversariantes do dia, para mandar no grupo de WhatsApp da igreja.
// Usa as fotos do cadastro (links assinados do usuário logado). Quem não autorizou imagem pública
// ou não tem foto aparece com as iniciais.
const AC_LOGO = new Image(); AC_LOGO.src = 'img/logo-somos-um.png';
const AC_MAO = new Image(); AC_MAO.src = 'img/mao-somos-um.png';
const AC_VERM = '#CE0A0E';

function acCarregarImg(img) { return img.complete && img.naturalWidth ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = () => r(); }); }
async function acFoto(m) {
  if (!m || !m.foto || m.autoriza_imagem_publica === false) return null;
  const url = fotoUrls[m.foto]; if (!url) return null;
  try { const b = await (await fetch(url)).blob(); return await createImageBitmap(b); } catch (e) { return null; }
}
function acQuebra(ctx, t, larg, max) {
  const o = []; let cur = '';
  String(t).split(/\s+/).forEach((w) => { const tr = (cur + ' ' + w).trim(); if (ctx.measureText(tr).width <= larg || !cur) cur = tr; else { o.push(cur); cur = w; } });
  if (cur) o.push(cur);
  if (o.length > max) { const r = o.slice(0, max); r[max - 1] += ' ' + o.slice(max).join(' '); return r; }
  return o;
}

function acCirculo(ctx, cx, cy, r, f, m, T) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
  ctx.beginPath(); ctx.arc(cx, cy, r + 15, 0, Math.PI * 2); ctx.fillStyle = AC_VERM; ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r + 10, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const d = r * 2;
  if (f) { const s = Math.max(d / f.width, d / f.height); ctx.drawImage(f, cx - f.width * s / 2, cy - f.height * s / 2, f.width * s, f.height * s); }
  else { ctx.fillStyle = AC_VERM; ctx.fillRect(cx - r, cy - r, d, d); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.font = `700 ${Math.round(d * 0.38)}px ${T}`; ctx.fillText(iniciais(m.nome).toUpperCase(), cx, cy + 4); ctx.textBaseline = 'top'; }
  ctx.restore();
}

async function acDesenhar(cv, evs, dia) {
  await Promise.all([acCarregarImg(AC_LOGO), acCarregarImg(AC_MAO)]);
  // nas bodas, o card mostra os dois (cada um com a sua foto ou as suas iniciais)
  const fotos = await Promise.all(evs.map((e) => acFoto(e.membro)));
  const fotosConj = await Promise.all(evs.map((e) => (e.tipo === 'casamento' && e.conjuge ? acFoto(e.conjuge) : null)));
  const W = 1080, F = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', T = 'Georgia,"Times New Roman",serif';
  const n = evs.length, cols = n === 1 ? 1 : n <= 4 ? 2 : 3, linhas = Math.ceil(n / cols);
  const av = n === 1 ? 340 : n <= 4 ? 250 : 190, colW = (W - 80) / cols, nomeF = n <= 4 ? 42 : 34;
  const ctx = cv.getContext('2d');
  // altura de cada linha de pessoas depende de quantas linhas os nomes ocupam
  ctx.font = `800 ${nomeF}px ${F}`;
  const nomes = evs.map((e) => acQuebra(ctx, e.tipo === 'casamento' ? nomeEvento(e) : e.membro.nome, colW - 40, 3));
  const altLinha = [];
  for (let l = 0; l < linhas; l++) altLinha.push(av + 40 + Math.max(...nomes.slice(l * cols, l * cols + cols).map((x) => x.length)) * (nomeF + 8) + (evs.slice(l * cols, l * cols + cols).some((e) => e.tipo === 'casamento') ? 70 : 30));
  const TOPO = 420, H = TOPO + 14 + 60 + altLinha.reduce((a, b) => a + b, 0) + 200 + 170;
  cv.width = W; cv.height = H;

  ctx.fillStyle = '#faf8f6'; ctx.fillRect(0, 0, W, H);
  // faixa preta do topo com a mão em marca d'água
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, TOPO);
  if (AC_MAO.naturalWidth) { ctx.save(); ctx.globalAlpha = 0.13; ctx.filter = 'brightness(0) invert(1)'; ctx.drawImage(AC_MAO, W - 360, -30, 420, 420 * AC_MAO.naturalHeight / AC_MAO.naturalWidth); ctx.restore(); }
  ctx.fillStyle = AC_VERM; ctx.fillRect(0, TOPO, W, 14);
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const soCasamento = evs.every((e) => e.tipo === 'casamento'), soAniv = evs.every((e) => e.tipo === 'aniversario');
  ctx.fillStyle = '#ff4d50'; ctx.font = `700 30px ${F}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
  ctx.fillText(soCasamento ? 'BODAS DE HOJE' : 'HOJE TEM FESTA', W / 2, 62);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.fillStyle = '#fff'; ctx.font = `700 ${soAniv ? 112 : 120}px ${T}`;
  ctx.fillText(soAniv ? 'Feliz Aniversário!' : 'Parabéns!', W / 2, 120, W - 60);
  const sem = dia.toLocaleDateString('pt-BR', { weekday: 'long' }).split('-')[0];
  ctx.fillStyle = '#ddd'; ctx.font = `400 38px ${F}`;
  ctx.fillText(`${sem[0].toUpperCase() + sem.slice(1)}, ${fmtData(dia)} de ${dia.getFullYear()}`, W / 2, 278);

  // pessoas
  let y = TOPO + 14 + 60;
  evs.forEach((e, i) => {
    const l = Math.floor(i / cols), c = i % cols, naLinha = Math.min(cols, n - l * cols);
    if (c === 0 && l > 0) y += altLinha[l - 1];
    const x0 = 40 + (W - 80 - naLinha * colW) / 2 + c * colW, cx = x0 + colW / 2, cy = y + av / 2;
    const pessoas = e.tipo === 'casamento' && e.conjuge ? [[e.membro, fotos[i]], [e.conjuge, fotosConj[i]]] : [[e.membro, fotos[i]]];
    // casal: dois círculos menores lado a lado, um pouco sobrepostos
    const r = pessoas.length === 2 ? Math.min(av * 0.4, (colW - 60) / 3.6) : av / 2;
    const passo = pessoas.length === 2 ? r * 1.7 : 0;
    pessoas.forEach(([pm, f], k) => acCirculo(ctx, cx + (k - (pessoas.length - 1) / 2) * passo, cy + (pessoas.length === 2 ? av / 2 - r : 0), r, f, pm, T));
    let ty = y + av + 40;
    ctx.fillStyle = '#111'; ctx.font = `800 ${nomeF}px ${F}`;
    nomes[i].forEach((t) => { ctx.fillText(t, cx, ty); ty += nomeF + 8; });
    // a idade não aparece no card (pedido do Anderson); nas bodas mostra os anos de casados
    if (e.tipo === 'casamento') { ctx.fillStyle = AC_VERM; ctx.font = `700 ${Math.round(nomeF * 0.8)}px ${F}`; ctx.fillText(`💍 ${e.quantos} ${e.quantos === 1 ? 'ano' : 'anos'} de casados`, cx, ty + 6); }
  });
  y += altLinha[linhas - 1] + 10;

  // versículo
  ctx.fillStyle = '#333'; ctx.font = `italic 400 36px ${T}`;
  const verso = acQuebra(ctx, '“O Senhor te abençoe e te guarde; o Senhor faça resplandecer o seu rosto sobre ti.”', W - 180, 3);
  verso.forEach((t) => { ctx.fillText(t, W / 2, y); y += 50; });
  ctx.fillStyle = AC_VERM; ctx.font = `700 26px ${F}`; ctx.fillText('Números 6:24-25', W / 2, y + 10);
  if (AC_LOGO.naturalWidth) { const lh = 120, lw = lh * AC_LOGO.naturalWidth / AC_LOGO.naturalHeight; ctx.drawImage(AC_LOGO, (W - lw) / 2, H - lh - 40, lw, lh); }
}

// Um card separado para cada aniversário (pessoa) e cada bodas (casal), para mandar um por um.
function acNomeArquivo(e, dia) {
  const base = (e.tipo === 'casamento' ? 'bodas_' : 'aniversario_') + (e.tipo === 'casamento' ? nomeEvento(e) : e.membro.nome);
  const slug = base.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60);
  return `${slug}_${String(dia.getDate()).padStart(2, '0')}-${String(dia.getMonth() + 1).padStart(2, '0')}-${dia.getFullYear()}.png`;
}
async function abrirCardAniversario() {
  const dia = hoje(), evs = eventosEntre(dia, 1);
  if (!evs.length) return toast('Nenhum aniversário hoje.');
  const semFoto = evs.some((e) => [e.membro, e.tipo === 'casamento' ? e.conjuge : null].some((m) => m && (m.autoriza_imagem_publica === false || !m.foto)));
  const varios = evs.length > 1;
  const fundo = document.createElement('div');
  fundo.id = 'card-aniv';
  fundo.innerHTML = `<div class="folha" role="dialog" aria-modal="true">
    <div class="topo-card"><strong>${varios ? `${evs.length} cards, um para cada` : 'Card do aniversário'}</strong><button class="btn btn-sec" data-x>Fechar</button></div>
    <p class="dica">${varios ? 'Cada card tem os seus botões, para enviar um por um. ' : ''}${semFoto ? 'Quem não tem foto ou não autorizou imagem aparece com as iniciais.' : 'Confira e envie no grupo da igreja.'}</p>
    ${evs.map((e, i) => `<div class="card-um" data-i="${i}">
      ${varios ? `<div class="rotulo">${e.tipo === 'casamento' ? '💍' : '🎂'} ${esc(e.tipo === 'casamento' ? nomeEvento(e) : e.membro.nome)}</div>` : ''}
      <canvas width="1080" height="1350" aria-label="Card de ${esc(e.tipo === 'casamento' ? nomeEvento(e) : e.membro.nome)}"></canvas>
      <div class="acoes"><button class="btn btn-sec" data-baixar>Baixar</button><button class="btn btn-wa" data-partilhar>Compartilhar</button></div>
    </div>`).join('')}
  </div>`;
  document.body.appendChild(fundo);
  const fechar = () => fundo.remove();
  fundo.querySelector('[data-x]').onclick = fechar;
  fundo.addEventListener('click', (e) => { if (e.target === fundo) fechar(); });
  fundo.querySelectorAll('.card-um').forEach((bl) => {
    const e = evs[Number(bl.dataset.i)], cv = bl.querySelector('canvas');
    const pronto = acDesenhar(cv, [e], dia), nome = acNomeArquivo(e, dia);
    const arquivo = () => pronto.then(() => new Promise((r) => cv.toBlob((b) => r(new File([b], nome, { type: 'image/png' })), 'image/png')));
    bl.querySelector('[data-baixar]').onclick = () => arquivo().then((f) => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
    bl.querySelector('[data-partilhar]').onclick = () => arquivo().then((f) => {
      if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {});
      else toast('Este aparelho não compartilha imagem direto. Use "Baixar".');
    });
  });
}
document.addEventListener('click', (e) => { if (e.target.closest('#hj-card')) abrirCardAniversario(); });
