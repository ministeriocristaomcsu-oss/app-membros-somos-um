// "Instalar no celular" da Minha Somos Um: mostra ao membro, passo a passo, como deixar a página
// na tela inicial (iPhone: Compartilhar → Adicionar à Tela de Início; Android: botão Instalar ou menu ⋮).
// Some sozinho quando a página já está aberta pelo ícone instalado.
// Para ver um modelo no computador: minha.html?como=iphone (ou android, android-whatsapp).
(function () {
  const caixa = document.getElementById('instalar');
  const dica = document.getElementById('dica-salvar');
  if (!caixa) return;
  const ua = navigator.userAgent;
  const forcado = new URLSearchParams(location.search).get('como') || '';
  const ios = forcado ? forcado.startsWith('iphone') : /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = forcado ? forcado.startsWith('android') : /Android/i.test(ua);
  const interno = forcado ? /whatsapp|instagram/.test(forcado) : /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|WhatsApp|Line\/|TikTok|Snapchat|; wv\)/i.test(ua);
  const iosOutro = !forcado && ios && /CriOS|FxiOS|EdgiOS/i.test(ua); // Chrome/Firefox no iPhone: Compartilhar fica lá em cima
  const samsung = !forcado && /SamsungBrowser/i.test(ua);
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const CHAVE = 'minha_instalar_depois';
  let pedido = null; // evento do Chrome no Android que abre a janela "Instalar app"

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (instalado || (!ios && !android)) return;

  const SVG_COMPARTILHAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  const SVG_ADICIONAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  const ico = (c) => `<span class="ico">${c}</span>`;
  const linkChrome = () => `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(location.href)};end`;

  function passos() {
    if (ios && interno) return `<ol>
      <li><span>Toque nos 3 pontinhos ${ico('•••')} e escolha <b>"Abrir no Safari"</b> (ou "Abrir no navegador").</span></li>
      <li><span>No Safari, toque em ${ico(SVG_COMPARTILHAR)} <b>Compartilhar</b>.</span></li>
      <li><span>Toque em ${ico(SVG_ADICIONAR)} <b>"Adicionar à Tela de Início"</b> e depois em <b>"Adicionar"</b>.</span></li></ol>`;
    if (ios) return `<ol>
      <li><span>Toque no botão ${ico(SVG_COMPARTILHAR)} <b>Compartilhar</b> ${iosOutro ? 'ao lado do endereço, lá em cima' : 'na barra de baixo do Safari'}.${iosOutro ? '' : '<br><small class="sub">Não achou? Toque antes nos 3 pontinhos ' + ico('•••') + '.</small>'}</span></li>
      <li><span>Role a lista para baixo e toque em ${ico(SVG_ADICIONAR)} <b>"Adicionar à Tela de Início"</b>.</span></li>
      <li><span>Toque em <b>"Adicionar"</b>, no canto de cima. Pronto! 🙌</span></li></ol>`;
    if (interno) return `<p class="sub" style="margin:12px 0 0">Você abriu pelo WhatsApp. Para instalar, abra no Chrome:</p>
      <a class="inst-btn" href="${linkChrome()}">Abrir no Chrome</a>
      <ol>
      <li><span>Se o botão não funcionar: toque nos 3 pontinhos ${ico('⋮')} lá em cima e escolha <b>"Abrir no Chrome"</b> (ou "Abrir no navegador").</span></li>
      <li><span>No Chrome, volte a esta página e toque em <b>"Instalar agora"</b>.</span></li></ol>`;
    if (pedido) return `<button class="inst-btn" type="button" id="inst-agora">📲 Instalar agora</button>
      <p class="sub" style="margin:10px 0 0;text-align:center">Aparece uma janelinha: toque em <b>"Instalar"</b>.</p>`;
    if (samsung) return `<ol>
      <li><span>Toque no menu ${ico('☰')} na barra de baixo.</span></li>
      <li><span>Toque em <b>"Adicionar página a"</b> e depois em <b>"Tela inicial"</b>.</span></li>
      <li><span>Toque em <b>"Adicionar"</b>. Pronto! 🙌</span></li></ol>`;
    return `<ol>
      <li><span>Toque nos 3 pontinhos ${ico('⋮')} no canto de cima do Chrome.</span></li>
      <li><span>Toque em <b>"Instalar app"</b> ou <b>"Adicionar à tela inicial"</b>.</span></li>
      <li><span>Toque em <b>"Instalar"</b> (ou "Adicionar"). Pronto! 🙌</span></li></ol>`;
  }

  function mostrar() {
    let adiado = 0;
    try { adiado = Number(localStorage.getItem(CHAVE) || 0); } catch (e) { /* sem localStorage */ }
    const escondido = !forcado && Date.now() - adiado < 7 * 864e5; // "Agora não" esconde por 7 dias
    if (dica) dica.hidden = !escondido;
    if (escondido) { caixa.innerHTML = ''; return; }
    caixa.innerHTML = `<div class="card inst">
      <div class="inst-top"><img src="icone-192.png?v=2" alt=""><div><b>Deixe a Minha Somos Um no seu celular</b>
        <div class="sub">Instale uma vez e abra pelo ícone da igreja, sem precisar procurar o link no WhatsApp.</div></div></div>
      ${passos()}
      <button class="inst-depois" type="button" id="inst-depois">Agora não</button></div>`;
    const btn = document.getElementById('inst-agora');
    if (btn) btn.onclick = async () => {
      if (!pedido) return;
      pedido.prompt();
      const r = await pedido.userChoice.catch(() => null);
      pedido = null;
      if (r && r.outcome === 'accepted') pronto(); else mostrar();
    };
    document.getElementById('inst-depois').onclick = () => {
      try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) { /* sem localStorage */ }
      mostrar();
    };
  }

  function pronto() {
    if (dica) dica.hidden = true;
    caixa.innerHTML = '<div class="card ok" style="text-align:center"><b>Pronto! 🙌</b><br>Procure o ícone <b>Somos Um</b> (a mão vermelha) na tela do seu celular.</div>';
  }

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; mostrar(); });
  window.addEventListener('appinstalled', () => { pronto(); minhaUso('instalado'); });
  if (dica) dica.addEventListener('click', (e) => {
    e.preventDefault();
    try { localStorage.removeItem(CHAVE); } catch (er) { /* sem localStorage */ }
    mostrar();
    caixa.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  mostrar();
})();
