// Aba Termos de doação (23/12/2026), aberta de dentro do Patrimônio: a equipe preenche, a pessoa assina pelo link (termo.html) e a igreja assina aqui.
// Banco: supabase/sql/2026-12-23-termos-doacao.sql. Textos, folha e campo de assinatura: termo-dados.js.
// Usa de patrimonio.js: pt, ptLocal, ptListaLocais, ptOpcoes, ptAtivo. Usa do index.html: estado, sb, $, esc, toast, telefoneWa, primeiroNome, mostrarAba, barraVoltar, vigiarAlteracoes.
const td = { lista: null, erro: null, carregando: false, filtro: 'abertos' };
const tdPronto = (t) => !!t.pessoa_assinou_em && !!t.igreja_assinou_em;
const TD_FILTROS = {
  abertos: ['Esperando assinatura', (t) => !t.cancelado_em && !tdPronto(t)], prontos: ['Assinados', (t) => !t.cancelado_em && tdPronto(t)],
  todos: ['Todos', (t) => !t.cancelado_em], cancelados: ['Cancelados', (t) => !!t.cancelado_em],
};
const tdLink = (t) => new URL('termo.html?t=' + t.token, location.href).href;
const tdAchar = (id) => td.lista.find((t) => t.id === id);
const tdBensDo = (t) => pt.lista.filter((b) => b.termo_id === t.id);

async function tdCarregar() {
  if (td.carregando) return;
  td.carregando = true;
  const [r, bens] = await Promise.all([sb.from('termos_doacao').select('*').order('numero', { ascending: false }), sb.from('patrimonio').select('*').order('numero')]);
  td.erro = r.error || bens.error; td.lista = r.data || [];
  if (!bens.error) { pt.erro = null; pt.lista = bens.data; await ptCarregarFotos(); }
  td.carregando = false;
  if (estado.aba === 'termos') renderTermos();
}
const tdRecarregar = () => { td.lista = null; return tdCarregar(); };

function tdWhats(t) {
  const m = estado.membros.find((x) => x.id === t.pessoa_id), tel = telefoneWa(t.pessoa_telefone || (m && m.telefone));
  const oi = `Paz do Senhor, ${primeiroNome(t.pessoa_nome)}! 🙌\n\n`, fim = '\n\nDeus abençoe! 🙏\nMinistério Cristão Somos Um – Resgatando Vidas';
  const txt = t.pessoa_assinou_em
    ? `${oi}Aqui está o termo de doação ${tdNumero(t.numero)}${tdPronto(t) ? ', assinado pelas duas partes' : ''}. Pelo link dá para ver e baixar o PDF:\n${tdLink(t)}${fim}`
    : `${oi}${t.tipo === 'recebida' ? 'Muito obrigado pela sua doação ao Ministério Cristão Somos Um! ❤️' : 'Preparamos o termo da doação que a igreja está fazendo para você. ❤️'}\n\nPara deixar tudo registrado, leia e assine pelo celular mesmo. Leva 1 minuto:\n${tdLink(t)}${fim}`;
  return `https://api.whatsapp.com/send?${tel ? `phone=${tel}&` : ''}text=${encodeURIComponent(txt)}`;
}

