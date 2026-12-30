// 23/12/2026 · Meu propósito 2027 na Minha Somos Um (2027, o Ano do Propósito · 2 Timóteo 1:9).
// A pessoa registra UM alvo para o ano, muda quando quiser e, uma vez por mês, marca como está indo.
// É o contrário da Carta do Propósito (carta.js), que fica lacrada até 31/12/2027: aqui é para ver e acompanhar.
// Só a própria pessoa vê. O mês e o prazo são conferidos no banco.
// SQL 2026-12-23-meu-proposito.sql (meu_proposito, meu_proposito_salvar, meu_proposito_mes, meu_proposito_alcancado).
// Usa do minha.html: sb, $, esc, id, mnToast. Usa do agenda.js: MESES_AG.

// área: [rótulo, exemplo de alvo, exemplo de passo, bloco da página que ajuda, texto do atalho]
const PP_AREAS = {
  deus: ['Vida com Deus', 'Ler a Bíblia e orar todos os dias', 'Separar 10 minutos antes do trabalho', '#biblia-ano', 'Abrir a leitura de hoje'],
  familia: ['Família', 'Orar junto com a minha família', 'Combinar um dia da semana em casa', '#bloco-familia', 'Ver minha família'],
  caminhada: ['Discipulado e batismo', 'Fazer o discipulado e me batizar', 'Falar com a liderança neste mês', '#bloco-caminhada', 'Ver minha caminhada'],
  servir: ['Servir', 'Servir em um ministério da igreja', 'Marcar os meus dons no app', '#bloco-dons', 'Marcar meus dons'],
  alcancar: ['Alcançar pessoas', 'Trazer três amigos para conhecer Jesus', 'Convidar uma pessoa neste mês', '#bloco-convite', 'Convidar alguém'],
  outro: ['Outro', 'Escreva com as suas palavras', 'Uma coisa pequena para começar', '', ''],
};
const PP_COMO = { avancei: 'Avancei', firme: 'Estou no caminho', recomecar: 'Quero recomeçar' };
const pp = { d: null };
const ppMes = (n) => MESES_AG[n - 1];

// A linha do ano: 12 meses que terminam na mão. Vermelha até o mês atual; bolinha cheia = mês registrado.
function ppLinha(p) {
  const x = (m) => 12 + (m - 1) * 19.5, y = (m) => 74 - 34 / (1 + Math.exp(-(m - 7.5) * 0.85));
  const curva = (de, ate) => { let s = ''; for (let m = de; m <= ate + 0.001; m += 0.25) s += `${s ? 'L' : 'M'}${x(m).toFixed(1)} ${y(m).toFixed(1)}`; return s; };
  const feitos = Object.keys(p.meses || {}).map(Number);
  const pontos = Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
    const feito = feitos.includes(m), atual = m === pp.d.mes;
    return `<circle class="${feito ? 'pp-feito' : 'pp-vazio'}${m > pp.d.mes ? ' pp-fut' : ''}" cx="${x(m)}" cy="${y(m).toFixed(1)}" r="${atual ? 6 : 4}"/>
      <text class="${atual ? 'pp-atual' : ''}" x="${x(m)}" y="96">${ppMes(m)[0].toUpperCase()}</text>`;
  }).join('');
  const lista = feitos.map(ppMes).join(', ');
  return `<svg class="pp-linha" viewBox="0 0 300 102" role="img" aria-label="${feitos.length ? `Meses registrados: ${esc(lista)}` : 'Nenhum mês registrado ainda'}">
    <path class="pp-resto" d="${curva(1, 12)}L250 40"/><path class="pp-andou" d="M0 ${y(1).toFixed(1)}${curva(1, pp.d.mes).replace('M', 'L')}"/>
    ${pontos}<image href="img/mao-somos-um.png" x="240" y="0" width="58" height="58"/></svg>`;
}

async function meuProposito() {
  if (!id || !$('#proposito')) return;
  const { data: d, error } = await sb.rpc('meu_proposito', { p_token: id });
  $('#bloco-proposito').hidden = !!error || !d;
  if (error || !d) return;
  pp.d = d;
  if (d.proposito) ppVer(); else ppVazio();
}

