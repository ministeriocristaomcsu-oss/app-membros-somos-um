// 20/12/2026 · Retrospectiva do ano (Painel do pastor → "🎉 Retrospectiva").
// Slides 16:9 (1920x1080) desenhados em canvas, para passar no telão da reunião geral ou mandar no WhatsApp.
// Números: cadastro (membros, batismos, visitantes, aceitaram Jesus, faixas) + função retrospectiva_igreja(ano)
// (escalas, presença, apresentações, eventos, oração, leitura, testemunhos). Slide com zero não aparece.
// Usa do index.html: estado, sb, $, toast, ehMembro, faixa, FAIXAS, idade.

const RT_VERM = '#CE0A0E';
const RT_LOGO = new Image(); RT_LOGO.src = 'img/logo-somos-um.png';
const RT_MAO = new Image(); RT_MAO.src = 'img/mao-somos-um.png';
const rt = { ano: null, slides: [], i: 0 };
const rtNum = (n) => Number(n || 0).toLocaleString('pt-BR');
const rtPlural = (n, um, varios) => (Number(n) === 1 ? um : varios);

// Números que vêm só do cadastro (funciona mesmo sem o SQL novo)
function rtDoCadastro(ano) {
  const a = String(ano);
  const ativos = estado.membros.filter((m) => m.situacao === 'ativo');
  const aceitouM = estado.membros.filter((m) => String(m.aceitou_jesus || '').startsWith(a)).length;
  const aceitouV = estado.visitantes.filter((v) => String(v.aceitou_jesus || '').startsWith(a) && !v.membro_id).length;
  return {
    membros: ativos.filter(ehMembro).length,
    novos: estado.membros.filter((m) => ehMembro(m) && String(m.criado_em || '').startsWith(a)).length,
    batismos: estado.membros.filter((m) => String(m.data_batismo || '').startsWith(a)).length,
    visitantes: estado.visitantes.filter((v) => String(v.primeira_visita || '').startsWith(a)).length,
    aceitou: aceitouM + aceitouV,
    faixas: Object.keys(FAIXAS).map((k) => ({ k, n: ativos.filter((m) => faixa(m) === k).length })),
  };
}

function rtMontar(ano, c, b) {
  b = b || {};
  const s = [];
  s.push({ capa: true });
  if (c.membros) s.push({ ico: '❤️', num: c.membros, rot: rtPlural(c.membros, 'membro ativo', 'membros ativos'), sub: c.novos ? `${rtNum(c.novos)} ${rtPlural(c.novos, 'cadastro', 'cadastros')} no app em ${ano}` : 'Uma só família em Cristo' });
  if (c.aceitou) s.push({ ico: '✝️', num: c.aceitou, rot: rtPlural(c.aceitou, 'vida entregue a Jesus', 'vidas entregues a Jesus'), sub: 'Há alegria no céu por um pecador que se arrepende · Lucas 15:10' });
  if (c.batismos || b.apresentacoes) s.push({ ico: '💧', num: c.batismos || b.apresentacoes, rot: c.batismos ? rtPlural(c.batismos, 'batismo nas águas', 'batismos nas águas') : rtPlural(b.apresentacoes, 'criança apresentada ao Senhor', 'crianças apresentadas ao Senhor'),
    sub: c.batismos && b.apresentacoes ? `e ${rtNum(b.apresentacoes)} ${rtPlural(b.apresentacoes, 'criança apresentada', 'crianças apresentadas')} ao Senhor` : 'Glória a Deus por cada vida!' });
  if (c.visitantes) s.push({ ico: '🤝', num: c.visitantes, rot: rtPlural(c.visitantes, 'visitante recebido', 'visitantes recebidos'), sub: 'Cada um foi acolhido e acompanhado' });
  if (b.servicos) s.push({ ico: '🙌', num: b.servicos, rot: 'vezes que alguém serviu', sub: `${rtNum(b.servidores)} ${rtPlural(b.servidores, 'voluntário', 'voluntários')} em ${rtNum(b.cultos_escala)} ${rtPlural(b.cultos_escala, 'culto', 'cultos')} com escala` });
  if (b.inscritos) s.push({ ico: '🎉', num: b.inscritos, rot: 'pessoas nos nossos eventos', sub: `${rtNum(b.eventos)} ${rtPlural(b.eventos, 'evento', 'eventos')} com inscrição pelo app` });
  if (b.pessoas_presentes) s.push({ ico: '⛪', num: b.pessoas_presentes, rot: 'pessoas marcaram presença', sub: `${rtNum(b.presencas)} presenças em ${rtNum(b.encontros)} ${rtPlural(b.encontros, 'encontro', 'encontros')} pelo QR code` });
  const jov = c.faixas.filter((f) => f.n);
  if (jov.length) s.push({ ico: '🌱', num: jov.reduce((t, f) => t + f.n, 0), rot: 'crianças, adolescentes e jovens', sub: jov.map((f) => `${FAIXAS[f.k].emoji} ${rtNum(f.n)} ${FAIXAS[f.k].nome}`).join('   ') });
  if (b.oracoes) s.push({ ico: '🙏', num: b.oracoes, rot: rtPlural(b.oracoes, 'pedido de oração', 'pedidos de oração'), sub: b.oracoes_respondidas ? `${rtNum(b.oracoes_respondidas)} já ${rtPlural(b.oracoes_respondidas, 'respondido', 'respondidos')} por Deus` : 'Levados ao Pai em oração' });
  if (b.capitulos) s.push({ ico: '📖', num: b.capitulos, rot: 'capítulos lidos no plano de leitura', sub: `${rtNum(b.leitores)} ${rtPlural(b.leitores, 'pessoa lendo', 'pessoas lendo')} a Palavra` });
  if (b.testemunhos) s.push({ ico: '✨', num: b.testemunhos, rot: rtPlural(b.testemunhos, 'testemunho', 'testemunhos'), sub: 'Deus agindo na vida da Sua igreja' });
  s.push({ fim: true });
  return s;
}

