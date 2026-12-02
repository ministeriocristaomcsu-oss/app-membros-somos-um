// Pedidos de oração: aba "Oração" do app. O público envia pela página oracao.html (sem login).
// Usa do index.html: sb, estado, $, esc, toast, telefoneWa, mostrarAba.
const LINK_ORACAO = new URL('oracao.html', location.href).href;
const OR_SITUACOES = { novo: 'Novos', orando: 'Orando', respondido: 'Respondidos 🙌', arquivado: 'Arquivados' };
const ora = { lista: null, erro: null, filtro: 'abertos', aberto: null };

async function oraCarregar() {
  const { data, error } = await sb.from('pedidos_oracao').select('*').order('criado_em', { ascending: false }).limit(500);
  ora.erro = error; ora.lista = data || [];
  oraBadge();
  if (estado.aba === 'oracao') renderOracao();
}
function oraBadge() {
  const n = (ora.lista || []).filter((p) => p.situacao === 'novo').length;
  ['#badge-oracao', '#badge-oracao2'].forEach((b) => { const e = $(b); if (e) { e.textContent = n; e.classList.toggle('oculto', !n); } });
}
const oraData = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

// Pedidos deixados no cadastro de visitante (últimos 60 dias) também aparecem aqui, só para leitura
function oraDeVisitantes() {
  const lim = new Date(); lim.setDate(lim.getDate() - 60);
  return (estado.visitantes || []).filter((v) => (v.pedido_oracao || '').trim() && new Date(v.criado_em || v.primeira_visita) >= lim);
}

