// 20/12/2026 · Revisão geral (Anderson escolheu "Adesão + mutirão")
// 1. Painel → "Quem já usa o app": quantos receberam o link da Minha Somos Um, quantos já abriram
//    (membros.minha_visto_em, marcado pela própria página) e quantos ligaram os avisos no celular
//    (função adesao_sinais). Quem recebeu e não abriu ganha um botão "Lembrar" pelo WhatsApp.
// 2. Membros → Mutirão → "Conferir um por um": a secretaria confere batismo, e-mail, WhatsApp,
//    nascimento e data de casamento direto no celular, uma pessoa por vez.
//    Quem já foi conferido fica no banco (tabela envios, id conf__<membro>), para todos os secretários verem.
// Usa as funções do index.html (estado, sb, esc, avatar, idade, telefoneWa, minhaLer, LINK_MINHA...).

// ---------- 1. Quem já usa o app ----------
let adesaoAvisos = null; // Set com os ids de quem ligou os avisos; null = ainda não carregou
let adesaoSemSql = false;
async function adesaoCarregar() {
  adesaoAvisos = new Set();
  if (minhaBanco === null) { minhaBanco = {}; await minhaCarregar(); }
  const { data, error } = await sb.rpc('adesao_sinais');
  if (error) adesaoSemSql = true;
  else (data || []).forEach((x) => adesaoAvisos.add(x.membro_id));
  if (estado.aba === 'painel') renderPainel();
}
function adesaoPublico() {
  return estado.membros.filter((m) => m.situacao === 'ativo' && m.token_link && telefoneWa(m.telefone) && (idade(m) ?? 99) >= 12);
}
function textoLembrarMinha(m) {
  return `Paz do Senhor, ${primeiroNome(m.nome)}! 🙌 Tudo bem? 😊\n\nPassando para lembrar do seu link pessoal da *Minha Somos Um*: lá estão as suas escalas, a agenda da semana, o Pix da igreja e o pedido de oração, tudo num lugar só.\n\n👉 ${LINK_MINHA}?p=${m.token_link}\n\n📲 Ao abrir, siga o aviso *"Deixe a Minha Somos Um no seu celular"* e o ícone da igreja fica na sua tela inicial. O link é só seu, não compartilhe.\n\nMinistério Cristão Somos Um – Resgatando Vidas\n📸 Instagram: https://www.instagram.com/mcsomosum`;
}
function htmlAdesao() {
  if (adesaoAvisos === null) adesaoCarregar();
  const env = minhaLer();
  const pub = adesaoPublico();
  const temColuna = estado.membros.some((m) => 'minha_visto_em' in m);
  const abriu = (m) => !!m.minha_visto_em;
  const recebeu = pub.filter((m) => env[m.id] || abriu(m));
  const abriram = pub.filter(abriu);
  const comAvisos = pub.filter((m) => adesaoAvisos && adesaoAvisos.has(m.id));
  const naoAbriram = pub.filter((m) => env[m.id] && !abriu(m)).sort((a, b) => env[a.id].localeCompare(env[b.id]));
  const faltaEnviar = pub.filter((m) => !env[m.id] && !abriu(m)).length;
  const dia = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  return `
    <h2>📱 Quem já usa o app</h2>
    <div class="card" id="adesao">
      ${graficoBarras([
        { rot: '📨 Receberam o link', v: recebeu.length },
        { rot: '👀 Já abriram', v: temColuna ? abriram.length : 0 },
        { rot: '🔔 Ligaram os avisos', v: comAvisos.length }], pub.length)}
      <p class="dica">Contando os ${pub.length} cadastros ativos com 12 anos ou mais e WhatsApp. "Já abriram" conta quem entrou na Minha Somos Um pelo menos uma vez.</p>
      ${!temColuna || adesaoSemSql ? '<p class="dica">⚠️ Falta um ajuste no banco para mostrar quem já abriu e quem ligou os avisos.</p>' : ''}
      <div class="acoes" style="margin-top:10px;flex-wrap:wrap">
        ${faltaEnviar ? `<button class="btn btn-wa" id="ad-enviar">Enviar o link (faltam ${faltaEnviar}) ▶</button>` : '<span class="sub" style="color:var(--green)">✓ Todos já receberam o link</span>'}
        <button class="btn btn-pri" data-ir-aba="uso">📊 Relatório completo</button>
        <a class="btn btn-sec" href="cartaz-eu.html">🖨️ Cartaz "Domingo do App"</a>
      </div>
      ${temColuna && naoAbriram.length ? `<details style="margin-top:12px"><summary class="nome" style="cursor:pointer">Receberam e ainda não abriram (${naoAbriram.length})</summary>
        <p class="dica" style="margin:6px 0">Um lembrete carinhoso ajuda. Uns 20 por dia, para o WhatsApp não achar que é spam.</p>
        ${naoAbriram.map((m) => `<div class="linha" style="margin-top:8px">${avatar(m)}<div class="info"><div class="nome">${esc(m.nome)}</div>
          <div class="sub">link enviado em ${dia(env[m.id])}</div></div><button class="btn btn-wa" data-ad-lembrar="${m.id}">Lembrar</button></div>`).join('')}
      </details>` : ''}
    </div>`;
}
function ligarAdesao() {
  const bt = $('#ad-enviar');
  if (bt) bt.onclick = () => { mostrarAba('membros'); const f = $('#mb-filtro'); if (f) { f.value = 'minha'; renderMembros(); } window.scrollTo(0, 0); };
  document.querySelectorAll('[data-ad-lembrar]').forEach((b) => (b.onclick = () => {
    const m = estado.membros.find((x) => x.id === b.dataset.adLembrar);
    window.open(`https://api.whatsapp.com/send?phone=${telefoneWa(m.telefone)}&text=${encodeURIComponent(textoLembrarMinha(m))}`, '_blank');
    minhaMarcar(m.id);
    renderPainel();
  }));
}