// ---------- Desenho de um slide (1920x1080) ----------
const rtCarregou = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = () => r(); }));
async function rtDesenhar(sl, ano, n, total) {
  await Promise.all([rtCarregou(RT_LOGO), rtCarregou(RT_MAO), document.fonts?.ready]);
  const W = 1920, H = 1080, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const F = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  if (sl.capa || sl.fim) {
    x.fillStyle = '#111'; x.fillRect(0, 0, W, H);
    x.fillStyle = RT_VERM; x.fillRect(0, H - 24, W, 24);
    if (RT_MAO.naturalWidth) { const h = 300, w = RT_MAO.naturalWidth * h / RT_MAO.naturalHeight; x.drawImage(RT_MAO, W / 2 - w / 2, 120, w, h); }
    x.fillStyle = '#fff';
    if (sl.capa) {
      x.font = `600 46px ${F}`; x.fillText('RETROSPECTIVA', W / 2, 530);
      x.font = `800 230px ${F}`; x.fillText(String(ano), W / 2, 760);
      x.fillStyle = RT_VERM; x.font = `800 64px ${F}`; x.fillText(anoTema(ano).nome.toUpperCase(), W / 2, 870);
      x.fillStyle = '#bbb'; x.font = `500 36px ${F}`; x.fillText('Ministério Cristão Somos Um · Resgatando Vidas', W / 2, 960);
    } else {
      x.font = `italic 600 64px Georgia, serif`; x.fillText('"Até aqui o Senhor nos ajudou."', W / 2, 560);
      x.fillStyle = '#bbb'; x.font = `500 38px ${F}`; x.fillText('1 Samuel 7:12', W / 2, 630);
      x.fillStyle = '#fff'; x.font = `800 84px ${F}`; x.fillText(`Rumo a ${ano + 1}! 🙌`, W / 2, 800);
      x.fillStyle = '#bbb'; x.font = `500 34px ${F}`; x.fillText('Obrigado a cada um que serviu, orou, ofertou e acolheu.  @mcsomosum', W / 2, 900);
    }
    return cv;
  }
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  x.fillStyle = RT_VERM; x.fillRect(0, 0, 28, H);
  x.font = `120px ${F}`; x.fillText(sl.ico, W / 2, 250);
  x.fillStyle = RT_VERM; x.font = `800 300px ${F}`; x.fillText(rtNum(sl.num), W / 2, 590);
  x.fillStyle = '#111'; x.font = `700 76px ${F}`; x.fillText(sl.rot, W / 2, 720);
  x.fillStyle = '#555'; x.font = `500 42px ${F}`; x.fillText(sl.sub || '', W / 2, 810, W - 240);
  x.fillStyle = '#999'; x.font = `600 30px ${F}`; x.textAlign = 'left'; x.fillText(`RETROSPECTIVA ${ano} · ${anoTema(ano).nome.toUpperCase()}`, 90, H - 70);
  x.textAlign = 'right'; x.fillText(`${n} / ${total}`, W - 90, H - 70);
  if (RT_LOGO.naturalWidth) { const h = 110, w = RT_LOGO.naturalWidth * h / RT_LOGO.naturalHeight; x.drawImage(RT_LOGO, W - 90 - w, 50, w, h); }
  return cv;
}

