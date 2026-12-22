// Carteirinha digital de membro (Minha Somos Um, 18/12/2026).
// Dados: função minha_carteirinha (pelo link pessoal). Foto: função minha-foto (endereço temporário).
// O QR leva para carteirinha.html?c=<código>, que mostra só "Fulano S. · Membro ativo".
// "Na família desde": o que a pessoa informou no cadastro (frequenta_desde); sem isso, o ano do batismo na igreja; se não souber, a linha não aparece.
// Usa freqTexto (frequenta.js). Usa do minha.html: sb, $, esc, id. Usa lib/qrcode-generator e lib/html2canvas (carregado na hora de salvar).

const CT_SUPA = 'https://kucctooazibqfzlmqsws.supabase.co';
const CT_SITE = 'https://ministeriocristaosomosum.com.br';
const CT_CATEGORIAS = { membro: 'Membro', obreiro: 'Obreiro', lider: 'Líder', pastor: 'Pastor(a)', congregado: 'Congregado', visitante: 'Visitante' };

function ctCategoria(c) {
  if (c.categoria !== 'crianca_jovem') return CT_CATEGORIAS[c.categoria] || 'Membro';
  if (!c.nascimento) return 'Kids';
  const n = new Date(c.nascimento + 'T12:00:00'), h = new Date();
  let a = h.getFullYear() - n.getFullYear();
  if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) a--;
  return a <= 8 ? 'Somos Um Kids' : a <= 11 ? 'Juniores' : a <= 17 ? 'Adolescente' : 'Jovem';
}
const ctIniciais = (nome) => nome.split(/\s+/).filter(Boolean).filter((_, i, l) => i === 0 || i === l.length - 1).map((p) => p[0]).join('').toUpperCase();
const ctData = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');

function ctQr(texto) {
  const q = qrcode(0, 'M'); q.addData(texto); q.make();
  return q.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
}

async function minhaCarteirinha() {
  const caixa = $('#carteirinha');
  if (!caixa || !id) return;
  const { data: c, error } = await sb.rpc('minha_carteirinha', { p_token: id });
  if (error || !c) return; // sem o SQL novo ou link inválido: a página segue sem a carteirinha
  const linkQr = `${CT_SITE}/carteirinha?c=${encodeURIComponent(c.codigo)}`;
  caixa.innerHTML = `<h2>Minha carteirinha</h2>
    <div class="ct-cartao" id="ct-cartao" role="img" aria-label="Carteirinha de ${esc(c.nome)}">
      <img class="ct-marca" src="img/mao-somos-um.png" alt="">
      <div class="ct-topo"><img src="img/mao-somos-um.png" alt=""><div><b>Ministério Cristão</b><span>SOMOS UM</span></div></div>
      <div class="ct-meio">
        <div class="ct-foto" id="ct-foto">${esc(ctIniciais(c.nome))}</div>
        <div class="ct-dados">
          <div class="ct-nome${c.nome.length > 24 ? ' ct-longo' : ''}">${esc(c.nome)}</div>
          <div class="ct-cat">${esc(ctCategoria(c))}</div>
          ${c.desde ? `<div class="ct-info">Na família desde ${esc(c.frequenta_desde ? freqTexto(c.frequenta_desde) : c.desde)}</div>` : ''}
          ${c.batizado && c.data_batismo ? `<div class="ct-info">Batizado(a) em ${esc(ctData(c.data_batismo))}</div>` : ''}
        </div>
      </div>
      <div class="ct-rodape"><span class="ct-lema">Resgatando Vidas</span><div class="ct-qr">${ctQr(linkQr)}</div></div>
      <div class="ct-codigo">${esc(c.codigo)}</div>
    </div>
    <div class="ct-botoes">
      <button type="button" class="ct-btn" id="ct-ampliar">🔍 Mostrar grande</button>
      <button type="button" class="ct-btn" id="ct-salvar">💾 Salvar imagem</button>
    </div>
    ${c.tem_foto ? '' : '<p class="sub" style="text-align:center;margin:6px 0 0">Sem foto ainda. <a href="#cadastro" style="color:var(--red)">Complete o cadastro</a> para ela aparecer aqui.</p>'}`;
  $('#ct-ampliar').onclick = ctAmpliar;
  $('#ct-salvar').onclick = () => ctSalvar(c);
  if (c.tem_foto) ctFoto();
}

async function ctFoto() {
  try {
    const r = await fetch(`${CT_SUPA}/functions/v1/minha-foto?p=${encodeURIComponent(id)}`);
    const { url } = await r.json();
    if (!url) return;
    const img = new Image();
    img.crossOrigin = 'anonymous'; // para o "Salvar imagem" conseguir copiar a foto
    img.alt = '';
    img.onload = () => { const f = $('#ct-foto'); if (f) { f.textContent = ''; f.appendChild(img); } };
    img.src = url;
  } catch (e) { /* sem foto: ficam as iniciais */ }
}

function ctAmpliar() {
  const fundo = document.createElement('div');
  fundo.className = 'ct-tela';
  fundo.innerHTML = '<div class="ct-tela-dentro"></div><p>Toque para fechar</p>';
  fundo.firstChild.appendChild($('#ct-cartao').cloneNode(true));
  fundo.onclick = () => fundo.remove();
  document.body.appendChild(fundo);
}

function ctCarregarHtml2canvas() {
  if (window.html2canvas) return Promise.resolve();
  return new Promise((ok, falha) => { const s = document.createElement('script'); s.src = 'lib/html2canvas-1.4.1.min.js'; s.onload = ok; s.onerror = falha; document.head.appendChild(s); });
}

async function ctSalvar(c) {
  const b = $('#ct-salvar');
  b.disabled = true; b.textContent = 'Preparando…';
  try {
    await ctCarregarHtml2canvas();
    const tela = await html2canvas($('#ct-cartao'), { scale: 3, useCORS: true, backgroundColor: null });
    const blob = await new Promise((ok) => tela.toBlob(ok, 'image/png'));
    const nome = `carteirinha-somos-um-${c.nome.split(' ')[0].toLowerCase()}.png`;
    const arq = new File([blob], nome, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [arq] })) {
      await navigator.share({ files: [arq], title: 'Minha carteirinha Somos Um' }).catch(() => {});
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
  } catch (e) {
    if (typeof mnToast === 'function') mnToast('Não consegui salvar agora. Use "Mostrar grande" e tire um print.');
  }
  b.disabled = false; b.textContent = '💾 Salvar imagem';
}