function ppVazio() {
  $('#proposito').innerHTML = `<h3>O que você quer viver com Deus neste ano?</h3>
    <p class="sub">Escreva um alvo e acompanhe mês a mês. Você pode mudar quando quiser. Fica guardado só no seu link pessoal.</p>
    ${pp.d.aberto ? '<button type="button" class="inst-btn" id="pp-comecar">Escrever meu propósito</button>' : ''}`;
  if (pp.d.aberto) $('#pp-comecar').onclick = ppForm;
}

function ppForm() {
  const p = pp.d.proposito || { area: '', alvo: '', passo: '' };
  $('#proposito').innerHTML = `<p class="pa-lab" id="pp-area-lab" style="margin-top:0">Em que área?</p>
    <div class="dn-grade" role="group" aria-labelledby="pp-area-lab">${Object.entries(PP_AREAS).map(([k, a]) => `<button type="button" class="dn-chip${k === p.area ? ' on' : ''}" data-area="${k}" aria-pressed="${k === p.area}">${a[0]}</button>`).join('')}</div>
    <label class="pa-lab" for="pp-alvo">Em 2027 eu quero...</label><textarea id="pp-alvo" class="sm-in" rows="3" maxlength="300"></textarea>
    <label class="pa-lab" for="pp-passo">Meu próximo passo (opcional)</label><input id="pp-passo" class="sm-in" maxlength="200">
    <p class="sub">🔒 É entre você e Deus: não aparece nas telas da secretaria nem do pastor. Quem abrir o seu link pessoal consegue ver, por isso não compartilhe o link.</p>
    <button type="button" class="inst-btn" id="pp-salvar">Salvar meu propósito</button>
    <button type="button" class="inst-depois" id="pp-voltar">Voltar sem salvar</button>`;
  let area = p.area;
  const alvo = $('#pp-alvo'), passo = $('#pp-passo');
  alvo.value = p.alvo; passo.value = p.passo;
  const exemplos = () => { const a = PP_AREAS[area] || PP_AREAS.deus, ex = area === 'outro' ? '' : 'Ex.: '; alvo.placeholder = ex + a[1]; passo.placeholder = ex + a[2]; };
  exemplos();
  document.querySelectorAll('#proposito [data-area]').forEach((b) => (b.onclick = () => {
    area = b.dataset.area;
    document.querySelectorAll('#proposito [data-area]').forEach((o) => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b); });
    exemplos();
  }));
  $('#pp-voltar').onclick = () => {
    if ((alvo.value !== p.alvo || passo.value !== p.passo || area !== p.area) && !confirm('Sair sem salvar?')) return;
    if (pp.d.proposito) ppVer(); else ppVazio();
  };
  $('#pp-salvar').onclick = async (e) => {
    if (!area) return mnToast('Escolha uma área.');
    if (alvo.value.trim().length < 3) { mnToast('Escreva o que você quer viver em 2027.'); alvo.focus(); return; }
    await ppGravar(e.currentTarget, 'meu_proposito_salvar', { p_area: area, p_alvo: alvo.value, p_passo: passo.value }, 'Propósito guardado. Deus te abençoe nessa caminhada! 🙏');
  };
}

