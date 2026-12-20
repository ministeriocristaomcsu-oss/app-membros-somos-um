// 20/12/2026 · Rede de ajuda (ação social) no Painel do pastor → "🤲 Rede de ajuda".
// Registra cestas e outras ajudas entregues. A pessoa é procurada no cadastro (membro_id + WhatsApp);
// quem ainda não é da igreja fica com nome e WhatsApp. Ajuda em dinheiro registra a forma de pagamento (regra do Anderson).
// Tabela ajudas (SQL 2026-12-20-ajudas.sql). Também aparece na linha do tempo da ficha (cuidado.js).
// Usa do index.html: estado, sb, $, esc, toast, renderPainel. Usa do eventos-valores.js: FORMAS_PAGAMENTO, formaPagamentoTexto.

const AJ_TIPOS = { cesta: '🧺 Cesta básica', roupas: '👕 Roupas', remedio: '💊 Remédio', dinheiro: '💵 Ajuda em dinheiro', transporte: '🚗 Transporte', emprego: '💼 Indicação de emprego', visita: '🏠 Visita de apoio', outro: '🤲 Outro' };
const aj = { lista: null, erro: false, form: false };
const ajHoje = () => new Date().toLocaleDateString('en-CA');
const ajData = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');
const ajReais = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

async function ajCarregar() {
  const { data, error } = await sb.from('ajudas').select('*').order('entregue_em', { ascending: false }).limit(300);
  aj.erro = !!error; aj.lista = data || [];
  if (estado.aba === 'painel') renderPainel();
}

function htmlAjudas(ano) {
  if (estado.souMidia) return '';
  if (aj.lista === null) { aj.lista = []; ajCarregar(); }
  const doAno = aj.lista.filter((a) => a.entregue_em.startsWith(String(ano)));
  const mes = ajHoje().slice(0, 7);
  const doMes = aj.lista.filter((a) => a.entregue_em.startsWith(mes));
  const cestas = (l) => l.filter((a) => a.tipo === 'cesta').reduce((t, a) => t + a.quantidade, 0);
  const familias = (l) => new Set(l.map((a) => a.membro_id || a.nome.trim().toLowerCase())).size;
  const dinheiro = doAno.filter((a) => a.tipo === 'dinheiro').reduce((t, a) => t + Number(a.valor || 0), 0);
  return `<h2>🤲 Rede de ajuda</h2>
    ${aj.erro ? '<div class="aviso">Para registrar ajudas, falta rodar o SQL 2026-12-20-ajudas.sql no Supabase.</div>' : ''}
    <div class="kpis">
      <div class="card kpi"><div class="num">${cestas(doMes)}</div><div class="rot">cestas este mês</div></div>
      <div class="card kpi"><div class="num">${cestas(doAno)}</div><div class="rot">cestas em ${ano}</div></div>
      <div class="card kpi"><div class="num">${familias(doAno)}</div><div class="rot">famílias ajudadas em ${ano}</div></div>
      ${dinheiro ? `<div class="card kpi"><div class="num" style="font-size:20px">${ajReais(dinheiro)}</div><div class="rot">ajuda em dinheiro em ${ano}</div></div>` : ''}
    </div>
    <div class="barra"><button class="btn btn-pri" id="aj-novo">+ Registrar ajuda</button></div>
    <div id="aj-form"></div>
    ${aj.lista.slice(0, 8).map((a) => { const m = estado.membros.find((x) => x.id === a.membro_id);
      return `<div class="card linha"><div class="info"${m ? ` data-editar="${m.id}" style="cursor:pointer"` : ''}><div class="nome">${esc(m ? m.nome : a.nome)}${m ? '' : ' <span class="tag">não é da igreja</span>'}</div>
        <div class="sub">${esc(AJ_TIPOS[a.tipo] || a.tipo)}${a.quantidade > 1 ? ` (${a.quantidade})` : ''}${a.tipo === 'dinheiro' ? ` · ${ajReais(a.valor)} · ${esc(formaPagamentoTexto(a.forma_pagamento))}` : ''} · ${ajData(a.entregue_em)}${a.descricao ? ` · ${esc(a.descricao)}` : ''}</div></div>
        <button class="btn btn-sec" data-aj-apagar="${a.id}" aria-label="Apagar">🗑</button></div>`; }).join('') || (aj.erro ? '' : '<div class="card vazio">Nenhuma ajuda registrada ainda.</div>')}
    ${aj.lista.length > 8 ? `<p class="dica">Mostrando as 8 mais recentes de ${aj.lista.length}.</p>` : ''}`;
}

