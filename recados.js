// Recados que os membros mandam pela Minha Somos Um (quero me batizar, não vou poder na escala, Deus respondeu...).
// Aparecem na aba Hoje até alguém marcar "Resolvido". Também vão no e-mail das 7h (edge resumo-diario).
// Usa do index.html: sb, estado, $, esc, toast, avatar, telefoneWa, primeiroNome, carregar, renderHoje.
const rc = { lista: [] };
const RC_TIPOS = {
  batismo: '💧 Batismo', discipulado: '📖 Discipulado', membro: '🏠 Ser membro', servir: '🙌 Quer servir',
  celula: '🏡 Quer uma célula', apresentacao: '👶 Apresentar filho', conversa: '🙏 Conversar com o pastor', visita: '🏠 Pedir visita',
  testemunho: '✨ Testemunho', acesso: '🔑 Pediu acesso à Minha Somos Um', escala_falta: '🙋 Não vai poder servir', oracao_respondida: '🙌 Deus respondeu a oração',
};
const RC_RODAPE = 'Ministério Cristão Somos Um – Resgatando Vidas\n📸 Instagram: https://www.instagram.com/mcsomosum\n📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda';
const RC_RESPOSTA = {
  batismo: (n, r) => (r.texto === 'Já sou batizado(a)'
    ? `Olá, ${n}! Paz do Senhor! 🙏 Recebemos o seu aviso de que você já é batizado(a). Pode me dizer mais ou menos quando e onde foi? Assim atualizamos o seu cadastro.\n\n${RC_RODAPE}`
    : `Olá, ${n}! Paz do Senhor! 🙌 Que alegria saber que você quer se batizar! Vamos conversar sobre a próxima data? 💧\n\n${RC_RODAPE}`),
  discipulado: (n) => `Olá, ${n}! Paz do Senhor! 📖 Que alegria saber que você quer fazer o discipulado! Vamos combinar o melhor dia para começar?\n\n${RC_RODAPE}`,
  servir: (n) => `Olá, ${n}! Paz do Senhor! 🙌 Recebemos o seu recado: que alegria saber que você quer servir! Em qual área você se vê? Recepção, louvor, Kids, mídia... Vamos conversar!\n\n${RC_RODAPE}`,
  celula: (n) => `Olá, ${n}! Paz do Senhor! 🏡 Recebemos o seu pedido para participar de uma célula. Vamos te indicar uma perto de você!\n\n${RC_RODAPE}`,
  escala_falta: (n) => `Olá, ${n}! Paz do Senhor! 🙏 Recebemos o seu aviso de que não vai poder servir. Obrigado por avisar com antecedência, já vamos ver alguém para o seu lugar. Deus abençoe!\n\n${typeof ES_RODAPE === 'string' ? ES_RODAPE : RC_RODAPE}`,
  oracao_respondida: (n) => `Olá, ${n}! Glória a Deus! 🙌 Ficamos muito felizes com a resposta de Deus. Obrigado por compartilhar com a gente!\n\n${RC_RODAPE}`,
  acesso: (n, r) => {
    const m = estado.membros.find((x) => x.id === r.membro_id);
    return `Olá, ${n}! Paz do Senhor! 🙌 Recebemos o seu pedido. Este é o seu link pessoal da *Minha Somos Um* (escalas, agenda, carteirinha e avisos): https://ministeriocristaosomosum.com.br/minha.html?p=${m?.token_link || ''}\n\nO link é só seu, não compartilhe.\n\n${RC_RODAPE}`;
  },
  apresentacao: (n) => `Olá, ${n}! Paz do Senhor! 👶 Que alegria! Recebemos o seu pedido para apresentar o seu filho(a) ao Senhor. Vamos combinar a data?\n\n${RC_RODAPE}`,
  conversa: (n) => `Olá, ${n}! Paz do Senhor! 🙏 Recebemos o seu pedido para conversar com o pastor. Qual dia e horário ficam melhor para você?\n\n${RC_RODAPE}`,
  visita: (n) => `Olá, ${n}! Paz do Senhor! 🏠 Recebemos o seu pedido de visita. Vamos combinar o melhor dia para irmos até você?\n\n${RC_RODAPE}`,
  testemunho: (n) => `Olá, ${n}! Glória a Deus! ✨ Lemos o seu testemunho e ficamos muito felizes. Obrigado por compartilhar o que Deus fez na sua vida!\n\n${RC_RODAPE}`,
  membro: (n) => `Olá, ${n}! Paz do Senhor! 🙏 Recebemos o seu recado.\n\n${RC_RODAPE}`,
};

