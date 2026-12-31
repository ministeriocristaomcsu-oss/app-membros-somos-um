// Vídeo da retrospectiva 2026 feito pela mídia da igreja (pedido do Anderson, 30/12/2026).
// Só baixa quando a pessoa toca em assistir (preload="none"), para não gastar a internet do celular.
// Some sozinho na data de "ate". Outro vídeo: arquivo em video/ (até 25 MB), capa em img/ e troque os dados aqui.
const VIDEO_ANO = {
  arquivo: 'video/retrospectiva-2026.mp4', capa: 'img/video-retrospectiva-2026.jpg', larg: 478, alt: 850,
  ate: '2027-02-01T00:00:00',
  rotulo: '🎬 Retrospectiva 2026', titulo: 'Veja o que Deus fez em nosso meio!', sub: '2 minutos · ligue o som 🔊',
};

function mostrarVideoAno() {
  const caixa = document.getElementById('video-ano'), v = VIDEO_ANO;
  if (!caixa) return;
  if (new Date() >= new Date(v.ate)) { caixa.innerHTML = ''; return; }
  if (caixa.firstChild) return; // já está na tela: não interrompe quem está assistindo
  caixa.innerHTML = `<div class="card" style="text-align:center">
    <div class="vs-rotulo">${v.rotulo}</div>
    <b style="display:block;font-size:18px">${v.titulo}</b>
    <div class="sub">${v.sub}</div>
    <video controls playsinline preload="none" poster="${v.capa}" width="${v.larg}" height="${v.alt}" aria-label="Vídeo da retrospectiva 2026 da igreja"
      style="display:block;width:auto;max-width:100%;height:min(66vh,560px);aspect-ratio:${v.larg}/${v.alt};margin:12px auto 0;border-radius:12px;background:#000"><source src="${v.arquivo}" type="video/mp4"></video>
    <p class="sub" id="va-erro" role="alert" hidden>Não consegui abrir o vídeo. Confira a internet e abra a página de novo.</p></div>`;
  caixa.querySelector('source').onerror = () => { document.getElementById('va-erro').hidden = false; };
}
mostrarVideoAno();
document.addEventListener('visibilitychange', () => { if (!document.hidden) mostrarVideoAno(); });