function tdCard(t) {
  const itens = t.itens.map((i) => `${i.quantidade} × ${esc(i.nome)}`).join(', '), bens = tdBensDo(t);
  const tag = (ok, sim, nao) => `<span class="tag"${ok ? ' style="background:var(--green-soft);color:var(--green)"' : ''}>${ok ? '✓ ' + sim : '⏳ ' + nao}</span>`;
  const b = (acao, texto, cls = 'btn-sec') => `<button class="btn ${cls}" data-td-${acao}="${t.id}">${texto}</button>`;
  const temBem = t.itens.some((i) => i.bem_id);
  return `<div class="card" data-td="${t.id}"><div class="nome">${tdNumero(t.numero)} · ${esc(t.pessoa_nome)}</div>
    <div class="sub">${TD_TIPOS[t.tipo]} · ${tdData(t.data_entrega)}</div><div class="sub">${itens}</div>
    <div style="margin-top:6px">${t.cancelado_em ? `<span class="tag">Cancelado em ${tdData(t.cancelado_em)}</span>`
      : tag(t.pessoa_assinou_em, `${esc(primeiroNome(t.pessoa_assinante))} assinou`, `Falta ${esc(primeiroNome(t.pessoa_nome))} assinar`) + tag(t.igreja_assinou_em, 'Igreja assinou', 'Falta a igreja assinar')}</div>
    ${bens.length ? `<div class="sub" style="margin-top:6px">📦 ${t.tipo === 'recebida' ? 'No patrimônio' : 'Baixado do patrimônio'}: ${bens.map((x) => ptNumero(x.numero)).join(', ')}</div>` : ''}
    ${t.cancelado_em ? '' : `<div class="acoes" style="margin-top:10px">
      <a class="btn btn-wa" target="_blank" rel="noopener" href="${tdWhats(t)}">💬 ${t.pessoa_assinou_em ? 'Mandar cópia' : 'Mandar para assinar'}</a>
      <a class="btn btn-sec" target="_blank" rel="noopener" href="${esc(tdLink(t))}">${t.pessoa_assinou_em ? '📄 Ver e baixar PDF' : '📱 Assinar neste aparelho'}</a>
      ${t.igreja_assinou_em ? '' : b('igreja', '✍️ Assinar pela igreja')}
      ${t.pessoa_assinou_em && !t.patrimonio_em && t.tipo === 'recebida' ? b('patrimonio', '📦 Colocar no patrimônio', 'btn-pri') : ''}
      ${t.pessoa_assinou_em && !t.patrimonio_em && t.tipo === 'entregue' && temBem ? b('baixa', '📦 Dar baixa no patrimônio', 'btn-pri') : ''}
      ${!t.pessoa_assinou_em && !t.igreja_assinou_em ? b('corrigir', '✏️ Corrigir') : ''}
      ${!t.patrimonio_em && (!t.pessoa_assinou_em || estado.souAdmin) ? b('cancelar', 'Cancelar', 'btn-perigo') : ''}</div>`}
  </div>`;
}

function renderTermos() {
  const el = $('#aba-termos'), topo = barraVoltar('Termos de doação', 'patrimonio');
  if (!td.lista) { el.innerHTML = topo + '<div class="card vazio">Carregando…</div>'; tdCarregar(); return; }
  if (td.erro) {
    el.innerHTML = `${topo}<div class="aviso">${/does not exist|schema cache|relation/i.test(td.erro.message) ? 'Falta rodar uma vez o arquivo 2026-12-23-termos-doacao.sql no Supabase (SQL Editor).' : 'Não consegui carregar os termos: ' + esc(td.erro.message)}</div>
      <div class="acoes"><button class="btn btn-sec" id="td-tentar">Tentar de novo</button></div>`;
    $('#td-tentar').onclick = () => { td.lista = null; renderTermos(); };
    return;
  }
  const l = td.lista.filter(TD_FILTROS[td.filtro][1]);
  el.innerHTML = `${topo}<p class="dica">Documento pronto para doações de equipamentos, utensílios, acessórios e materiais. A pessoa assina pelo celular.</p>
    <div class="acoes" style="margin:12px 0"><button class="btn btn-pri" id="td-recebida">📥 A igreja vai receber</button><button class="btn btn-sec" id="td-entregue">📤 A igreja vai doar</button></div>
    <label for="td-filtro">Mostrar</label><select id="td-filtro">${Object.entries(TD_FILTROS).map(([k, [n, f]]) => `<option value="${k}" ${k === td.filtro ? 'selected' : ''}>${n} (${td.lista.filter(f).length})</option>`).join('')}</select>
    <div style="margin-top:12px">${l.length ? l.map(tdCard).join('') : `<div class="card vazio">${td.lista.length ? 'Nenhum termo aqui.' : 'Nenhum termo feito ainda.'}</div>`}</div>
    <div class="acoes"><button class="btn btn-sec" id="td-atualizar">🔄 Ver se alguém assinou</button></div>`;
  $('#td-recebida').onclick = () => abrirTermo({ tipo: 'recebida' });
  $('#td-entregue').onclick = () => abrirTermo({ tipo: 'entregue' });
  $('#td-filtro').onchange = (e) => { td.filtro = e.target.value; renderTermos(); };
  $('#td-atualizar').onclick = tdRecarregar;
}

