// Linha de cima do app: data, próximo culto/evento da Agenda, aniversários, membros, pendências e quem está usando.
// Tudo vem dos dados que o app já carregou (membros, agenda, visitantes, pedidos): nenhuma consulta nova ao banco.
function topoProximoEvento() {
  const agora = new Date(), h = hoje();
  const minAgora = agora.getHours() * 60 + agora.getMinutes();
  const lista = expandirAgenda(estado.agenda || [], estado.cultosEscala || [], h, 15)
    .filter((e) => e.publico !== false)
    .map((e) => ({ ...e, min: /^\d{1,2}:\d{2}/.test(e.hora || '') ? +e.hora.slice(0, 2) * 60 + +e.hora.slice(3, 5) : null }))
    .filter((e) => e.data > h || e.min == null || e.min + 90 > minAgora) // culto de hoje some 1h30 depois de começar
    .sort((a, b) => a.data - b.data || (a.min ?? 0) - (b.min ?? 0));
  return lista[0] || null;
}
function topoQuando(d) {
  const dif = Math.round((d - hoje()) / 86400000);
  if (dif === 0) return 'Hoje';
  if (dif === 1) return 'Amanhã';
  const dia = fmtDiaSemana(d).split('-')[0];
  return dia[0].toUpperCase() + dia.slice(1, 3) + ' ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
}
function topoChip(icone, rotulo, valor, aba, classe = '') {
  const tag = aba ? `button type="button" data-topo-aba="${aba}"` : 'div';
  return `<${tag} class="topo-chip ${classe}"><span class="ic" aria-hidden="true">${icone}</span><span class="tx"><small>${esc(rotulo)}</small><b>${valor}</b></span></${aba ? 'button' : 'div'}>`;
}
function atualizarTopo() {
  const box = document.getElementById('topo-info');
  if (!box || document.getElementById('app').classList.contains('oculto')) return;
  const h = hoje();
  const dia = fmtDiaSemana(h);
  const chips = [topoChip('📅', dia[0].toUpperCase() + dia.slice(1), fmtData(h), '')];
  const ev = topoProximoEvento();
  chips.push(topoChip('⛪', ev ? (ev.culto || ev.origem === 'escala' ? 'Próximo culto' : 'Próximo evento') : 'Agenda',
    ev ? `${topoQuando(ev.data)}${ev.hora ? ' ' + esc(agHora(ev.hora)) : ''} · ${esc(ev.titulo)}` : 'Nada marcado', 'agenda', 'largo'));
  if (!estado.souMidia) {
    const aniv = eventosEntre(h, 1).length;
    const semana = eventosEntre(new Date(h.getFullYear(), h.getMonth(), h.getDate() + 1), 7).length;
    chips.push(topoChip('🎂', aniv ? 'Aniversários hoje' : 'Aniversários', aniv ? String(aniv) : `${semana} na semana`, aniv ? 'hoje' : 'proximos', aniv ? 'destaque' : ''));
    const ativos = estado.membros.filter((m) => m.situacao === 'ativo').length;
    chips.push(topoChip('👥', 'Membros ativos', String(ativos), 'membros'));
    const c = (typeof pd !== 'undefined' && pd.contas) || {};
    const pend = estado.pedidos.length + visitantesPendentes().length + (c.oracao || 0) + (c.comprov || 0) + (c.pix || 0);
    chips.push(topoChip('🔔', 'Pendências', pend ? String(pend) : 'Tudo em dia ✓', 'hoje', pend ? 'alerta' : 'ok'));
  }
  box.innerHTML = chips.join('');
  box.classList.remove('oculto');
  // Quem está usando: nome do cadastro (pelo e-mail) e o perfil
  const eu = (estado.membros || []).find((m) => (m.email || '').toLowerCase() === estado.email);
  const nome = eu ? primeiroNome(eu.nome) : (estado.email || '').split('@')[0];
  const perfil = estado.souMidia ? 'Mídia' : estado.souAdmin ? 'Administrador' : estado.souTesoureiro ? 'Tesouraria' : 'Secretaria';
  const quem = document.getElementById('topo-quem');
  quem.innerHTML = `<span class="av">${eu && typeof avatar === 'function' ? avatar(eu) : esc(iniciais(nome).toUpperCase() || '?')}</span><span class="tx"><b>${esc(nome)}</b><small>${perfil}</small></span>`;
  quem.title = estado.email || '';
  quem.classList.remove('oculto');
  if (typeof ajustaNav === 'function') ajustaNav();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-topo-aba]');
  if (!b) return;
  if (typeof podeSair === 'function' && !podeSair()) return;
  if (b.dataset.topoAba === 'membros') estado.mbFiltroIr = 'ativo'; // "Membros ativos" abre só os ativos
  mostrarAba(b.dataset.topoAba); window.scrollTo(0, 0);
});
setInterval(atualizarTopo, 60000); // o "próximo culto" muda sozinho com a hora
