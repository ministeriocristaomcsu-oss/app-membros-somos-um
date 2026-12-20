// 20/12/2026 · "Seu ano na Somos Um" na Minha Somos Um (Retrospectiva pessoal).
// Aparece de 1º de dezembro a 31 de janeiro (em janeiro mostra o ano que passou), só para a própria pessoa
// (função minha_retrospectiva pelo link pessoal). Se não houver nada para mostrar, o bloco nem aparece.
// Usa do minha.html: sb, $, esc, id, FUNCOES.

async function minhaRetro(agora = new Date()) {
  const mes = agora.getMonth();
  if (!id || (mes !== 11 && mes !== 0)) return;
  const ano = mes === 0 ? agora.getFullYear() - 1 : agora.getFullYear();
  const { data: r, error } = await sb.rpc('minha_retrospectiva', { p_token: id, p_ano: ano });
  if (error || !r) return;
  const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const itens = [];
  if (r.aceitou) itens.push(['✝️', 'Você entregou a sua vida a Jesus! O céu fez festa.']);
  if (r.batismo) itens.push(['💧', 'Você desceu às águas do batismo. Glória a Deus!']);
  if (r.servicos) {
    const f = (r.funcoes || []).map((x) => (typeof FUNCOES !== 'undefined' && FUNCOES[x]) || x).slice(0, 3).join(', ');
    itens.push(['🙌', `Você serviu ${pl(r.servicos, 'vez', 'vezes')} nos cultos${f ? ` (${f})` : ''}.`]);
  }
  if (r.presencas) itens.push(['⛪', `Marcou presença em ${pl(r.presencas, 'encontro', 'encontros')} pelo QR code.`]);
  if (r.eventos) itens.push(['🎉', `Participou de ${pl(r.eventos, 'evento', 'eventos')} da igreja.`]);
  if (r.capitulos) itens.push(['📖', `Leu ${pl(r.capitulos, 'capítulo', 'capítulos')} da Bíblia no plano FRUTIFICAR.`]);
  if (r.testemunhos) itens.push(['✨', `Contou ${pl(r.testemunhos, 'testemunho', 'testemunhos')} do que Deus fez.`]);
  if (!itens.length) return;
  const caixa = $('#retro');
  if (!caixa) return;
  const msg = `🎉 Meu ${ano} na Somos Um\n\n${itens.map(([i, t]) => `${i} ${t}`).join('\n')}\n\n"Até aqui o Senhor nos ajudou." (1 Samuel 7:12)\n\nMinistério Cristão Somos Um – Resgatando Vidas ❤️\n📸 instagram.com/mcsomosum`;
  caixa.innerHTML = `<div class="card rt-card">
      <div class="vs-rotulo">🎉 Seu ${ano} na Somos Um</div>
      <b class="rt-tit">${esc(r.nome || '')}, que ano Deus nos deu!</b>
      <ul class="rt-lista">${itens.map(([i, t]) => `<li><span>${i}</span>${esc(t)}</li>`).join('')}</ul>
      <div class="sub">"Até aqui o Senhor nos ajudou." · 1 Samuel 7:12</div>
      <a class="vs-zap" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">📲 Compartilhar no WhatsApp</a>
    </div>`;
}