// ---------- 2. Conferir um por um ----------
let confBanco = null; // { membro_id: data em que foi conferido }
const confPulados = new Set();
async function confCarregar() {
  const { data, error } = await sb.from('envios').select('id,data').like('id', 'conf\\_\\_%');
  confBanco = error ? {} : Object.fromEntries((data || []).map((x) => [x.id.slice(6), x.data?.at || '']));
  if ($('#conf-tela')) renderConferir();
}
function confMarcar(id) {
  const agora = new Date().toISOString();
  (confBanco = confBanco || {})[id] = agora;
  return sb.from('envios').upsert({ id: 'conf__' + id, data: { at: agora, por: estado.email || '' }, updated_at: agora });
}
// O que vale conferir de cada pessoa (ativos com 12+ ou sem nascimento)
function confItens(m) {
  const f = [];
  if (!m.batizado) f.push('batismo');
  if (!m.nascimento) f.push('nascimento');
  if (!telefoneWa(m.telefone)) f.push('whatsapp');
  if (!m.email) f.push('email');
  if (['casado', 'uniao_estavel'].includes(m.estado_civil) && !m.casamento) f.push('casamento');
  return f;
}
const CONF_NOMES = { batismo: 'batismo', nascimento: 'nascimento', whatsapp: 'WhatsApp', email: 'e-mail', casamento: 'data de casamento' };
function confFila() {
  const feitos = confBanco || {};
  return estado.membros
    .filter((m) => m.situacao === 'ativo' && (idade(m) ?? 99) >= 12 && !feitos[m.id] && confItens(m).length)
    .sort((a, b) => confItens(b).length - confItens(a).length || a.nome.localeCompare(b.nome));
}
function abrirConferir() {
  confPulados.clear();
  renderConferir();
  window.scrollTo(0, 0);
}
function renderConferir() {
  if (confBanco === null) { confBanco = {}; confCarregar(); }
  const fila = confFila();
  const lista = fila.filter((m) => !confPulados.has(m.id));
  const m = lista[0] || fila[0];
  const hojeBR = new Date().toLocaleDateString('pt-BR');
  const hojeN = Object.values(confBanco || {}).filter((at) => at && new Date(at).toLocaleDateString('pt-BR') === hojeBR).length;
  const sec = $('#aba-membros');
  if (!m) {
    sec.innerHTML = `${barraVoltar('Conferir cadastros', 'membros')}<div id="conf-tela" class="card vazio">Tudo conferido! 🙌<br>Ninguém com batismo, e-mail, WhatsApp, nascimento ou casamento para conferir.</div>`;
    return;
  }
  const it = confItens(m);
  const i = idade(m);
  const campo = (id, rot, tipo, valor, extra = '') => `<label for="${id}">${rot}</label><input id="${id}" type="${tipo}" value="${esc(valor || '')}" ${extra}>`;
  sec.innerHTML = `
    ${barraVoltar('Conferir cadastros', 'membros')}
    <div id="conf-tela">
    <p class="dica">Faltam <b>${fila.length}</b> ${fila.length === 1 ? 'pessoa' : 'pessoas'} para conferir. Conferidos hoje: <b>${hojeN}</b>. Preencha só o que você sabe; o resto a própria pessoa completa pelo link.</p>
    <div class="card">
      <div class="linha">${avatar(m)}<div class="info"><div class="nome">${esc(m.nome)}</div>
        <div class="sub">${i != null ? i + ' anos · ' : ''}${esc(CATEGORIAS[m.categoria] || m.categoria || '')}${m.telefone ? ' · ' + esc(m.telefone) : ''}</div>
        <div class="sub">Conferir: ${esc(it.map((x) => CONF_NOMES[x]).join(', '))}</div></div></div>
      ${it.includes('batismo') ? `<label>💧 É batizado(a) nas águas?</label>
        <div class="acoes" style="margin-top:4px"><button class="btn btn-sec" data-conf-bat="sim">Sim, é batizado(a)</button><button class="btn btn-sec" data-conf-bat="nao">Ainda não</button></div>
        <input type="hidden" id="conf-bat" value="">
        <div id="conf-bloco-data-bat" class="oculto">${campo('conf-data-bat', 'Data do batismo (se souber)', 'date', '')}</div>` : ''}
      ${it.includes('nascimento') ? campo('conf-nasc', '🎂 Data de nascimento', 'date', '') : ''}
      ${it.includes('whatsapp') ? campo('conf-tel', '📱 WhatsApp (com DDD)', 'tel', m.telefone, 'inputmode="tel" placeholder="(41) 99999-9999"') : ''}
      ${it.includes('email') ? campo('conf-email', '✉️ E-mail', 'email', '', 'inputmode="email" autocomplete="off" placeholder="nome@exemplo.com"') : ''}
      ${it.includes('casamento') ? campo('conf-cas', `💍 Data de casamento${m.conjuge_nome ? ' (com ' + esc(m.conjuge_nome) + ')' : ''}`, 'date', '') : ''}
      <div class="acoes" style="margin-top:14px;flex-wrap:wrap">
        <button class="btn btn-pri" id="conf-salvar">Salvar e próximo ▶</button>
        <button class="btn btn-sec" id="conf-pular">Pular</button>
      </div>
      <div class="acoes" style="margin-top:8px;flex-wrap:wrap">
        ${telefoneWa(m.telefone) ? '<button class="btn btn-wa" id="conf-pedir">Pedir pelo WhatsApp</button>' : ''}
        <button class="btn btn-sec" data-editar="${m.id}">Abrir cadastro completo</button>
      </div>
    </div></div>`;
  vigiarAlteracoes(sec);
  sec.querySelectorAll('[data-conf-bat]').forEach((b) => (b.onclick = () => {
    $('#conf-bat').value = b.dataset.confBat;
    sec.querySelectorAll('[data-conf-bat]').forEach((x) => x.classList.toggle('btn-pri', x === b));
    sec.querySelectorAll('[data-conf-bat]').forEach((x) => x.classList.toggle('btn-sec', x !== b));
    $('#conf-bloco-data-bat').classList.toggle('oculto', b.dataset.confBat !== 'sim');
    telaSuja = true;
  }));
  $('#conf-pular').onclick = () => { telaSuja = false; confPulados.add(m.id); if (!fila.some((x) => !confPulados.has(x.id))) confPulados.clear(); renderConferir(); window.scrollTo(0, 0); };
  const pe = $('#conf-pedir');
  if (pe) pe.onclick = () => { pedirDados(m); if (typeof mutMarcar === 'function') mutMarcar(m.id); };
  $('#conf-salvar').onclick = () => salvarConferir(m, it);
}
async function salvarConferir(m, it) {
  const mud = {};
  const val = (id) => ($('#' + id)?.value || '').trim();
  if (it.includes('batismo')) {
    const r = val('conf-bat');
    if (!r) return toast('Responda se é batizado(a) ou toque em Pular.');
    if (r === 'sim') {
      mud.batizado = true;
      if (val('conf-data-bat')) mud.data_batismo = val('conf-data-bat');
      if (m.categoria === 'crianca_jovem') mud.categoria = 'membro';
    }
  }
  if (val('conf-nasc')) mud.nascimento = val('conf-nasc');
  if (it.includes('whatsapp') && val('conf-tel') && val('conf-tel') !== (m.telefone || '')) {
    if (!telefoneWa(val('conf-tel'))) return toast('WhatsApp incompleto: coloque o DDD e o número.');
    mud.telefone = val('conf-tel');
  }
  if (val('conf-email')) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('conf-email'))) return toast('Esse e-mail parece incompleto.');
    mud.email = val('conf-email').toLowerCase();
  }
  if (val('conf-cas')) mud.casamento = val('conf-cas');
  const hojeIso = isoDe(hoje());
  for (const k of ['nascimento', 'data_batismo', 'casamento']) if (mud[k] && mud[k] > hojeIso) return toast('Tem uma data no futuro. Confira, por favor.');
  const bt = $('#conf-salvar'); bt.disabled = true;
  if (Object.keys(mud).length) {
    const { error } = await sb.from('membros').update(mud).eq('id', m.id);
    if (error) { bt.disabled = false; return toast('Erro ao salvar: ' + error.message); }
    Object.assign(m, mud);
  }
  await confMarcar(m.id);
  telaSuja = false;
  toast(`✓ ${primeiroNome(m.nome)} conferido(a)`);
  renderConferir();
  window.scrollTo(0, 0);
}
