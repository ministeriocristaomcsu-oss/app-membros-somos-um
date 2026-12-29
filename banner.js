// Banner de um culto ou evento no topo da Minha Somos Um e da agenda pública (pedido do Anderson, 28/12/2026).
// Some sozinho na data de "ate" (hora do aparelho). Para outro evento: arte em img/ e mais um item na lista.
// O link pessoal do membro NUNCA vai no convite: só o Instagram e a agenda pública.
const BANNERS = [{
  id: 'virada-2026', img: 'img/banner-virada-2026.jpg', larg: 1024, alt: 1280,
  ate: '2027-01-01T00:00:00', // a partir daqui entra a mensagem de Ano Novo (festas-datas.js)
  descricao: 'Culto da Virada: quinta-feira, 31/12, às 21h. Rua Jerônimo Alberti, 204, Arruda, Colombo.',
  convite: 'Paz do Senhor! 🙌\n\nQue tal começar o novo ano na presença de Deus? Convidamos você para o nosso *Culto da Virada*:\n\n📅 Quinta-feira, 31/12, às 21h\n📍 Rua Jerônimo Alberti, 204 - Arruda, Colombo\n\nVamos agradecer por tudo o que Deus fez e entregar o novo ano nas mãos d\'Ele. Traga sua família!\n\n📸 Instagram: https://www.instagram.com/mcsomosum\n📅 Agenda: https://ministeriocristaosomosum.com.br/agenda\n\nMinistério Cristão Somos Um – Resgatando Vidas ❤️',
}];

function mostrarBanner() {
  const caixa = document.getElementById('banner'), b = BANNERS.find((x) => new Date() < new Date(x.ate));
  if (!caixa || caixa.dataset.id === (b ? b.id : '')) return;
  caixa.dataset.id = b ? b.id : '';
  if (!b) { caixa.innerHTML = ''; return; }
  caixa.innerHTML = `<div class="card" style="padding:0;overflow:hidden">
    <img src="${b.img}" width="${b.larg}" height="${b.alt}" alt="${b.descricao}" style="display:block;width:100%;height:auto">
    <div style="padding:14px 16px 16px"><button type="button" id="bn-enviar" style="display:block;width:100%;padding:14px;border:0;border-radius:12px;background:#CE0A0E;color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer">💌 Convidar família e amigos</button></div></div>`;
  // Baixa a arte já: o iPhone só deixa compartilhar logo depois do toque
  let arq = null;
  fetch(b.img).then((r) => (r.ok ? r.blob() : null)).then((x) => { if (x) arq = new File([x], `somos-um-${b.id}.jpg`, { type: 'image/jpeg' }); }).catch(() => {});
  document.getElementById('bn-enviar').onclick = async () => {
    if (arq && navigator.canShare && navigator.canShare({ files: [arq] })) {
      try { await navigator.share({ files: [arq], text: b.convite }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    location.href = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(b.convite); // sem compartilhar imagem: vai o texto
  };
}
mostrarBanner();
// Página que ficou aberta de um dia para o outro: confere a data de novo
document.addEventListener('visibilitychange', () => { if (!document.hidden) mostrarBanner(); });