async function rcCarregar() {
  const { data, error } = await sb.from('minha_recados').select('*').eq('situacao', 'novo').order('criado_em');
  rc.lista = error ? [] : data || []; // sem a tabela (SQL não rodado), a aba Hoje segue normal
}

function rcHtml() {
  if (!rc.lista.length) return '';
  return `<h2>📬 Recados da Minha Somos Um (${rc.lista.length})</h2>
    <p class="dica">Pedidos que os membros mandaram pela página pessoal. Responda e toque em "Resolvido".</p>
    ${rc.lista.map((r) => {
      const m = estado.membros.find((x) => x.id === r.membro_id) || { nome: 'Membro', telefone: '' };
      const tel = telefoneWa(m.telefone);
      const msg = (RC_RESPOSTA[r.tipo] || RC_RESPOSTA.membro)(primeiroNome(m.nome), r);
      return `<div class="card"><div class="linha">${avatar(m)}<div class="info"><div class="nome">${esc(m.nome)}</div>
        <div class="sub">${esc(RC_TIPOS[r.tipo] || r.tipo)} · ${new Date(r.criado_em).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</div></div></div>
        ${r.texto ? `<div style="margin:8px 0;white-space:pre-wrap">${esc(r.texto)}</div>` : ''}
        <div class="acoes">${tel ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(msg)}">WhatsApp</a>` : '<span class="sub">sem WhatsApp</span>'}
        ${r.tipo === 'batismo' && r.texto === 'Já sou batizado(a)' && m.id && !m.batizado ? `<button class="btn btn-sec" data-rc-batizado="${r.id}">Marcar batizado no cadastro</button>` : ''}
        ${r.tipo === 'testemunho' && typeof muPublicarTestemunho === 'function' ? `<button class="btn btn-sec" data-rc-mural="${r.id}">✨ Publicar no mural</button>` : ''}
        <button class="btn btn-pri" data-rc-ok="${r.id}">✓ Resolvido</button></div></div>`;
    }).join('')}`;
}

async function rcResolver(rid) {
  const { error } = await sb.from('minha_recados').update({ situacao: 'resolvido', resolvido_em: new Date().toISOString(), resolvido_por: estado.email || '' }).eq('id', rid);
  if (error) return toast('Erro: ' + error.message);
  rc.lista = rc.lista.filter((r) => r.id !== rid);
  toast('Recado resolvido. 🙌');
  if (estado.aba === 'hoje') renderHoje();
}

async function rcMarcarBatizado(rid) {
  const r = rc.lista.find((x) => x.id === rid);
  const m = r && estado.membros.find((x) => x.id === r.membro_id);
  if (!m || !confirm(`Marcar ${primeiroNome(m.nome)} como batizado(a) nas águas no cadastro?`)) return;
  const { error } = await sb.from('membros').update({ batizado: true }).eq('id', m.id);
  if (error) return toast('Erro: ' + error.message);
  m.batizado = true;
  await rcResolver(rid);
}

document.addEventListener('click', (e) => {
  const ok = e.target.closest('[data-rc-ok]');
  if (ok) return rcResolver(ok.dataset.rcOk);
  const bz = e.target.closest('[data-rc-batizado]');
  if (bz) return rcMarcarBatizado(bz.dataset.rcBatizado);
  const mu = e.target.closest('[data-rc-mural]');
  if (mu) { const r = rc.lista.find((x) => x.id === mu.dataset.rcMural); if (r) muPublicarTestemunho(r).then((ok) => ok && rcResolver(r.id)); }
});