function ppVer() {
  const { proposito: p, aberto, mes } = pp.d, a = PP_AREAS[p.area] || PP_AREAS.outro, reg = (p.meses || {})[mes];
  const outros = Object.entries(p.meses || {}).sort((x, y) => y[0] - x[0]);
  $('#proposito').innerHTML = `<div class="pp-area">${esc(a[0])}</div>
    <h3 class="pp-alvo">${esc(p.alvo)}</h3>
    ${p.passo ? `<p class="pp-passo"><b>Próximo passo:</b> ${esc(p.passo)}</p>` : ''}
    ${ppLinha(p)}
    ${p.alcancado_em ? `<div class="sm-obrigado">🙌 Alvo alcançado em ${esc(p.alcancado_em.slice(8, 10))}/${esc(p.alcancado_em.slice(5, 7))}. Glória a Deus!</div>` : ''}
    <div id="pp-mes"></div>
    ${outros.length ? `<details class="pp-hist"><summary>Minhas anotações (${outros.length})</summary>${outros.map(([m, r]) => `<div class="lin"><div><b>${esc(ppMes(+m))}</b> · ${esc(PP_COMO[r.como] || '')}${r.nota ? `<div class="sub">${esc(r.nota)}</div>` : ''}</div></div>`).join('')}</details>` : ''}
    <div class="pp-acoes"><a class="bt" id="pp-ajuda" href="${a[3]}" hidden>${esc(a[4])}</a>
    ${aberto ? `<button type="button" class="bt" id="pp-mudar">Mudar meu propósito</button>
      <button type="button" class="bt" id="pp-alcancei">${p.alcancado_em ? 'Ainda estou buscando' : '🙌 Alcancei!'}</button>` : ''}</div>`;
  // O atalho só aparece se o bloco que ajuda existe para esta pessoa (os outros blocos chegam depois)
  const mostrarAjuda = () => { const l = $('#pp-ajuda'), alvo = a[3] && $(a[3]); if (l) l.hidden = !alvo || alvo.hidden; };
  mostrarAjuda();
  if (a[3] && $(a[3])) { pp.obs?.disconnect(); pp.obs = new MutationObserver(mostrarAjuda); pp.obs.observe($(a[3]), { attributes: true, attributeFilter: ['hidden'] }); }
  if (!aberto) return;
  $('#pp-mudar').onclick = ppForm;
  $('#pp-alcancei').onclick = (e) => ppGravar(e.currentTarget, 'meu_proposito_alcancado', { p_sim: !p.alcancado_em }, p.alcancado_em ? 'Pronto. Siga firme!' : 'Glória a Deus! Que alegria! 🙌');
  if (reg) $('#pp-mes').innerHTML = `<div class="feito">✓ ${esc(ppMes(mes)[0].toUpperCase() + ppMes(mes).slice(1))} registrado: ${esc(PP_COMO[reg.como] || '')} <button type="button" class="le-desfazer" id="pp-trocar">Mudar</button></div>`;
  if (reg) $('#pp-trocar').onclick = () => ppPergunta(reg);
  else if (!p.alcancado_em) ppPergunta(null);
}

function ppPergunta(reg) {
  const { mes } = pp.d;
  $('#pp-mes').innerHTML = `<div class="pp-perg"><b id="pp-como-lab">Como está indo em ${esc(ppMes(mes))}?</b>
    <div class="dn-grade" role="group" aria-labelledby="pp-como-lab">${Object.entries(PP_COMO).map(([k, t]) => `<button type="button" class="dn-chip" data-como="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
    <div id="pp-nota-box" hidden><label class="pa-lab" for="pp-nota">Quer anotar algo? (opcional)</label><textarea id="pp-nota" class="sm-in" rows="2" maxlength="500"></textarea>
    <button type="button" class="bt r" id="pp-registrar">Registrar ${esc(ppMes(mes))}</button></div></div>`;
  let como = '';
  const escolher = (k) => { como = k; $('#pp-nota-box').hidden = false; document.querySelectorAll('[data-como]').forEach((b) => { b.classList.toggle('on', b.dataset.como === k); b.setAttribute('aria-pressed', b.dataset.como === k); }); };
  document.querySelectorAll('[data-como]').forEach((b) => (b.onclick = () => escolher(b.dataset.como)));
  if (reg) { escolher(reg.como); $('#pp-nota').value = reg.nota || ''; }
  $('#pp-registrar').onclick = (e) => ppGravar(e.currentTarget, 'meu_proposito_mes', { p_como: como, p_nota: $('#pp-nota').value },
    como === 'recomecar' ? 'Todo dia é dia de recomeçar. Deus está com você! 🙏' : 'Registrado. Siga firme! 🙌');
}

async function ppGravar(botao, funcao, dados, msg) {
  botao.disabled = true;
  const { data: r, error } = await sb.rpc(funcao, { p_token: id, ...dados });
  if (error || !r?.ok) { botao.disabled = false; mnToast(r?.erro === 'prazo' ? 'O ano de 2027 já terminou.' : 'Não consegui salvar agora. Confira a internet e tente de novo.'); return; }
  mnToast(msg);
  await meuProposito();
  $('#bloco-proposito').scrollIntoView({ block: 'start' });
}