// ---------- Preencher o termo ----------
function abrirTermo(t) {
  const recebe = t.tipo === 'recebida', bens = pt.lista.filter(ptAtivo);
  mostrarAba('termo');
  const el = $('#aba-termo'), tel = t.pessoa_telefone || '';
  el.innerHTML = `${barraVoltar(t.id ? `Corrigir termo ${tdNumero(t.numero)}` : recebe ? 'Doação para a igreja' : 'Doação da igreja', 'termos')}
    <div class="card"><div class="nome">${recebe ? 'Quem está doando?' : 'Quem vai receber?'}</div>
      <label for="tm-pessoa">Nome completo (ou empresa) *</label><input id="tm-pessoa" list="tm-membros" maxlength="120" autocomplete="off" value="${esc(t.pessoa_nome || '')}"><div class="sub" id="tm-pessoa-ok"></div>
      <datalist id="tm-membros">${estado.membros.filter((m) => m.situacao === 'ativo').map((m) => `<option value="${esc(m.nome)}">`).join('')}</datalist>
      <label for="tm-telefone">WhatsApp</label><input id="tm-telefone" type="tel" inputmode="tel" maxlength="20" value="${esc(tel)}" placeholder="41 99999-9999">
      <p class="dica">O CPF a própria pessoa preenche na hora de assinar.</p></div>
    <div class="card"><div class="nome">O que está sendo doado?</div>
      ${recebe ? '' : '<p class="dica">Se o item está no patrimônio, escolha na lista: depois da assinatura o app dá baixa nele.</p>'}
      <datalist id="tm-bens">${recebe ? '' : bens.map((b) => `<option value="${ptNumero(b.numero)} ${esc(b.nome)}">`).join('')}</datalist>
      <div id="tm-itens"></div><div class="acoes" style="margin-top:12px"><button type="button" class="btn btn-sec" id="tm-mais">+ Outro item</button></div>
      <p class="dica">Não use para imóvel nem para passar veículo de nome: esses precisam de cartório ou Detran.</p></div>
    <div class="card"><label for="tm-data" style="margin-top:0">Data da entrega *</label><input id="tm-data" type="date" value="${esc(t.data_entrega || ptHoje())}">
      <label for="tm-obs">Observações (saem no documento)</label><textarea id="tm-obs" maxlength="1000">${esc(t.observacoes || '')}</textarea></div>
    <details class="card"><summary>Ler o texto do termo</summary>${tdTexto(t.tipo).split('\n').map((c) => `<p class="dica">${esc(c)}</p>`).join('')}</details>
    <div id="tm-erro" class="aviso oculto"></div>
    <div class="acoes"><button class="btn btn-pri" id="tm-salvar">Salvar e ir para as assinaturas</button></div>`;

  const linha = (i = { nome: '', quantidade: 1, estado: 'bom', valor: null }) => {
    const d = document.createElement('div');
    d.className = 'tm-item'; d.style.cssText = 'border-top:1px solid var(--line);margin-top:12px;padding-top:2px';
    if (i.bem_id) d.dataset.bem = i.bem_id;
    d.innerHTML = `<label>Item *<input class="i-nome" maxlength="120" ${recebe ? '' : 'list="tm-bens"'} value="${esc(i.nome)}" placeholder="Ex.: Micro-ondas"></label><div class="sub i-ok"></div>
      <div class="grade"><label>Quantidade<input class="i-qtd" type="number" inputmode="numeric" min="1" max="10000" value="${i.quantidade}"></label>
      <label>Estado<select class="i-estado">${ptOpcoes(PT_ESTADOS, i.estado)}</select></label>
      <label class="inteiro">Valor aproximado de cada um (R$, se souber)<input class="i-valor" inputmode="decimal" value="${i.valor != null ? Number(i.valor).toFixed(2).replace('.', ',') : ''}"></label></div>
      <button type="button" class="btn btn-sec i-tirar" style="margin-top:8px">Tirar este item</button>`;
    const nome = d.querySelector('.i-nome');
    const bemDe = () => pt.lista.find((b) => b.id === d.dataset.bem);
    const mostra = () => { d.querySelector('.i-ok').textContent = bemDe() ? `✓ ${ptNumero(bemDe().numero)} do patrimônio` : ''; };
    nome.oninput = () => {
      const n = !recebe && nome.value.match(/^SU-(\d+)\s/), b = n && bens.find((x) => x.numero === Number(n[1]));
      if (b) {
        d.dataset.bem = b.id; nome.value = b.nome; d.querySelector('.i-estado').value = b.estado; d.querySelector('.i-qtd').value = b.quantidade;
        d.querySelector('.i-valor').value = b.valor != null ? Number(b.valor).toFixed(2).replace('.', ',') : '';
      } else if (bemDe() && ptNorm(nome.value) !== ptNorm(bemDe().nome)) delete d.dataset.bem;
      mostra();
    };
    d.querySelector('.i-tirar').onclick = () => { d.remove(); telaSuja = true; if (!$('#tm-itens').children.length) linha(); };
    $('#tm-itens').appendChild(d); mostra();
  };
  (t.itens || [undefined]).forEach((i) => linha(i));
  $('#tm-mais').onclick = () => { linha(); $('#tm-itens').lastElementChild.querySelector('.i-nome').focus(); };
  const pessoa = () => {
    const nome = $('#tm-pessoa').value.trim().replace(/\s+/g, ' '), m = nome && estado.membros.find((x) => ptNorm(x.nome) === ptNorm(nome));
    $('#tm-pessoa-ok').textContent = m ? '✓ Ligado ao cadastro' : nome ? 'Não está no cadastro: fica só o nome.' : '';
    return { m, nome: m ? m.nome.trim().slice(0, 120) : nome };
  };
  $('#tm-pessoa').addEventListener('input', () => { const { m } = pessoa(); if (m && m.telefone) $('#tm-telefone').value = m.telefone.slice(0, 20); });
  pessoa(); vigiarAlteracoes(el); window.scrollTo(0, 0);

  $('#tm-salvar').onclick = async () => {
    const { m, nome } = pessoa(), fone = $('#tm-telefone').value.trim(), erros = [], itens = [];
    if (nome.length < 3) erros.push(recebe ? 'Escreva quem está doando.' : 'Escreva quem vai receber.');
    if (fone && !telefoneWa(fone)) erros.push('Confira o WhatsApp: DDD + número.');
    el.querySelectorAll('.tm-item').forEach((d) => {
      const v = (c) => d.querySelector('.i-' + c).value.trim(), i = { nome: v('nome').replace(/\s+/g, ' '), quantidade: Number(v('qtd')), estado: v('estado'), valor: ptValor(v('valor')) };
      if (i.nome.length < 2) return erros.push('Escreva o nome de cada item (ou tire a linha vazia).');
      if (!Number.isInteger(i.quantidade) || i.quantidade < 1 || i.quantidade > 10000) erros.push(`${i.nome}: a quantidade precisa ser um número a partir de 1.`);
      if (Number.isNaN(i.valor)) erros.push(`${i.nome}: valor inválido (ex.: 350 ou 1.200,00).`);
      if (d.dataset.bem) {
        const b = pt.lista.find((x) => x.id === d.dataset.bem);
        if (!recebe && b && i.quantidade > b.quantidade) erros.push(`${i.nome}: o patrimônio só tem ${b.quantidade}.`);
        if (itens.some((x) => x.bem_id === d.dataset.bem)) erros.push(`${i.nome} está repetido na lista.`);
        i.bem_id = d.dataset.bem;
      }
      itens.push(i);
    });
    if (itens.length > 40) erros.push('No máximo 40 itens em cada termo.');
    if (!$('#tm-data').value) erros.push('Escolha a data da entrega.');
    const cx = $('#tm-erro');
    cx.classList.toggle('oculto', !erros.length);
    if (erros.length) { cx.innerHTML = [...new Set(erros)].map(esc).join('<br>'); return cx.scrollIntoView({ block: 'center' }); }
    const dados = { tipo: t.tipo, pessoa_id: m ? m.id : null, pessoa_nome: nome, pessoa_telefone: fone, itens, data_entrega: $('#tm-data').value, observacoes: $('#tm-obs').value.trim(), texto: tdTexto(t.tipo) };
    const bt = $('#tm-salvar'); bt.disabled = true;
    const { data, error } = t.id ? await sb.from('termos_doacao').update(dados).eq('id', t.id).select() : await sb.from('termos_doacao').insert(dados).select();
    if (error || !data.length) { bt.disabled = false; return toast(error ? 'Não consegui salvar: ' + error.message : 'Este termo já foi assinado e não pode mais mudar.'); }
    td.filtro = 'abertos'; td.lista = null;
    mostrarAba('termos'); window.scrollTo(0, 0);
    toast(`✅ Termo ${tdNumero(data[0].numero)} pronto. Agora mande para assinar.`);
  };
}