function ajForm() {
  $('#aj-form').innerHTML = `<div class="card" style="border-color:var(--red)">
    <label for="aj-nome">Para quem? (procure no cadastro)</label><input id="aj-nome" list="aj-membros" autocomplete="off" placeholder="Nome da pessoa ou da família">
    <datalist id="aj-membros">${estado.membros.filter((m) => m.situacao === 'ativo').map((m) => `<option value="${esc(m.nome)}">`).join('')}</datalist>
    <div class="sub" id="aj-achou"></div>
    <div id="aj-tel-bloco"><label for="aj-tel">WhatsApp (se não é da igreja)</label><input id="aj-tel" type="tel" inputmode="tel" maxlength="20" placeholder="41 99999-9999"></div>
    <div class="grade"><div><label for="aj-tipo">Tipo de ajuda</label><select id="aj-tipo">${Object.entries(AJ_TIPOS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div>
      <div><label for="aj-qtd">Quantidade</label><input id="aj-qtd" type="number" min="1" max="100" value="1"></div></div>
    <div id="aj-din" class="grade oculto"><div><label for="aj-valor">Valor (R$)</label><input id="aj-valor" type="number" min="0" step="0.01" inputmode="decimal"></div>
      <div><label for="aj-forma">Forma de pagamento</label>${selectFormaHtml('aj-forma', '').replace('<select class="aj-forma">', '<select class="aj-forma" id="aj-forma">')}</div></div>
    <label for="aj-desc">Observação (opcional)</label><input id="aj-desc" maxlength="500" placeholder="Ex.: cesta da campanha de Natal">
    <label for="aj-data">Entregue em</label><input id="aj-data" type="date" value="${ajHoje()}" max="${ajHoje()}">
    <div class="acoes"><button class="btn btn-pri" id="aj-salvar">Salvar</button><button class="btn btn-sec" id="aj-cancelar">Cancelar</button></div></div>`;
  const achar = () => {
    const n = $('#aj-nome').value.trim().toLowerCase();
    const m = estado.membros.find((x) => x.situacao === 'ativo' && x.nome.trim().toLowerCase() === n);
    $('#aj-achou').textContent = m ? `✓ Ligado ao cadastro${m.telefone ? ' · ' + m.telefone : ''}` : n ? 'Não está no cadastro: será registrado só com nome e WhatsApp.' : '';
    $('#aj-tel-bloco').classList.toggle('oculto', !!m);
    return m;
  };
  $('#aj-nome').oninput = achar;
  $('#aj-tipo').onchange = () => $('#aj-din').classList.toggle('oculto', $('#aj-tipo').value !== 'dinheiro');
  $('#aj-salvar').onclick = async () => {
    const m = achar(), nome = $('#aj-nome').value.trim(), tipo = $('#aj-tipo').value;
    if (nome.length < 2) return toast('Escreva para quem foi a ajuda.');
    const reg = { membro_id: m?.id || null, nome: m ? m.nome : nome, telefone: m ? (m.telefone || '') : $('#aj-tel').value.trim(), tipo,
      quantidade: Math.max(1, Math.min(100, +$('#aj-qtd').value || 1)), descricao: $('#aj-desc').value.trim(), entregue_em: $('#aj-data').value || ajHoje(), valor: null, forma_pagamento: null };
    if (tipo === 'dinheiro') {
      reg.valor = Number(String($('#aj-valor').value).replace(',', '.'));
      reg.forma_pagamento = $('#aj-forma').value || null;
      if (!(reg.valor > 0)) return toast('Informe o valor da ajuda.');
      if (!reg.forma_pagamento) return toast('Escolha a forma de pagamento (Pix, Dinheiro, Cartão).');
    }
    $('#aj-salvar').disabled = true;
    const { error } = await sb.from('ajudas').insert(reg);
    if (error) { $('#aj-salvar').disabled = false; return toast(/ajudas/.test(error.message) ? 'Falta rodar o SQL 2026-12-20-ajudas.sql no Supabase.' : 'Erro: ' + error.message); }
    toast('Ajuda registrada. Deus abençoe! 🤲');
    ajCarregar();
  };
  $('#aj-cancelar').onclick = () => { $('#aj-form').innerHTML = ''; };
  $('#aj-nome').focus();
}

document.addEventListener('click', async (e) => {
  if (e.target.closest('#aj-novo')) return ajForm();
  const ap = e.target.closest('[data-aj-apagar]');
  if (ap) {
    if (!confirm('Apagar este registro de ajuda?')) return;
    const { error } = await sb.from('ajudas').delete().eq('id', ap.dataset.ajApagar);
    if (error) return toast('Erro: ' + error.message);
    toast('Apagado.');
    ajCarregar();
  }
});
