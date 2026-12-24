// Mensagem de Natal e de Ano Novo na Minha Somos Um (pedido do Anderson, 24/12/2026).
// Aparece e some sozinha, todos os anos: Natal de 24 a 26/12; Ano Novo de 01 a 03/01 (data do aparelho).
// A mensagem vai para o WhatsApp ou Instagram como imagem 1080x1350, com convite para seguir o @mcsomosum.
// O link pessoal do membro NUNCA vai na mensagem: só o Instagram e a agenda pública.
// Para ver antes da data: minha.html?festa=natal ou minha.html?festa=ano-novo
// Usa do minha.html: $, esc, params.
const FESTA_INSTA = 'https://www.instagram.com/mcsomosum';
const FESTA_AGENDA = 'https://ministeriocristaosomosum.com.br/agenda';

// Tema da igreja em cada ano. Ano sem tema aqui usa a mensagem geral.
const FESTA_TEMAS = {
  2027: { frase: 'Que 2027 seja o Ano do Propósito na sua vida e na sua casa.',
    verso: 'Que nos salvou e chamou com uma santa vocação; não segundo as nossas obras, mas segundo o seu próprio propósito e graça que nos foi dada em Cristo Jesus, antes dos tempos dos séculos.', ref: '2 Timóteo 1:9 · ARC' },
};

// Os desenhos são SVG: o mesmo aparece no quadro e na imagem enviada.
const festaEstrelas = [[90, 90, 4], [190, 210, 3], [300, 70, 3], [390, 190, 4], [70, 330, 3], [480, 60, 3], [700, 200, 3], [900, 80, 4], [1000, 190, 3], [960, 330, 4], [250, 330, 3], [840, 260, 3]]
  .map(([x, y, r], i) => `<circle class="ft-pisca" style="--i:${i}" cx="${x}" cy="${y}" r="${r}" fill="#F4ECDD" opacity=".85"/>`).join('');
const FESTA_ARTE = {
  natal: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 600" width="1080" height="600" aria-hidden="true">
    <defs><linearGradient id="ftn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0D2A20"/><stop offset=".65" stop-color="#1F4D3A"/><stop offset="1" stop-color="#5E7A55"/></linearGradient>
    <radialGradient id="ftl"><stop offset="0" stop-color="#FFE3A3" stop-opacity=".95"/><stop offset=".35" stop-color="#FFD27A" stop-opacity=".35"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
    <linearGradient id="ftf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A3" stop-opacity=".55"/><stop offset="1" stop-color="#FFE3A3" stop-opacity=".08"/></linearGradient></defs>
    <rect width="1080" height="600" fill="url(#ftn)"/>${festaEstrelas}
    <path d="M540 150 L430 520 H650 Z" fill="url(#ftf)"/>
    <circle cx="540" cy="140" r="190" fill="url(#ftl)"/>
    <path d="M540 20 L552 126 L620 140 L552 154 L540 290 L528 154 L460 140 L528 126 Z" fill="#FFF3D2"/>
    <path d="M540 140 m-34 -34 L540 128 L574 106 L552 140 L574 174 L540 152 L506 174 L528 140 Z" fill="#FFE3A3"/>
    <path d="M0 470 Q230 380 470 470 T1080 430 V600 H0 Z" fill="#17392B"/>
    <circle cx="540" cy="490" r="150" fill="url(#ftl)"/>
    <path d="M400 420 L540 335 L680 420 L668 438 L540 361 L412 438 Z" fill="#2A1418"/>
    <path d="M430 425 h16 v115 h-16 Z M634 425 h16 v115 h-16 Z" fill="#2A1418"/>
    <path d="M492 482 Q540 512 588 482 L576 514 H504 Z" fill="#6B3A22"/><path d="M512 512 L496 542 M568 512 L584 542" stroke="#6B3A22" stroke-width="9" stroke-linecap="round"/>
    <path d="M504 482 Q540 456 582 482 Q540 502 504 482 Z" fill="#FFFBF3"/><circle cx="520" cy="474" r="12" fill="#D9A27C"/>
    <path d="M0 545 Q300 500 560 540 T1080 520 V600 H0 Z" fill="#0F2A20"/>
    <path d="M130 540 l38 -92 l38 92 Z M146 495 l22 -70 l22 70 Z M890 528 l44 -108 l44 108 Z M908 474 l26 -80 l26 80 Z" fill="#0B2119"/></svg>`,
  ano: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 600" width="1080" height="600" aria-hidden="true">
    <defs><linearGradient id="fta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7A58B"/><stop offset=".6" stop-color="#FBD9B4"/><stop offset="1" stop-color="#FFF1D6"/></linearGradient>
    <radialGradient id="fts"><stop offset="0" stop-color="#FFF6DF" stop-opacity=".95"/><stop offset="1" stop-color="#FFF6DF" stop-opacity="0"/></radialGradient></defs>
    <rect width="1080" height="600" fill="url(#fta)"/>
    ${Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12), g = 0.05, p = (x) => `${(540 - 900 * Math.cos(x)).toFixed(0)} ${(380 - 900 * Math.sin(x)).toFixed(0)}`; return `<path class="ft-pisca" style="--i:${i}" d="M540 380 L${p(a - g)} L${p(a + g)} Z" fill="#FFF6DF" opacity=".5"/>`; }).join('')}
    <circle cx="540" cy="370" r="270" fill="url(#fts)"/><circle cx="540" cy="370" r="128" fill="#CE0A0E"/>
    <path d="M0 400 Q200 320 420 385 T820 372 T1080 340 V600 H0 Z" fill="#4C7A5F"/>
    <path d="M0 470 Q260 385 540 425 T1080 440 V600 H0 Z" fill="#1F4D3A"/>
    <path d="M534 424 Q600 452 520 482 Q400 526 440 600 H700 Q600 530 612 484 Q622 446 548 424 Z" fill="#F4ECDD"/>
    <path d="M400 170 q-24 -16 -40 0 q24 -6 40 10 q16 -16 40 -10 q-16 -16 -40 0 Z M300 250 q-18 -12 -30 0 q18 -4 30 8 q12 -12 30 -8 q-12 -12 -30 0 Z M820 210 q-24 -16 -40 0 q24 -6 40 10 q16 -16 40 -10 q-16 -16 -40 0 Z" fill="#2A1418"/>
    <path d="M206 520 V430" stroke="#2A1418" stroke-width="12"/><circle cx="206" cy="400" r="54" fill="#173B2C"/><circle cx="166" cy="426" r="34" fill="#173B2C"/><circle cx="246" cy="426" r="34" fill="#173B2C"/>
    <g fill="#CE0A0E"><circle cx="190" cy="384" r="9"/><circle cx="226" cy="402" r="9"/><circle cx="172" cy="424" r="9"/><circle cx="212" cy="432" r="9"/><circle cx="246" cy="428" r="9"/></g></svg>`,
};