// ---------- Assinatura de quem representa a igreja ----------
function tdAssinarIgreja(t) {
  mostrarAba('termo');
  const guardado = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  $('#aba-termo').innerHTML = `${barraVoltar('Assinar pela igreja', 'termos')}${tdFolhaHtml(t)}
    <div class="card" style="margin-top:12px"><label for="ti-nome" style="margin-top:0">Quem assina pela igreja? *</label><input id="ti-nome" maxlength="120" autocomplete="name" value="${esc(guardado('termo_igreja_nome'))}" placeholder="Nome completo">
      <label for="ti-cargo">Função na igreja *</label><input id="ti-cargo" maxlength="60" value="${esc(guardado('termo_igreja_cargo'))}" placeholder="Ex.: Pastor, presidente, tesoureiro">
      <label>Assinatura *</label><div id="ti-pad"></div><button type="button" class="btn btn-sec" id="ti-limpar" style="margin-top:8px">↺ Apagar e assinar de novo</button>
      <div id="ti-erro" class="aviso oculto"></div><div class="acoes"><button class="btn btn-pri" id="ti-salvar">Assinar pela igreja</button></div></div>`;
  const pad = tdCampoAssinatura($('#ti-pad'));
  $('#ti-limpar').onclick = pad.limpar; window.scrollTo(0, 0);
  $('#ti-salvar').onclick = async () => {
    const nome = $('#ti-nome').value.trim().replace(/\s+/g, ' '), cargo = $('#ti-cargo').value.trim(), traco = pad.valor();
    const e = [nome.length < 5 && 'Escreva o nome completo.', cargo.length < 2 && 'Escreva a função na igreja.', !traco && 'Faça a assinatura no quadro.'].filter(Boolean);
    $('#ti-erro').classList.toggle('oculto', !e.length); $('#ti-erro').innerHTML = e.join('<br>');
    if (e.length) return;
    $('#ti-salvar').disabled = true;
    const { data, error } = await sb.rpc('termo_assinar_igreja', { p_id: t.id, p_nome: nome, p_cargo: cargo, p_assinatura: traco });
    if (error || (!data.ok && data.motivo === 'assinatura')) { $('#ti-salvar').disabled = false; return toast('Não consegui registrar. Tente de novo.'); }
    try { localStorage.setItem('termo_igreja_nome', nome); localStorage.setItem('termo_igreja_cargo', cargo); } catch (x) { /* sem espaço */ }
    td.lista = null; mostrarAba('termos'); toast(data.ok ? '✅ Assinado pela igreja.' : 'Este termo já estava assinado ou foi cancelado.');
  };
}

