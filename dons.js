// 20/12/2026 · Banco de dons e talentos.
// Minha Somos Um: o membro marca o que sabe fazer (minhaDons, função minha_dons pelo link pessoal).
// App: Membros → filtro "🎁 Banco de dons" (renderDons) mostra gráfico de barras dos dons (toque abre quem tem) e a lista por pessoa, com WhatsApp.
// Tabela membros_dons (SQL 2026-12-20-dons.sql). Ligado ao cadastro: membro_id.

const DONS = [
  ['🎤', 'Cantar / louvor'], ['🎸', 'Tocar instrumento'], ['🎚️', 'Som e projeção'], ['📸', 'Foto e vídeo'], ['📱', 'Redes sociais'], ['🎨', 'Design e artes'],
  ['🧸', 'Cuidar de crianças'], ['📚', 'Ensinar / dar aula'], ['🤝', 'Recepção e acolhimento'], ['🙏', 'Intercessão'], ['💬', 'Aconselhar / ouvir'], ['🎭', 'Teatro e dança'],
  ['🍲', 'Cozinhar'], ['🧹', 'Limpeza e organização'], ['🧵', 'Costura e artesanato'], ['🌱', 'Jardinagem'], ['🔌', 'Elétrica'], ['🚰', 'Hidráulica'],
  ['🧱', 'Pedreiro / pintura'], ['🔧', 'Mecânica'], ['🚗', 'Dirigir / caronas'], ['💻', 'Informática'], ['🩺', 'Saúde'], ['⚖️', 'Jurídico'],
  ['📊', 'Contabilidade / finanças'], ['🌎', 'Idiomas'], ['⚽', 'Esportes'], ['📝', 'Escrever / secretaria'],
];
const donIco = (d) => (DONS.find((x) => x[1] === d) || ['✨'])[0];

// ---------- Minha Somos Um ----------
async function minhaDons() {
  if (typeof id === 'undefined' || !id || !document.getElementById('dons')) return;
  const { data, error } = await sb.rpc('minha_dons', { p_token: id });
  if (error || !data) return;
  document.getElementById('bloco-dons').hidden = false;
  const marcados = new Set(data.dons || []);
  const caixa = document.getElementById('dons');
  caixa.innerHTML = `<p class="sub" style="margin-top:0">Marque o que você sabe ou gosta de fazer. A liderança vai lembrar de você quando precisar, e você pode ajudar um irmão.</p>
    <div class="dn-grade">${DONS.map(([i, d]) => `<button type="button" class="dn-chip${marcados.has(d) ? ' on' : ''}" data-dom="${esc(d)}" aria-pressed="${marcados.has(d)}">${i} ${esc(d)}</button>`).join('')}</div>
    <label class="pa-lab" for="dn-outro">Outro (opcional)</label><input id="dn-outro" maxlength="200" value="${esc(data.outro || '')}" placeholder="Ex.: libras, marcenaria">
    <button type="button" class="bt r" id="dn-salvar">Salvar meus dons</button>`;
  caixa.querySelectorAll('.dn-chip').forEach((b) => (b.onclick = () => { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); }));
  document.getElementById('dn-salvar').onclick = async (e) => {
    const bt = e.currentTarget; bt.disabled = true;
    const dons = [...caixa.querySelectorAll('.dn-chip.on')].map((b) => b.dataset.dom);
    const { error: er } = await sb.rpc('minha_dons', { p_token: id, p_dons: dons, p_outro: document.getElementById('dn-outro').value });
    bt.disabled = false;
    if (er) return mnToast('Não consegui salvar agora. Tente de novo.');
    mnToast(dons.length ? 'Obrigado! Seus dons foram guardados. 🎁' : 'Pronto, atualizado.');
  };
}