function festaDeHoje(d) {
  const ver = params.get('festa'), dia = d.getDate(), mes = d.getMonth();
  if (ver === 'natal' || (!ver && mes === 11 && dia >= 24 && dia <= 26)) {
    return { tipo: 'natal', emoji: '🎄', titulo: 'Feliz Natal',
      frase: 'O maior presente já chegou: Jesus nasceu! Que a paz dele encha a sua casa.',
      verso: 'Porque um menino nos nasceu, um filho nos foi dado [...]. E ele será chamado Maravilhoso Conselheiro, Deus Poderoso, Pai Eterno, Príncipe da Paz.', ref: 'Isaías 9:6 · NVI' };
  }
  if (ver === 'ano-novo' || (!ver && mes === 0 && dia <= 3)) {
    const ano = d.getFullYear() + (mes === 0 ? 0 : 1);
    return { tipo: 'ano', emoji: '🎆', titulo: `Feliz ${ano}`, ...(FESTA_TEMAS[ano] || {
      frase: 'Um novo ano começou, e Deus já está nele. Que seja um tempo de fé, paz e alegria na sua casa.',
      verso: 'As suas misericórdias são inesgotáveis. Renovam-se cada manhã; grande é a sua fidelidade!', ref: 'Lamentações 3:22-23 · NVI' }) };
  }
  return null;
}
const festaTexto = (f) => `${f.emoji} *${f.titulo}!*\n\n${f.frase}\n\n📖 "${f.verso}" (${f.ref.replace(' · ', ', ')})\n\n📸 Siga a nossa igreja no Instagram:\n${FESTA_INSTA}\n\n📅 Venha nos visitar:\n${FESTA_AGENDA}\n\nMinistério Cristão Somos Um – Resgatando Vidas ❤️`;

