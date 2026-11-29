// Foto do cadastro: botões "Tirar foto" (câmera) e "Escolher da galeria", foto reduzida no próprio celular.
// Usado em atualizar.html, cadastro-kids.html e no formulário do app (index.html).
(function () {
  const ua = navigator.userAgent || '';
  const android = /Android/i.test(ua);
  // Navegador de dentro de outro app (Instagram, Facebook, WhatsApp, WebView): muitas vezes não abre a câmera
  const navegadorInterno = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|WhatsApp|Line\/|TikTok|musical_ly|Snapchat|; wv\)/i.test(ua);
  const linkChrome = () => `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(location.href)};end`;

  const css = document.createElement('style');
  css.textContent = `
    .foto-arquivo { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; pointer-events: none; }
    .foto-botoes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .foto-botoes label { display: flex; align-items: center; justify-content: center; gap: 6px; margin: 0; padding: 12px 8px; border: 1px solid var(--line, #ddd);
      border-radius: 10px; font-size: 15px; font-weight: 600; color: var(--ink, #222); background: transparent; cursor: pointer; text-align: center; }
    .foto-botoes label:active { background: var(--line, #eee); }
    .foto-erro { background: var(--red-soft, #fde8e8); color: var(--red, #b00); border-radius: 8px; padding: 10px; font-size: 14px; margin: 10px 0 0; text-align: left; }
    .foto-dica { font-size: 13px; color: var(--muted, #777); margin: 8px 0 0; }
    .faixa-chrome { background: #fff6d6; color: #5a4600; border-bottom: 1px solid #f0dc8c; padding: 12px 16px; font-size: 14px; text-align: center; }
    .faixa-chrome a { display: inline-block; margin-top: 8px; padding: 9px 14px; border-radius: 8px; background: #1a73e8; color: #fff; font-weight: 600; text-decoration: none; }
    @media (prefers-color-scheme: dark) { .faixa-chrome { background: #3a3110; color: #f5e6a8; border-color: #5c4d16; } }`;
  document.head.appendChild(css);

  async function abrirImagem(arquivo) {
    try { return await createImageBitmap(arquivo); } catch { /* tenta do jeito antigo */ }
    const url = URL.createObjectURL(arquivo);
    try {
      const img = new Image();
      img.src = url;
      await (img.decode ? img.decode() : new Promise((ok, erro) => { img.onload = ok; img.onerror = erro; }));
      return img;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  function paraBlob(cv) {
    return new Promise((ok) => {
      try {
        cv.toBlob((b) => {
          if (b) return ok(b);
          fetch(cv.toDataURL('image/jpeg', 0.82)).then((r) => r.blob()).then(ok, () => ok(null));
        }, 'image/jpeg', 0.82);
      } catch { ok(null); }
    });
  }
  // Reduz para no máximo 512px em JPEG (cabe muito mais no plano grátis). Dá erro com mensagem clara se não conseguir.
  async function reduzirFoto(arquivo, lado = 512) {
    const heic = /hei[cf]/i.test(arquivo.type) || /\.hei[cf]$/i.test(arquivo.name || '');
    let img;
    try { img = await abrirImagem(arquivo); } catch {
      // Celular não conseguiu ler a imagem: se já for um JPEG pequeno, manda como está
      if (/jpe?g/i.test(arquivo.type) && arquivo.size <= 1.9 * 1024 * 1024) return arquivo;
      throw new Error(heic
        ? 'Esta foto está no formato HEIC, que não abre aqui. Toque em "Tirar foto" ou escolha outra foto da galeria.'
        : 'Não consegui abrir essa foto. Tente tirar a foto de novo ou escolher outra da galeria.');
    }
    const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
    if (!w || !h) throw new Error('Não consegui abrir essa foto. Tente de novo.');
    const k = Math.min(1, lado / Math.max(w, h));
    const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    if (img.close) img.close();
    const b = await paraBlob(cv);
    if (!b) throw new Error('O celular ficou sem memória para preparar a foto. Feche outros aplicativos e tente de novo.');
    return b;
  }

  // Monta os dois botões dentro de `caixa` (elemento ou seletor). aoEscolher(blob) recebe a foto já reduzida.
  let n = 0;
  function montarBotoesFoto(caixa, { aoEscolher, camera = 'user' } = {}) {
    const el = typeof caixa === 'string' ? document.querySelector(caixa) : caixa;
    const id = `foto-in-${++n}`;
    el.innerHTML = `
      <input type="file" id="${id}-cam" class="foto-arquivo" accept="image/*" capture="${camera}">
      <input type="file" id="${id}-gal" class="foto-arquivo" accept="image/*">
      <div class="foto-botoes">
        <label for="${id}-cam">📷 Tirar foto</label>
        <label for="${id}-gal">🖼️ Da galeria</label>
      </div>
      <p class="foto-erro oculto" hidden></p>
      ${android ? '<p class="foto-dica">Se a câmera não abrir, use "Da galeria". Se nada abrir, toque nos 3 pontinhos ⋮ lá em cima e escolha "Abrir no Chrome".</p>' : ''}`;
    const erro = el.querySelector('.foto-erro');
    const mostraErro = (msg) => { erro.textContent = msg; erro.hidden = !msg; erro.classList.toggle('oculto', !msg); };
    el.querySelectorAll('input[type=file]').forEach((inp) => {
      inp.onchange = async () => {
        const arq = inp.files && inp.files[0];
        if (!arq) return;
        mostraErro('');
        try { aoEscolher(await reduzirFoto(arq)); } catch (e) { mostraErro(e.message || 'Não consegui abrir essa foto.'); }
        inp.value = ''; // deixa escolher a mesma foto de novo
      };
    });
    return { limpar: () => mostraErro('') };
  }

  // Faixa no topo quando o link foi aberto dentro do Instagram/Facebook/WhatsApp
  function avisoNavegadorInterno() {
    if (!navegadorInterno || !document.body) return;
    const d = document.createElement('div');
    d.className = 'faixa-chrome';
    d.innerHTML = android
      ? 'Se a câmera não abrir aqui dentro, abra esta página no Chrome.<br><a href="' + linkChrome() + '">Abrir no Chrome</a>'
      : 'Se a câmera não abrir aqui dentro, toque em ⋯ e escolha "Abrir no navegador".';
    document.body.prepend(d);
  }

  // Guarda o que já foi digitado: em celular simples, abrir a câmera às vezes recarrega a página e apagava tudo.
  // CPF e RG nunca são guardados. Vale por 6 horas e é apagado quando o cadastro é enviado.
  function rascunho(form, { ignorar = ['cpf', 'rg'] } = {}) {
    const el = typeof form === 'string' ? document.querySelector(form) : form;
    const chave = 'rascunho:' + location.pathname + location.search;
    const campos = () => [...el.querySelectorAll('input, select, textarea')].filter((c) => c.type !== 'file' && !ignorar.includes(c.id) && (c.id || c.name));
    const nomeDe = (c) => (c.type === 'radio' ? `r:${c.name}:${c.value}` : c.id);
    const salvar = () => {
      try {
        const dados = {};
        campos().forEach((c) => (dados[nomeDe(c)] = c.type === 'checkbox' || c.type === 'radio' ? c.checked : c.value));
        localStorage.setItem(chave, JSON.stringify({ t: Date.now(), dados }));
      } catch { /* sem espaço ou modo anônimo */ }
    };
    try {
      const g = JSON.parse(localStorage.getItem(chave) || 'null');
      if (g && Date.now() - g.t < 6 * 3600 * 1000) {
        campos().forEach((c) => {
          const v = g.dados[nomeDe(c)];
          if (v === undefined) return;
          if (c.type === 'checkbox' || c.type === 'radio') c.checked = !!v; else if (v !== '') c.value = v;
          c.dispatchEvent(new Event('change'));
        });
      } else if (g) localStorage.removeItem(chave);
    } catch { /* ignora */ }
    el.addEventListener('input', salvar);
    el.addEventListener('change', salvar);
    return { apagar: () => { try { localStorage.removeItem(chave); } catch { /* ignora */ } } };
  }

  window.reduzirFoto = reduzirFoto;
  window.montarBotoesFoto = montarBotoesFoto;
  window.rascunhoFormulario = rascunho;
  if (document.body) avisoNavegadorInterno(); else document.addEventListener('DOMContentLoaded', avisoNavegadorInterno);
})();