// ---------- App da secretaria: Membros → Banco de dons ----------
const dn = { lista: null, erro: false, dom: '' };
async function dnCarregar() {
  const { data, error } = await sb.from('membros_dons').select('*');
  dn.erro = !!error; dn.lista = data || [];
  if (estado.aba === 'membros') renderMembros();
}
function renderDons(busca) {
  if (dn.lista === null) { dnCarregar(); dn.lista = []; }
  const porMembro = Object.fromEntries(dn.lista.map((x) => [x.membro_id, x]));
  const ativos = estado.membros.filter((m) => m.situacao === 'ativo' && porMembro[m.id]);
  const conta = (d) => ativos.filter((m) => porMembro[m.id].dons.includes(d)).length;
  const comOutro = ativos.filter((m) => porMembro[m.id].outro);
  const lista = ativos.filter((m) => (!dn.dom || (dn.dom === '__outro' ? porMembro[m.id].outro : porMembro[m.id].dons.includes(dn.dom)))
    && (!busca || m.nome.toLowerCase().includes(busca) || porMembro[m.id].outro.toLowerCase().includes(busca)));
  const totalAtivos = estado.membros.filter((m) => m.situacao === 'ativo').length;
  const totalMarcas = ativos.reduce((s, m) => s + porMembro[m.id].dons.length, 0);
  const ranking = DONS.map(([i, d]) => ({ i, d, n: conta(d) })).filter((x) => x.n).sort((a, b) => b.n - a.n || a.d.localeCompare(b.d));
  if (comOutro.length) ranking.push({ i: '✨', d: '__outro', rotulo: 'Outros (escritos)', n: comOutro.length });
  const maior = Math.max(1, ...ranking.map((x) => x.n));
  const vazios = DONS.filter(([, d]) => !conta(d));
  const pct = (n, t) => (t ? Math.round((n / t) * 100) : 0);
  const quem = (d) => ativos.filter((m) => (d === '__outro' ? porMembro[m.id].outro : porMembro[m.id].dons.includes(d)));
  $('#aba-membros').innerHTML = `
    <div class="barra"><input id="mb-busca" placeholder="Buscar por nome ou dom" value="${esc(busca)}"></div>
    <div class="barra"><select id="mb-filtro"><option value="ativo">Ativos</option><option value="dons" selected>🎁 Banco de dons</option></select></div>
    ${dn.erro ? '<div class="aviso">Para usar o banco de dons, falta rodar o SQL 2026-12-20-dons.sql no Supabase.</div>' : ''}
    <p class="dica">Os membros marcam os dons na <b>Minha Somos Um</b>. ${ativos.length} ${ativos.length === 1 ? 'pessoa já marcou' : 'pessoas já marcaram'}. Toque num dom para ver quem tem.</p>
    ${ativos.length ? `<div class="dn-resumo">
      <div class="dn-num"><b>${ativos.length}</b><span>de ${totalAtivos} membros ativos já marcaram (${pct(ativos.length, totalAtivos)}%)</span>
        <div class="dn-adesao"><i style="width:${pct(ativos.length, totalAtivos)}%"></i></div></div>
      <div class="dn-num"><b>${(totalMarcas / ativos.length).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</b><span>dons por pessoa, em média</span></div>
      <div class="dn-num"><b>${ranking.filter((x) => x.d !== '__outro').length}</b><span>de ${DONS.length} dons têm alguém</span></div>
    </div>
    <div class="card dn-grafico" id="dn-grafico"><div class="dn-tit">📊 Dons da igreja, do mais marcado ao menos marcado</div>
      ${ranking.map((x) => { const aberto = dn.dom === x.d;
        return `<button type="button" class="dn-barra${aberto ? ' on' : ''}" data-dn-filtro="${esc(x.d)}" aria-expanded="${aberto}">
          <span class="dn-rot">${x.i} ${esc(x.rotulo || x.d)}</span>
          <span class="dn-trilho"><i style="width:${Math.max(4, (x.n / maior) * 100)}%"></i></span>
          <span class="dn-qtd"><b>${x.n}</b> <small>${pct(x.n, ativos.length)}%</small></span></button>
          ${aberto ? `<div class="dn-explode">${quem(x.d).map((m) => { const tel = telefoneWa(m.telefone);
            return `<span class="dn-pessoa">${esc(m.nome)}${tel ? ` <a target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=${tel}" title="WhatsApp">💬</a>` : ''}</span>`; }).join('')}</div>` : ''}`; }).join('')}
      ${vazios.length ? `<div class="dn-vazios"><b>Ninguém marcou ainda:</b> ${vazios.map(([i, d]) => `${i} ${esc(d)}`).join(' · ')}</div>` : ''}
    </div>` : ''}
    ${dn.dom ? `<p class="dica">Mostrando quem marcou <b>${esc(dn.dom === '__outro' ? 'Outros' : dn.dom)}</b>. <a href="#" data-dn-filtro="${esc(dn.dom)}">Ver todos</a></p>` : ''}
    ${lista.map((m) => { const x = porMembro[m.id], tel = telefoneWa(m.telefone);
      return `<div class="card linha">${avatar(m)}<div class="info clicavel" data-editar="${m.id}"><div class="nome">${esc(m.nome)}</div>
        <div class="sub">${x.dons.map((d) => `${donIco(d)} ${esc(d)}`).join(' · ')}${x.outro ? `${x.dons.length ? ' · ' : ''}✨ ${esc(x.outro)}` : ''}</div></div>
        ${tel ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=${tel}">WhatsApp</a>` : ''}</div>`; }).join('')
      || `<div class="card vazio">${dn.lista.length ? 'Ninguém com esse filtro.' : 'Ninguém marcou os dons ainda. Peça no culto para cada um abrir a Minha Somos Um e marcar.'}</div>`}`;
  $('#mb-busca').oninput = renderMembros;
  $('#mb-filtro').onchange = renderMembros;
}
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-dn-filtro]');
  if (!f) return;
  e.preventDefault();
  dn.dom = dn.dom === f.dataset.dnFiltro ? '' : f.dataset.dnFiltro;
  renderMembros();
});
