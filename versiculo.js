// Versículo do dia da página Minha Somos Um.
// 1º tenta o versículo do dia da internet (/api/versiculo → Bible Gateway, NVI).
// Se a internet ou o serviço falhar, usa a lista de reserva abaixo (muda todo dia também).
// Texto da reserva: Nova Versão Internacional (NVI), trechos curtos para uso não comercial.
const VERSICULOS_RESERVA = [
  ["O Senhor é o meu pastor; de nada terei falta.", "Salmos 23:1"],
  ["Deus é o nosso refúgio e a nossa fortaleza, auxílio sempre presente na adversidade.", "Salmos 46:1"],
  ["Entregue o seu caminho ao Senhor; confie nele, e ele agirá.", "Salmos 37:5"],
  ["A tua palavra é lâmpada que ilumina os meus passos e luz que clareia o meu caminho.", "Salmos 119:105"],
  ["Levanto os meus olhos para os montes e pergunto: De onde me vem o socorro? O meu socorro vem do Senhor, que fez os céus e a terra.", "Salmos 121:1-2"],
  ["O Senhor é a minha luz e a minha salvação; de quem terei temor? O Senhor é o meu forte refúgio; de quem terei medo?", "Salmos 27:1"],
  ["Provem, e vejam como o Senhor é bom. Como é feliz o homem que nele se refugia!", "Salmos 34:8"],
  ["Este é o dia em que o Senhor agiu; alegremo-nos e exultemos neste dia.", "Salmos 118:24"],
  ["Entregue suas preocupações ao Senhor, e ele o susterá; jamais permitirá que o justo venha a cair.", "Salmos 55:22"],
  ["Confie no Senhor de todo o seu coração e não se apóie em seu próprio entendimento; reconheça o Senhor em todos os seus caminhos, e ele endireitará as suas veredas.", "Provérbios 3:5-6"],
  ["Consagre ao Senhor tudo o que você faz, e os seus planos serão bem-sucedidos.", "Provérbios 16:3"],
  ["Mas aqueles que esperam no Senhor renovam as suas forças. Voam alto como águias; correm e não ficam exaustos, andam e não se cansam.", "Isaías 40:31"],
  ["Por isso não tema, pois estou com você; não tenha medo, pois sou o seu Deus. Eu o fortalecerei e o ajudarei; eu o segurarei com a minha mão direita vitoriosa.", "Isaías 41:10"],
  ["Tu, Senhor, guardarás em perfeita paz aquele cujo propósito está firme, porque em ti confia.", "Isaías 26:3"],
  ["Porque sou eu que conheço os planos que tenho para vocês, diz o Senhor, planos de fazê-los prosperar e não de lhes causar dano, planos de dar-lhes esperança e um futuro.", "Jeremias 29:11"],
  ["Graças ao grande amor do Senhor é que não somos consumidos, pois as suas misericórdias são inesgotáveis. Renovam-se cada manhã; grande é a sua fidelidade!", "Lamentações 3:22-23"],
  ["Não fui eu que lhe ordenei? Seja forte e corajoso! Não se apavore, nem desanime, pois o Senhor, o seu Deus, estará com você por onde você andar.", "Josué 1:9"],
  ["O Senhor, o seu Deus, está em seu meio, poderoso para salvar. Ele se regozijará em você; com o seu amor a renovará, ele se regozijará em você com brados de alegria.", "Sofonias 3:17"],
  ["O Senhor te abençoe e te guarde; o Senhor faça resplandecer o seu rosto sobre ti e te conceda graça; o Senhor volte para ti o seu rosto e te dê paz.", "Números 6:24-26"],
  ["Busquem, pois, em primeiro lugar o Reino de Deus e a sua justiça, e todas essas coisas lhes serão acrescentadas.", "Mateus 6:33"],
  ["Venham a mim, todos os que estão cansados e sobrecarregados, e eu lhes darei descanso.", "Mateus 11:28"],
  ["Assim brilhe a luz de vocês diante dos homens, para que vejam as suas boas obras e glorifiquem ao Pai de vocês, que está nos céus.", "Mateus 5:16"],
  ["Porque Deus tanto amou o mundo que deu o seu Filho Unigênito, para que todo o que nele crer não pereça, mas tenha a vida eterna.", "João 3:16"],
  ["Respondeu Jesus: Eu sou o caminho, a verdade e a vida. Ninguém vem ao Pai, a não ser por mim.", "João 14:6"],
  ["Eu sou a videira; vocês são os ramos. Se alguém permanecer em mim e eu nele, esse dará muito fruto; pois sem mim vocês não podem fazer coisa alguma.", "João 15:5"],
  ["Deixo-lhes a paz; a minha paz lhes dou. Não a dou como o mundo a dá. Não se perturbe o seu coração, nem tenham medo.", "João 14:27"],
  ["Eu lhes disse essas coisas para que em mim vocês tenham paz. Neste mundo vocês terão aflições; contudo, tenham ânimo! Eu venci o mundo.", "João 16:33"],
  ["Sabemos que Deus age em todas as coisas para o bem daqueles que o amam, dos que foram chamados de acordo com o seu propósito.", "Romanos 8:28"],
  ["Não se amoldem ao padrão deste mundo, mas transformem-se pela renovação da sua mente, para que sejam capazes de experimentar e comprovar a boa, agradável e perfeita vontade de Deus.", "Romanos 12:2"],
  ["Que o Deus da esperança os encha de toda alegria e paz, por sua confiança nele, para que vocês transbordem de esperança, pelo poder do Espírito Santo.", "Romanos 15:13"],
  ["Assim, permanecem agora estes três: a fé, a esperança e o amor. O maior deles, porém, é o amor.", "1 Coríntios 13:13"],
  ["Portanto, se alguém está em Cristo, é nova criação. As coisas antigas já passaram; eis que surgiram coisas novas!", "2 Coríntios 5:17"],
  ["Mas o fruto do Espírito é amor, alegria, paz, paciência, amabilidade, bondade, fidelidade, mansidão e domínio próprio. Contra essas coisas não há lei.", "Gálatas 5:22-23"],
  ["Pois vocês são salvos pela graça, por meio da fé, e isto não vem de vocês, é dom de Deus.", "Efésios 2:8"],
  ["Não andem ansiosos por coisa alguma, mas em tudo, pela oração e súplicas, e com ação de graças, apresentem seus pedidos a Deus. E a paz de Deus, que excede todo o entendimento, guardará o coração e a mente de vocês em Cristo Jesus.", "Filipenses 4:6-7"],
  ["Tudo posso naquele que me fortalece.", "Filipenses 4:13"],
  ["Tudo o que fizerem, façam de todo o coração, como para o Senhor, e não para os homens.", "Colossenses 3:23"],
  ["Ora, a fé é a certeza daquilo que esperamos e a prova das coisas que não vemos.", "Hebreus 11:1"],
  ["Se algum de vocês tem falta de sabedoria, peça-a a Deus, que a todos dá livremente, de boa vontade; e lhe será concedida.", "Tiago 1:5"],
  ["Lancem sobre ele toda a sua ansiedade, porque ele tem cuidado de vocês.", "1 Pedro 5:7"],
  ["Nós amamos porque ele nos amou primeiro.", "1 João 4:19"],
  ["É como árvore plantada à beira de águas correntes: dá fruto no tempo certo e suas folhas não murcham. Tudo o que ele faz prospera!", "Salmos 1:3"],
  ["Vocês não me escolheram, mas eu os escolhi para irem e darem fruto, fruto que permaneça, a fim de que o Pai lhes conceda o que pedirem em meu nome.", "João 15:16"],
  ["Jesus Cristo é o mesmo, ontem, hoje e para sempre.", "Hebreus 13:8"]
];