// ---------- Tela cheia com os slides ----------
async function rtAbrir(ano) {
  rt.ano = ano; rt.i = 0;
  const { data, error } = await sb.rpc('retrospectiva_igreja', { p_ano: ano });
  if (error) toast('Parte dos números precisa do SQL 2026-12-20-retrospectiva.sql. Mostrando o que o cadastro já tem.');
  rt.slides = rtMontar(ano, rtDoCadastro(ano), error ? null : data);
  let tela = $('#rt-tela');
  if (!tela) {
    tela = document.createElement('div');
    tela.id = 'rt-tela';
    tela.style.cssText = 'position:fixed;inset:0;z-index:200;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:12px';
    document.body.appendChild(tela);
  }
  tela.innerHTML = `<div id="rt-slide" style="width:min(100%,calc((100vh - 90px) * 16 / 9));aspect-ratio:16/9;cursor:pointer"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
      <button class="btn btn-sec" id="rt-ant" aria-label="Anterior">‹</button>
      <button class="btn btn-sec" id="rt-prox" aria-label="Próximo">›</button>
      <button class="btn btn-sec" id="rt-cheia">⛶ Tela cheia</button>
      <button class="btn btn-sec" id="rt-baixar">⬇ Baixar imagem</button>
      <button class="btn btn-sec" id="rt-fechar">✕ Fechar</button></div>`;
  $('#rt-ant').onclick = () => rtIr(-1);
  $('#rt-prox').onclick = $('#rt-slide').onclick = () => rtIr(1);
  $('#rt-cheia').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : tela.requestFullscreen?.().catch(() => {}));
  $('#rt-baixar').onclick = rtBaixar;
  $('#rt-fechar').onclick = rtFechar;
  document.addEventListener('keydown', rtTecla);
  rtMostrar();
}
async function rtMostrar() {
  const cv = await rtDesenhar(rt.slides[rt.i], rt.ano, rt.i + 1, rt.slides.length);
  cv.style.cssText = 'width:100%;height:100%;border-radius:10px;display:block';
  const el = $('#rt-slide');
  if (el) { el.innerHTML = ''; el.appendChild(cv); el.dataset.n = rt.i + 1; }
}
function rtIr(d) { rt.i = Math.min(rt.slides.length - 1, Math.max(0, rt.i + d)); rtMostrar(); }
function rtTecla(e) {
  if (!$('#rt-tela')) return;
  if (['ArrowRight', ' ', 'PageDown'].includes(e.key)) { e.preventDefault(); rtIr(1); }
  if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); rtIr(-1); }
  if (e.key === 'Escape' && !document.fullscreenElement) rtFechar();
}
function rtFechar() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $('#rt-tela')?.remove();
  document.removeEventListener('keydown', rtTecla);
}
async function rtBaixar() {
  const cv = await rtDesenhar(rt.slides[rt.i], rt.ano, rt.i + 1, rt.slides.length);
  const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
  const f = new File([blob], `retrospectiva-${rt.ano}-${String(rt.i + 1).padStart(2, '0')}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

// Botão do Painel
function htmlRetrospectiva(ano) {
  return `<button class="btn btn-pri" data-rt-abrir="${ano}" style="width:100%;margin:6px 0 14px;padding:14px;font-size:16px">🎉 Retrospectiva ${ano}: ver os slides</button>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-rt-abrir]');
  if (b) rtAbrir(+b.dataset.rtAbrir);
});