// ---------- Levar para o inventário ----------
function tdLevarPatrimonio(t) {
  mostrarAba('termo');
  $('#aba-termo').innerHTML = `${barraVoltar('Colocar no patrimônio', 'termos')}
    <div class="card"><div class="nome">O que entra no patrimônio?</div><p class="dica">Deixe marcado o que dura (equipamento, móvel, utensílio). Desmarque o que será gasto, como material de limpeza ou alimento.</p>
      ${t.itens.map((i, n) => `<label class="check"><input type="checkbox" data-n="${n}" checked> <span>${i.quantidade} × ${esc(i.nome)}</span></label>${i.bem_id ? '<div class="sub">Já está no patrimônio: só liga ao termo.</div>' : `<select data-cat="${n}" aria-label="Categoria de ${esc(i.nome)}" style="margin-top:6px">${ptOpcoes(PT_CATEGORIAS, ptAdivinhar(i.nome))}</select>`}`).join('')}
      <label for="tp-local">Onde vão ficar? *</label><input id="tp-local" list="pt-locais" maxlength="80" placeholder="Ex.: Cozinha">${ptListaLocais()}
      <div class="acoes"><button class="btn btn-pri" id="tp-salvar">Colocar no patrimônio</button></div></div>`;
  window.scrollTo(0, 0);
  $('#tp-salvar').onclick = async () => {
    const itens = [...document.querySelectorAll('#aba-termo [data-n]:checked')].map((c) => ({ i: Number(c.dataset.n), categoria: document.querySelector(`#aba-termo [data-cat="${c.dataset.n}"]`)?.value })), local = ptLocal($('#tp-local').value);
    if (!itens.length) return toast('Marque pelo menos um item.');
    if (!local && itens.some(({ i }) => !t.itens[i].bem_id)) return toast('Escreva onde os itens vão ficar.');
    $('#tp-salvar').disabled = true;
    if (!await tdPatrimonio(t, local, itens)) $('#tp-salvar').disabled = false;
  };
}
async function tdPatrimonio(t, local, itens) {
  const { data, error } = await sb.rpc('termo_patrimonio', { p_id: t.id, p_local: local, p_itens: itens });
  if (error) { toast('Não consegui salvar: ' + error.message); return false; }
  td.lista = null; mostrarAba('termos');
  toast(!data.ok ? 'Este termo já tinha ido para o patrimônio.' : t.tipo === 'recebida' ? '✅ Itens no patrimônio, com o nome de quem doou.' : '✅ Baixa feita no patrimônio.');
  return true;
}

