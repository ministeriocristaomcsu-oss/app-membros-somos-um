// Mensagens das datas festivas na Minha Somos Um (pedidos do Anderson, 24/12/2026).
// Aparecem e somem sozinhas, todos os anos (data do aparelho). As datas e os textos ficam em festas-datas.js; os desenhos, em festas-arte.js.
// A mensagem vai para o WhatsApp ou Instagram como imagem 1080x1350, com convite para seguir o @mcsomosum.
// O link pessoal do membro NUNCA vai na mensagem: só o Instagram e a agenda pública.
// Para ver antes da data: minha.html?festa=natal, ?festa=pascoa, ?festa=maes... (o id de cada uma está em festas-datas.js)
// Usa do minha.html: $, esc, params.
const FESTA_INSTA = 'https://www.instagram.com/mcsomosum';
const FESTA_AGENDA = 'https://ministeriocristaosomosum.com.br/agenda';

const festaTexto = (f) => `${f.emoji} *${f.titulo}!*\n\n${f.frase}\n\n📖 "${f.verso}" (${f.ref.replace(' · ', ', ')})\n\n📸 Siga a nossa igreja no Instagram:\n${FESTA_INSTA}\n\n📅 Venha nos visitar:\n${FESTA_AGENDA}\n\nMinistério Cristão Somos Um – Resgatando Vidas ❤️`;

let festaNome = '';
function minhaFesta(nome) {
  if (nome) festaNome = nome;
  const caixa = $('#festa'), f = festaDoDia(new Date(), params.get('festa')), chave = f ? f.titulo + festaNome : '';
  if (caixa.dataset.chave === chave) return; // já está certo: não redesenha
  caixa.dataset.chave = chave;
  if (!f) { caixa.innerHTML = ''; return; }
  caixa.innerHTML = `<div class="card festa">${FESTA_ARTE[f.id]}
    <div class="ft-corpo"><h3>${f.titulo}${f.comNome && festaNome ? ', ' + esc(festaNome) : ''}!</h3>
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
  const [arte, logo] = await Promise.all([festaImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(FESTA_ARTE[f.id])), festaImg('img/logo-somos-um.png')]);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#FFFBF3'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(arte, 0, 0, W, 600);
  ctx.textAlign = 'center';
  const escreve = (texto, fonte, cor, y, alt, larg) => { ctx.font = fonte; ctx.fillStyle = cor; festaLinhas(ctx, texto, larg).forEach((l) => { ctx.fillText(l, W / 2, y); y += alt; }); return y; };
  // Título grande diminui até caber numa linha; versículo comprido diminui até não encostar no rodapé
  let tam = 104; do ctx.font = `600 ${tam}px ${SERIF}`; while (ctx.measureText(f.titulo + '!').width > 960 && (tam -= 4) > 40);
  let y = escreve(f.titulo + '!', `600 ${tam}px ${SERIF}`, '#CE0A0E', 722, 100, W);
  y = escreve(f.frase, `500 38px ${SANS}`, '#2A1418', y - 28, 50, 860);
  let tv = 40; do ctx.font = `italic 500 ${tv}px ${SERIF}`; while (y + 18 + festaLinhas(ctx, f.verso, 860).length * tv * 1.35 > 1096 && (tv -= 1) > 24);
  y = escreve(f.verso, `italic 500 ${tv}px ${SERIF}`, '#6E615A', y + 18, tv * 1.35, 860);
  escreve(f.ref, `700 27px ${SANS}`, '#1F4D3A', y + 8, 40, W);
  ctx.fillStyle = '#E6DAC4'; ctx.fillRect(110, 1138, W - 220, 2);
  ctx.drawImage(logo, 110, 1175, 341, 125);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6E615A'; ctx.font = `500 28px ${SANS}`; ctx.fillText('Siga a nossa igreja no Instagram', W - 110, 1222);
  ctx.fillStyle = '#CE0A0E'; ctx.font = `700 44px ${SANS}`; ctx.fillText('@mcsomosum', W - 110, 1276);
  const b = await new Promise((r) => cv.toBlob(r, 'image/png'));
  return new File([b], `somos-um-${f.id}.png`, { type: 'image/png' });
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
