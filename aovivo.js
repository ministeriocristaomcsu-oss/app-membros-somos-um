// "AO VIVO" na Minha Somos Um (24/12/2026): quando a igreja está transmitindo o culto,
// aparece no topo o quadro com o botão de assistir (YouTube e/ou Instagram).
// Quem liga e desliga é a secretaria ou a Mídia, na aba Agenda do app (aovivo-admin.js).
// Usa do minha.html: sb, $, esc.

async function minhaAoVivo() {
  const caixa = $('#ao-vivo');
  const { data, error } = await sb.rpc('ao_vivo_agora');
  if (error) return; // sem internet: deixa como estava
  if (!data) { caixa.innerHTML = ''; return; }
  const botao = (link, classe, texto) => (link ? `<a class="vivo-bt ${classe}" href="${esc(link)}" target="_blank" rel="noopener">${texto}</a>` : '');
  caixa.innerHTML = `<div class="card vivo"><span class="vivo-selo"><i></i>AO VIVO</span>
    <b class="vivo-tit">${esc(data.titulo)}</b>
    <div class="sub">A transmissão está acontecendo agora. Venha participar com a gente!</div>
    ${botao(data.youtube, 'yt', '▶ Assistir no YouTube')}${botao(data.instagram, 'ig', '📸 Assistir no Instagram')}</div>`;
}
// Voltou para a página (ou tocou na notificação com ela já aberta): confere de novo
document.addEventListener('visibilitychange', () => { if (!document.hidden) minhaAoVivo(); });