document.addEventListener('click', async (e) => {
  const alvo = (k) => { const x = e.target.closest(`[data-td-${k}]`); return x && tdAchar(x.getAttribute('data-td-' + k)); };
  let t;
  if ((t = alvo('igreja'))) return tdAssinarIgreja(t);
  if ((t = alvo('corrigir'))) return abrirTermo(t);
  if ((t = alvo('patrimonio'))) return tdLevarPatrimonio(t);
  if ((t = alvo('baixa'))) { if (confirm(`Tirar do patrimônio o que foi doado para ${t.pessoa_nome}?`)) await tdPatrimonio(t, '', []); return; }
  if ((t = alvo('cancelar'))) {
    if (!confirm(`Cancelar o termo ${tdNumero(t.numero)} de ${t.pessoa_nome}?\n\nO link para de funcionar. O registro continua guardado em "Cancelados".`)) return;
    const { data, error } = await sb.rpc('termo_cancelar', { p_id: t.id });
    toast(error || !data.ok ? 'Não consegui cancelar. Atualize a lista e tente de novo.' : 'Termo cancelado.');
    return tdRecarregar();
  }
  const bem = e.target.closest('[data-td-bem]');
  if (bem && podeSair()) {
    const b = pt.lista.find((x) => x.id === bem.dataset.tdBem), tipo = bem.dataset.tipo, doador = tipo === 'recebida' && b.origem === 'doacao' ? b.origem_nome : '';
    const m = doador && estado.membros.find((x) => ptNorm(x.nome) === ptNorm(doador));
    abrirTermo({ tipo, pessoa_nome: doador, pessoa_telefone: (m && m.telefone) || '', data_entrega: (tipo === 'recebida' && b.adquirido_em) || ptHoje(), itens: [{ nome: b.nome, quantidade: b.quantidade, estado: b.estado, valor: b.valor, bem_id: b.id }] });
  }
});