function oraCard(p) {
  const tel = p.telefone && telefoneWa(p.telefone);
  const quem = p.nome ? esc(p.nome) : '<i>Sem nome</i>';
  const tags = [p.sigilo ? '<span class="tag">🔒 particular</span>' : '', p.quer_contato ? '<span class="tag">📞 quer conversar</span>' : '',
    p.situacao !== 'novo' ? `<span class="tag tag-faixa">${esc(OR_SITUACOES[p.situacao])}</span>` : ''].join('');
  const aberto = ora.aberto === p.id;
  return `<div class="card" data-ora="${p.id}">
    <div class="nome">${quem} <span class="sub" style="font-weight:400">· ${oraData(p.criado_em)}</span></div>
    ${tags ? `<div style="margin:6px 0">${tags}</div>` : ''}
    <div style="white-space:pre-wrap;margin-top:6px">${esc(p.pedido)}</div>
    ${p.observacoes ? `<div class="sub" style="margin-top:6px">📝 ${esc(p.observacoes)}</div>` : ''}
    <div class="acoes" style="margin-top:12px">
      ${p.situacao === 'novo' ? '<button class="btn btn-pri" data-ora-sit="orando">🙏 Estamos orando</button>' : ''}
      ${p.situacao !== 'respondido' ? '<button class="btn btn-sec" data-ora-sit="respondido">🙌 Deus respondeu</button>' : ''}
      ${tel ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(`Olá${p.nome ? ', ' + p.nome.split(' ')[0] : ''}! Aqui é do Ministério Cristão Somos Um. Recebemos o seu pedido de oração e estamos orando por você. 🙏`)}">WhatsApp</a>` : ''}
      <button class="btn btn-sec" data-ora-mais>${aberto ? 'Fechar' : 'Mais'}</button>
    </div>
    ${aberto ? `<label>Anotação da equipe</label><textarea class="ora-obs" style="min-height:70px" maxlength="2000">${esc(p.observacoes)}</textarea>
      <div class="acoes">
        <button class="btn btn-sec" data-ora-salvar>Salvar anotação</button>
        ${p.situacao !== 'arquivado' ? '<button class="btn btn-sec" data-ora-sit="arquivado">Arquivar</button>' : '<button class="btn btn-sec" data-ora-sit="orando">Voltar para "orando"</button>'}
        <button class="btn btn-perigo" data-ora-excluir>Excluir</button>
      </div>` : ''}
  </div>`;
}

function renderOracao() {
  const el = $('#aba-oracao'); if (!el) return;
  if (ora.lista === null) { el.innerHTML = '<h2>Pedidos de oração</h2><div class="card vazio">Carregando…</div>'; oraCarregar(); return; }
  if (ora.erro) {
    el.innerHTML = `<h2>Pedidos de oração</h2><div class="aviso">${/does not exist|schema cache|relation/i.test(ora.erro.message) ? 'Falta rodar uma vez o arquivo 2026-11-28-pedidos-oracao.sql no Supabase (SQL Editor). Depois disso, esta aba funciona.' : 'Erro ao carregar: ' + esc(ora.erro.message)}</div>`;
    return;
  }
  const conta = (s) => ora.lista.filter((p) => p.situacao === s).length;
  const filtros = [['abertos', `Abertos (${conta('novo') + conta('orando')})`], ['respondido', `Respondidos (${conta('respondido')})`], ['arquivado', `Arquivados (${conta('arquivado')})`]];
  const lista = ora.lista.filter((p) => (ora.filtro === 'abertos' ? ['novo', 'orando'].includes(p.situacao) : p.situacao === ora.filtro));
  const vis = oraDeVisitantes();
  el.innerHTML = `
    <h2>Pedidos de oração</h2>
    <div class="card">
      <div class="nome">Link para pedir oração</div>
      <p class="dica">Qualquer pessoa manda o pedido pelo celular, sem login (pode ser sem nome). Os pedidos chegam aqui. Quem marca "particular" não deve ter o pedido lido em público.</p>
      <div class="acoes"><button class="btn btn-sec" id="ora-link">Copiar link</button><button class="btn btn-wa" id="ora-wa">Enviar no WhatsApp</button><a class="btn btn-sec" href="cartaz-oracao.html" target="_blank">Cartaz com QR</a></div>
    </div>
    <div class="barra">${filtros.map(([k, t]) => `<button class="btn ${ora.filtro === k ? 'btn-pri' : 'btn-sec'}" style="flex:1;min-width:0;padding:9px 4px;font-size:13px" data-ora-filtro="${k}">${t}</button>`).join('')}</div>
    ${ora.filtro === 'abertos' && lista.some((p) => !p.sigilo) ? '<div class="acoes" style="margin:0 0 12px"><button class="btn btn-sec" id="ora-copiar">Copiar lista para a intercessão (sem os particulares)</button></div>' : ''}
    ${lista.map(oraCard).join('') || '<div class="card vazio">Nenhum pedido aqui.</div>'}
    ${vis.length && ora.filtro === 'abertos' ? `<h2>Deixados por visitantes (60 dias)</h2>
      <p class="dica">Vieram junto com o cadastro de visitante. Para acompanhar a pessoa, use a aba <a href="#" data-ir-aba="visitantes">Visitantes</a>.</p>
      ${vis.map((v) => `<div class="card"><div class="nome">${esc(v.nome)} <span class="sub" style="font-weight:400">· visitante</span></div><div style="white-space:pre-wrap;margin-top:6px">${esc(v.pedido_oracao)}</div></div>`).join('')}` : ''}`;

  $('#ora-link').onclick = () => navigator.clipboard.writeText(LINK_ORACAO).then(() => toast('Link copiado.'), () => toast(LINK_ORACAO));
  $('#ora-wa').onclick = () => window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(`🙏 Precisa de oração? A equipe de intercessão do Ministério Cristão Somos Um quer orar por você. Envie o seu pedido aqui (pode ser sem nome): ${LINK_ORACAO}`), '_blank');
  el.querySelectorAll('[data-ora-filtro]').forEach((b) => (b.onclick = () => { ora.filtro = b.dataset.oraFiltro; ora.aberto = null; renderOracao(); }));
  const cp = $('#ora-copiar');
  if (cp) cp.onclick = () => {
    const txt = '🙏 *Pedidos de oração* (Somos Um)\n\n' + lista.filter((p) => !p.sigilo).map((p) => `• ${p.nome ? p.nome.split(' ')[0] + ': ' : ''}${p.pedido.replace(/\s+/g, ' ').trim()}`).join('\n\n');
    navigator.clipboard.writeText(txt).then(() => toast('Lista copiada. Cole no grupo da intercessão.'), () => toast('Não foi possível copiar.'));
  };
  el.querySelectorAll('[data-ora]').forEach((card) => {
    const p = ora.lista.find((x) => x.id === card.dataset.ora);
    card.querySelectorAll('[data-ora-sit]').forEach((b) => (b.onclick = () => oraSalvar(p, { situacao: b.dataset.oraSit }, { orando: 'Marcado: estamos orando.', respondido: 'Glória a Deus! Marcado como respondido.', arquivado: 'Arquivado.' }[b.dataset.oraSit])));
    card.querySelector('[data-ora-mais]').onclick = () => { ora.aberto = ora.aberto === p.id ? null : p.id; renderOracao(); };
    const sv = card.querySelector('[data-ora-salvar]');
    if (sv) sv.onclick = () => oraSalvar(p, { observacoes: card.querySelector('.ora-obs').value.trim().slice(0, 2000) }, 'Anotação salva.');
    const ex = card.querySelector('[data-ora-excluir]');
    if (ex) ex.onclick = async () => {
      if (!confirm('Excluir este pedido de oração? Não dá para desfazer.')) return;
      const { error } = await sb.from('pedidos_oracao').delete().eq('id', p.id);
      if (error) return toast('Erro: ' + error.message);
      ora.lista = ora.lista.filter((x) => x.id !== p.id); ora.aberto = null; oraBadge(); renderOracao(); toast('Pedido excluído.');
    };
  });
}

async function oraSalvar(p, campos, msg) {
  const { error } = await sb.from('pedidos_oracao').update({ ...campos, atualizado_em: new Date().toISOString() }).eq('id', p.id);
  if (error) return toast('Erro: ' + error.message);
  Object.assign(p, campos); oraBadge(); renderOracao(); toast(msg);
}