let festaNome = '';
function minhaFesta(nome) {
  if (nome) festaNome = nome;
  const caixa = $('#festa'), f = festaDeHoje(new Date()), chave = f ? f.titulo + festaNome : '';
  if (caixa.dataset.chave === chave) return; // já está certo: não redesenha
  caixa.dataset.chave = chave;
  if (!f) { caixa.innerHTML = ''; return; }
  caixa.innerHTML = `<div class="card festa">${FESTA_ARTE[f.tipo]}
    <div class="ft-corpo"><h3>${f.titulo}${festaNome ? ', ' + esc(festaNome) : ''}!</h3>
      <p class="ft-frase">${f.frase}</p>
      <blockquote class="ft-verso">${f.verso}<cite>${f.ref}</cite></blockquote>
      <button type="button" class="ft-bt" id="ft-enviar">💌 Enviar para família e amigos</button>
      <a class="ft-seguir" href="${FESTA_INSTA}" target="_blank" rel="noopener">📸 Seguir @mcsomosum no Instagram</a>
      <a class="ft-texto" href="https://api.whatsapp.com/send?text=${encodeURIComponent(festaTexto(f))}" target="_blank" rel="noopener">Enviar só o texto no WhatsApp</a>
    </div></div>`;
  $('#ft-enviar').onclick = (e) => festaEnviar(f, e.currentTarget);
}
// Página que ficou aberta de um dia para o outro: confere a data de novo
document.addEventListener('visibilitychange', () => { if (!document.hidden) minhaFesta(); });

// ---------- Imagem para enviar ----------
const festaImg = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
function festaLinhas(ctx, texto, larg) {
  const linhas = []; let cur = '';
  texto.split(' ').forEach((p) => { const t = cur ? cur + ' ' + p : p; if (!cur || ctx.measureText(t).width <= larg) cur = t; else { linhas.push(cur); cur = p; } });
  return linhas.concat(cur);
}
async function festaImagem(f) {
  const W = 1080, H = 1350, SERIF = "Fraunces, Georgia, 'Times New Roman', serif", SANS = "'Instrument Sans', system-ui, sans-serif";
  try { await Promise.all(['600 90px Fraunces', 'italic 500 30px Fraunces', "600 30px 'Instrument Sans'"].map((x) => document.fonts.load(x))); } catch (e) { /* usa a fonte do aparelho */ }
  const [arte, logo] = await Promise.all([festaImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(FESTA_ARTE[f.tipo])), festaImg('img/logo-somos-um.png')]);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#FFFBF3'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(arte, 0, 0, W, 600);
  ctx.textAlign = 'center';
  const escreve = (texto, fonte, cor, y, alt, larg) => { ctx.font = fonte; ctx.fillStyle = cor; festaLinhas(ctx, texto, larg).forEach((l) => { ctx.fillText(l, W / 2, y); y += alt; }); return y; };
  let y = escreve(f.titulo + '!', `600 104px ${SERIF}`, '#CE0A0E', 722, 100, W);
  y = escreve(f.frase, `500 38px ${SANS}`, '#2A1418', y - 28, 50, 860);
  y = escreve(f.verso, `italic 500 31px ${SERIF}`, '#6E615A', y + 18, 42, 860);
  escreve(f.ref, `700 27px ${SANS}`, '#1F4D3A', y + 8, 40, W);
  ctx.fillStyle = '#E6DAC4'; ctx.fillRect(110, 1138, W - 220, 2);
  ctx.drawImage(logo, 110, 1175, 341, 125);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6E615A'; ctx.font = `500 28px ${SANS}`; ctx.fillText('Siga a nossa igreja no Instagram', W - 110, 1222);
  ctx.fillStyle = '#CE0A0E'; ctx.font = `700 44px ${SANS}`; ctx.fillText('@mcsomosum', W - 110, 1276);
  const b = await new Promise((r) => cv.toBlob(r, 'image/png'));
  return new File([b], f.tipo === 'natal' ? 'feliz-natal.png' : 'feliz-ano-novo.png', { type: 'image/png' });
}
async function festaEnviar(f, bt) {
  const antes = bt.textContent; bt.disabled = true; bt.textContent = 'Preparando a imagem…';
  try {
    const arq = await festaImagem(f);
    if (navigator.canShare && navigator.canShare({ files: [arq] })) {
      await navigator.share({ files: [arq], text: festaTexto(f) }).catch(() => {}); // desistiu de enviar: tudo bem
    } else { // computador que não compartilha: baixa a imagem
      const a = document.createElement('a'); a.href = URL.createObjectURL(arq); a.download = arq.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      alert('A imagem foi baixada. Agora é só anexar no WhatsApp ou postar no Instagram.');
    }
  } catch (e) { alert('Não consegui preparar a imagem agora. Tente "Enviar só o texto no WhatsApp".');
  } finally { bt.disabled = false; bt.textContent = antes; }
}