(function () {
  const caixa = document.getElementById('versiculo');
  if (!caixa) return;
  const escV = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const d = new Date();
  const diaTxt = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const diaNum = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

  function mostrar(v) {
    const msg = `"${v.texto}" (${v.referencia}${v.versao ? ', ' + v.versao : ''})\n\n📖 Versículo do dia · Ministério Cristão Somos Um\nResgatando Vidas ❤️ · instagram.com/mcsomosum`;
    caixa.innerHTML = `<div class="card versiculo">
      <div class="vs-rotulo">📖 Versículo do dia</div>
      <blockquote class="vs-texto">${escV(v.texto)}</blockquote>
      <div class="vs-ref">${escV(v.referencia)}${v.versao ? ' <span>· ' + escV(v.versao) + '</span>' : ''}</div>
      <div class="vs-acoes">
        <button type="button" class="vs-zap vs-img">📲 Enviar imagem no WhatsApp</button>
        <a class="vs-zap vs-txt" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Só o texto</a>
      </div>
    </div>`;
    caixa.querySelector('.vs-img').onclick = (e) => enviarImagem(v, msg, e.currentTarget);
  }

  // ---------- Imagem do versículo com a logo da Somos Um (para o WhatsApp) ----------
  const LOGO = new Image(); LOGO.src = 'img/logo-somos-um.png';
  const carregou = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = () => r(); }));
  function quebrar(ctx, t, larg) {
    const linhas = []; let cur = '';
    String(t).split(/\s+/).forEach((w) => { const tt = (cur + ' ' + w).trim(); if (ctx.measureText(tt).width <= larg || !cur) cur = tt; else { linhas.push(cur); cur = w; } });
    if (cur) linhas.push(cur);
    return linhas;
  }
  async function desenhar(v) {
    const W = 1080, H = 1350, SERIF = "'Fraunces', Georgia, 'Times New Roman', serif", SANS = "'Instrument Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    try { await Promise.all([document.fonts.load(`italic 500 60px Fraunces`), document.fonts.load(`700 30px 'Instrument Sans'`)]); } catch (e) { /* usa a fonte do aparelho */ }
    await carregou(LOGO);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    // papel
    ctx.fillStyle = '#F4ECDD'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFFBF3'; ctx.strokeStyle = '#E6DAC4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(60, 60, W - 120, H - 120, 44) : ctx.rect(60, 60, W - 120, H - 120); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    // rótulo + data
    ctx.fillStyle = '#1F4D3A'; ctx.font = `700 30px ${SANS}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '7px';
    ctx.fillText('VERSÍCULO DO DIA', W / 2, 175);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    const hj = new Date();
    ctx.fillStyle = '#6E615A'; ctx.font = `500 28px ${SANS}`;
    ctx.fillText(hj.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 222);
    // fruto vermelho com filetes
    ctx.fillStyle = '#E6DAC4'; ctx.fillRect(W / 2 - 110, 262, 80, 2); ctx.fillRect(W / 2 + 30, 262, 80, 2);
    ctx.fillStyle = '#CE0A0E'; ctx.beginPath(); ctx.arc(W / 2, 263, 8, 0, Math.PI * 2); ctx.fill();
    // texto: diminui a letra até caber
    const topo = 330, base = 1000, larg = W - 260;
    let tam = 66, linhas;
    for (; tam >= 30; tam -= 2) { ctx.font = `italic 500 ${tam}px ${SERIF}`; linhas = quebrar(ctx, v.texto, larg); if (linhas.length * tam * 1.38 <= base - topo - 90) break; }
    const alt = linhas.length * tam * 1.38;
    let y = topo + (base - topo - 90 - alt) / 2 + tam;
    ctx.fillStyle = '#2A1418'; ctx.font = `italic 500 ${tam}px ${SERIF}`;
    linhas.forEach((l) => { ctx.fillText(l, W / 2, y); y += tam * 1.38; });
    ctx.fillStyle = '#CE0A0E'; ctx.font = `700 40px ${SANS}`;
    ctx.fillText(v.referencia + (v.versao ? ' · ' + v.versao : ''), W / 2, y + 40);
    // logo + Instagram
    ctx.fillStyle = '#E6DAC4'; ctx.fillRect(160, 1040, W - 320, 2);
    if (LOGO.naturalWidth) { const lh = 150, lw = lh * LOGO.naturalWidth / LOGO.naturalHeight; ctx.drawImage(LOGO, (W - lw) / 2, 1075, lw, lh); }
    ctx.fillStyle = '#6E615A'; ctx.font = `600 26px ${SANS}`; ctx.fillText('@mcsomosum', W / 2, 1262);
    return new Promise((r) => cv.toBlob((b) => r(new File([b], 'versiculo-do-dia.png', { type: 'image/png' })), 'image/png'));
  }
  async function enviarImagem(v, msg, btn) {
    const txt = btn.textContent; btn.disabled = true; btn.textContent = 'Preparando a imagem…';
    try {
      const f = await desenhar(v);
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f], text: msg }).catch(() => {});
      } else { // computador sem compartilhar: baixa a imagem para anexar no WhatsApp
        const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        alert('A imagem foi baixada. Abra o WhatsApp e anexe a imagem "versiculo-do-dia".');
      }
    } finally { btn.disabled = false; btn.textContent = txt; }
  }
  window.versiculoImagem = desenhar; // usado só para gerar prévias
  const reserva = () => { const [texto, referencia] = VERSICULOS_RESERVA[diaNum % VERSICULOS_RESERVA.length]; return { texto, referencia, versao: 'NVI' }; };

  // Já buscou hoje neste aparelho? Mostra na hora, sem esperar a internet.
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem('versiculo_dia') || 'null'); } catch (e) { /* sem localStorage */ }
  if (guardado && guardado.dia === diaTxt && guardado.v) { mostrar(guardado.v); return; }

  caixa.innerHTML = '<div class="card versiculo"><div class="vs-rotulo">📖 Versículo do dia</div><span class="vazio">Carregando…</span></div>';
  const ctrl = 'AbortController' in window ? new AbortController() : null;
  const tempo = setTimeout(() => ctrl && ctrl.abort(), 6000);
  fetch('/api/versiculo', ctrl ? { signal: ctrl.signal } : {})
    .then((r) => (r.ok ? r.json() : null))
    .then((v) => {
      if (!v || !v.texto || !v.referencia || v.texto.length > 900) { mostrar(reserva()); return; }
      v = { texto: v.texto, referencia: v.referencia, versao: v.versao || '' };
      mostrar(v);
      try { localStorage.setItem('versiculo_dia', JSON.stringify({ dia: diaTxt, v })); } catch (e) { /* ok */ }
    })
    .catch(() => mostrar(reserva()))
    .finally(() => clearTimeout(tempo));
})();
