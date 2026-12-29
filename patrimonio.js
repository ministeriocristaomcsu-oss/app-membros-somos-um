// Aba Patrimônio (23/12/2026): inventário de tudo o que é da igreja, com foto, local, estado, valor e responsável.
// Tabela patrimonio (supabase/sql/2026-12-23-patrimonio.sql). Fotos em fotos-membros/patrimonio/ (bucket privado).
// Responsável e empréstimo ligam ao cadastro de membros. Relatório e etiquetas: patrimonio.html.
// Usa do index.html: estado, sb, $, esc, toast, fotoUrls, fmtIso, telefoneWa, primeiroNome, mostrarAba, barraVoltar, sairPara, vigiarAlteracoes.
// Usa também: patrimonio-dados.js, foto.js (montarBotoesFoto) e eventos-valores.js (selectFormaHtml).
const pt = { lista: null, erro: null, carregando: false, busca: '', categoria: '', local: '', filtro: 'ativos', colar: false, abrirNumero: null };
const PT_LOCAIS = ['Templo', 'Palco / altar', 'Secretaria', 'Sala Kids', 'Cozinha', 'Cantina', 'Depósito', 'Área externa'];

const ptAno = () => ptHoje().slice(0, 4);
const ptAtivo = (b) => b.situacao !== 'baixado';
const ptFaltaConferir = (b) => ptAtivo(b) && String(b.conferido_em || '').slice(0, 4) !== ptAno();
const ptAtrasado = (b) => b.situacao === 'emprestado' && !!b.devolver_em && b.devolver_em < ptHoje();
const ptConserto = (b) => ptAtivo(b) && (b.estado === 'ruim' || b.situacao === 'manutencao');
const PT_FILTROS = {
  ativos: ['Todos os itens', ptAtivo], conferir: ['Falta conferir este ano', ptFaltaConferir], conserto: ['Precisa de conserto', ptConserto],
  emprestados: ['Emprestados', (b) => b.situacao === 'emprestado'], semvalor: ['Sem valor anotado', (b) => ptAtivo(b) && b.valor == null],
  semfoto: ['Sem foto', (b) => ptAtivo(b) && !b.foto], baixados: ['Baixados (não temos mais)', (b) => !ptAtivo(b)],
};

async function ptCarregar() {
  if (pt.carregando) return;
  pt.carregando = true;
  const { data, error } = await sb.from('patrimonio').select('*').order('numero');
  pt.erro = error; pt.lista = data || [];
  await ptCarregarFotos();
  pt.carregando = false;
  if (pt.abrirNumero != null && !error) {
    const b = pt.lista.find((x) => x.numero === pt.abrirNumero);
    const n = pt.abrirNumero; pt.abrirNumero = null;
    if (b) return abrirBem(b.id);
    toast(`Não achei o item ${ptNumero(n)}.`);
  }
  if (estado.aba === 'patrimonio') renderPatrimonio();
}
async function ptCarregarFotos() {
  const caminhos = pt.lista.map((b) => b.foto).filter((f) => f && !fotoUrls[f]);
  if (!caminhos.length) return;
  const { data } = await sb.storage.from('fotos-membros').createSignedUrls(caminhos, 86400);
  (data || []).forEach((x) => { if (x.signedUrl) fotoUrls[x.path] = x.signedUrl; });
}
// Etiqueta com QR code: o endereço /?bem=12 abre direto o item (depois do login)
function ptPeloLink() {
  const n = Number(new URLSearchParams(location.search).get('bem'));
  if (!Number.isInteger(n) || n < 1) return;
  history.replaceState(null, '', location.pathname);
  pt.abrirNumero = n; pt.lista = null;
  mostrarAba('patrimonio');
}

const ptLocais = () => [...new Set(pt.lista.filter(ptAtivo).map((b) => b.local).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
// Aproveita o nome de local que já existe ("templo" vira "Templo"), para não separar o mesmo lugar em dois
const ptLocal = (t) => { const s = t.trim().replace(/\s+/g, ' ').slice(0, 80); return [...ptLocais(), ...PT_LOCAIS].find((l) => ptNorm(l) === ptNorm(s)) || s; };
const ptListaLocais = () => `<datalist id="pt-locais">${[...new Set([...ptLocais(), ...PT_LOCAIS])].map((l) => `<option value="${esc(l)}">`).join('')}</datalist>`;
const ptOpcoes = (obj, atual) => Object.entries(obj).map(([k, t]) => `<option value="${k}" ${k === atual ? 'selected' : ''}>${esc(t)}</option>`).join('');
const ptFoto = (b, tam = 56) => (fotoUrls[b.foto]
  ? `<img src="${esc(fotoUrls[b.foto])}" alt="" loading="lazy" style="width:${tam}px;height:${tam}px;object-fit:cover;border-radius:10px;flex:none">`
  : `<div aria-hidden="true" style="width:${tam}px;height:${tam}px;border-radius:10px;background:var(--chip);display:flex;align-items:center;justify-content:center;font-size:${tam / 2.2}px;flex:none">${(PT_CATEGORIAS[b.categoria] || '📦').split(' ')[0]}</div>`);

function ptFiltrados() {
  const q = ptNorm(pt.busca);
  return pt.lista.filter(PT_FILTROS[pt.filtro][1]).filter((b) => (!pt.categoria || b.categoria === pt.categoria) && (!pt.local || b.local === pt.local)
    && (!q || ptNorm([ptNumero(b.numero), b.nome, b.marca, b.serie, b.local, ptPessoa(b.responsavel_id, b.responsavel_nome, estado.membros), ptPessoa(b.emprestado_id, b.emprestado_nome, estado.membros)].join(' ')).includes(q)));
}

function ptCard(b) {
  const resp = ptPessoa(b.responsavel_id, b.responsavel_nome, estado.membros);
  const tags = [
    b.situacao === 'emprestado' && `📤 Com ${esc(ptPessoa(b.emprestado_id, b.emprestado_nome, estado.membros))}${b.devolver_em ? ` até ${fmtIso(b.devolver_em)}` : ''}${ptAtrasado(b) ? ' (atrasado)' : ''}`,
    b.situacao === 'manutencao' && '🔧 No conserto', b.situacao === 'guardado' && 'Guardado',
    ptAtivo(b) && b.estado === 'ruim' && b.situacao !== 'manutencao' && '⚠️ Precisa de conserto',
    !ptAtivo(b) && `Baixado em ${fmtIso(b.baixa_em)}`,
  ].filter(Boolean);
  return `<div class="card" data-pt="${b.id}"><div class="linha clicavel" data-pt-abrir="${b.id}">${ptFoto(b)}<div class="info">
      <div class="nome">${esc(b.nome)}${b.quantidade > 1 ? ` <span class="sub">· ${b.quantidade} un.</span>` : ''}</div>
      <div class="sub">${ptNumero(b.numero)} · ${esc(b.local || 'sem local')} · ${esc(PT_ESTADOS[b.estado].split(' ')[0])}</div>
      <div class="sub">${b.valor != null ? ptReais(b.valor * b.quantidade) : 'sem valor'}${resp ? ` · 👤 ${esc(resp)}` : ''}</div>
      ${tags.length ? `<div style="margin-top:4px">${tags.map((t) => `<span class="tag">${t}</span>`).join('')}</div>` : ''}
    </div></div>
    ${pt.filtro === 'conferir' ? `<div class="acoes" style="margin-top:10px"><button class="btn btn-pri" data-pt-conferi="${b.id}">✓ Está aqui, conferido</button></div>` : ''}
    ${b.situacao === 'emprestado' ? `<div class="acoes" style="margin-top:10px"><button class="btn btn-sec" data-pt-devolveu="${b.id}">↩️ Devolveu</button>${ptLinkCobrar(b)}</div>` : ''}
  </div>`;
}
function ptLinkCobrar(b) {
  const m = estado.membros.find((x) => x.id === b.emprestado_id), tel = m && telefoneWa(m.telefone);
  if (!tel) return '';
  const txt = `Paz do Senhor, ${primeiroNome(m.nome)}! 🙌\n\nTudo bem? Passando para lembrar do item da igreja que está com você: *${b.nome}*${b.quantidade > 1 ? ` (${b.quantidade} un.)` : ''}${b.devolver_em ? `, com devolução combinada para ${fmtIso(b.devolver_em)}` : ''}.\n\nQuando puder, nos avise sobre a devolução. Deus abençoe! 🙏\nMinistério Cristão Somos Um – Resgatando Vidas`;
  return `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(txt)}">💬 Lembrar</a>`;
}

function ptListaHtml() {
  const l = ptFiltrados();
  if (!pt.lista.length) return '<div class="card vazio">Nenhum item cadastrado ainda.<br>Toque em "+ Novo item" ou em "Colar lista" para começar.</div>';
  if (!l.length) return '<div class="card vazio">Nenhum item com esse filtro.</div>';
  const grupos = {};
  l.forEach((b) => (grupos[b.local || ''] = grupos[b.local || ''] || []).push(b));
  return `<p class="dica">${l.length} ${l.length === 1 ? 'item' : 'itens'} · ${ptReais(ptTotal(l))}</p>` + Object.keys(grupos).sort((a, b) => (!a) - (!b) || a.localeCompare(b, 'pt-BR'))
    .map((g) => `<h2>📍 ${esc(g || 'Sem local')} (${grupos[g].length})</h2>${grupos[g].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(ptCard).join('')}`).join('');
}

function renderPatrimonio() {
  const el = $('#aba-patrimonio');
  if (!pt.lista) { el.innerHTML = '<h2>Patrimônio</h2><div class="card vazio">Carregando…</div>'; ptCarregar(); return; }
  if (pt.erro) {
    el.innerHTML = `<h2>Patrimônio</h2><div class="aviso">${/does not exist|schema cache|relation/i.test(pt.erro.message)
      ? 'Falta rodar uma vez o arquivo 2026-12-23-patrimonio.sql no Supabase (SQL Editor).' : 'Não consegui carregar o inventário: ' + esc(pt.erro.message)}</div>
      <div class="acoes"><button class="btn btn-sec" id="pt-tentar">Tentar de novo</button></div>`;
    $('#pt-tentar').onclick = () => { pt.lista = null; renderPatrimonio(); };
    return;
  }
  const ativos = pt.lista.filter(ptAtivo), conta = (k) => pt.lista.filter(PT_FILTROS[k][1]).length;
  if (pt.local && !ptLocais().includes(pt.local)) pt.local = '';
  const kpi = (k, n, rot) => `<button type="button" class="card kpi" data-pt-kpi="${k}" style="text-align:left;font:inherit;color:inherit;cursor:pointer"><div class="num">${n}</div><div class="rot">${rot}</div></button>`;
  const semValor = conta('semvalor');
  el.innerHTML = `<h2>Patrimônio</h2>
    <p class="dica">Tudo o que é da igreja: onde está, em que estado, quanto vale e quem cuida.</p>
    <div class="card" style="text-align:center"><div class="nome" style="font-size:26px">${ptReais(ptTotal(ativos))}</div><div class="sub">valor total do patrimônio${semValor ? ` · ${semValor} ${semValor === 1 ? 'item ainda sem valor' : 'itens ainda sem valor'}` : ''}</div></div>
    <div class="kpis">${kpi('ativos', ativos.length, 'itens cadastrados')}${kpi('conferir', conta('conferir'), `falta conferir em ${ptAno()}`)}${kpi('conserto', conta('conserto'), 'precisam de conserto')}${kpi('emprestados', conta('emprestados'), 'emprestados')}</div>
    <div class="acoes" style="margin:12px 0"><button class="btn btn-pri" id="pt-novo">+ Novo item</button><button class="btn btn-sec" id="pt-colar">${pt.colar ? 'Fechar lista' : '📋 Colar lista'}</button><a class="btn btn-sec" id="pt-relatorio" href="patrimonio.html" target="_blank" style="text-align:center;text-decoration:none">🖨️ Relatório e etiquetas</a><button class="btn btn-sec" id="pt-termos">📝 Termos de doação</button></div>
    ${pt.colar ? ptColarHtml() : ''}
    <div class="barra"><input id="pt-busca" type="search" placeholder="Buscar por nome, número, marca ou pessoa" aria-label="Buscar item" value="${esc(pt.busca)}"></div>
    <div class="grade"><div class="inteiro"><label for="pt-filtro">Mostrar</label><select id="pt-filtro">${Object.entries(PT_FILTROS).map(([k, [t]]) => `<option value="${k}" ${k === pt.filtro ? 'selected' : ''}>${t} (${conta(k)})</option>`).join('')}</select></div>
      <div><label for="pt-categoria">Categoria</label><select id="pt-categoria"><option value="">Todas</option>${ptOpcoes(PT_CATEGORIAS, pt.categoria)}</select></div>
      <div><label for="pt-local">Local</label><select id="pt-local"><option value="">Todos</option>${ptLocais().map((l) => `<option ${l === pt.local ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>
    <div id="pt-lista" style="margin-top:12px">${ptListaHtml()}</div>`;
  $('#pt-novo').onclick = () => abrirBem();
  $('#pt-termos').onclick = () => { td.lista = null; mostrarAba('termos'); window.scrollTo(0, 0); };
  $('#pt-colar').onclick = () => { pt.colar = !pt.colar; renderPatrimonio(); if (pt.colar) $('#pt-texto').focus(); };
  $('#pt-busca').oninput = (e) => { pt.busca = e.target.value; $('#pt-lista').innerHTML = ptListaHtml(); };
  for (const k of ['filtro', 'categoria', 'local']) $('#pt-' + k).onchange = (e) => { pt[k] = e.target.value; $('#pt-lista').innerHTML = ptListaHtml(); };
  el.querySelectorAll('[data-pt-kpi]').forEach((b) => (b.onclick = () => { pt.filtro = b.dataset.ptKpi; renderPatrimonio(); $('#pt-filtro').scrollIntoView({ block: 'center' }); }));
  if (pt.colar) ptColarLigar();
}

// ---------- Colar lista: para cadastrar uma sala inteira de uma vez ----------
function ptColarHtml() {
  return `<div class="card"><div class="nome">Colar uma lista</div>
    <p class="dica">Ande pela igreja e anote um item por linha, com a quantidade na frente. Se souber o valor de cada unidade, coloque R$ no fim. Ex.:<br>50 cadeiras plásticas R$ 45<br>2 caixas de som<br>Mesa de som</p>
    <label for="pt-c-local">Onde estão estes itens?</label><input id="pt-c-local" list="pt-locais" maxlength="80" placeholder="Ex.: Templo">${ptListaLocais()}
    <label for="pt-texto">Itens</label><textarea id="pt-texto" style="min-height:150px"></textarea>
    <div class="dica" id="pt-previa"></div>
    <div class="acoes"><button class="btn btn-pri" id="pt-importar">Incluir estes itens</button></div></div>`;
}
function ptColarLigar() {
  $('#pt-texto').oninput = () => {
    const { itens, ignoradas } = ptLerLista($('#pt-texto').value);
    $('#pt-previa').innerHTML = itens.map((i) => `✅ ${i.quantidade} × ${esc(i.nome)} <span class="sub">(${esc(ptSemEmoji(PT_CATEGORIAS[i.categoria]))}${i.valor != null ? `, ${ptReais(i.valor)} cada` : ''})</span>`).join('<br>')
      + (ignoradas.length ? `<br>⚠️ Não entendi: ${ignoradas.map(esc).join(' · ')}` : '');
  };
  $('#pt-importar').onclick = async () => {
    const { itens, ignoradas } = ptLerLista($('#pt-texto').value), local = ptLocal($('#pt-c-local').value);
    if (!itens.length) return toast('Escreva um item em cada linha.');
    if (!local) return toast('Escreva onde estão estes itens.');
    const repetidos = itens.filter((i) => pt.lista.some((b) => ptAtivo(b) && b.local === local && ptNorm(b.nome) === ptNorm(i.nome)));
    if (repetidos.length && !confirm(`Já existe em ${local}: ${repetidos.map((i) => i.nome).join(', ')}.\n\nIncluir assim mesmo?`)) return;
    if (ignoradas.length && !confirm(`Estas linhas vão ficar de fora:\n${ignoradas.join('\n')}\n\nContinuar?`)) return;
    $('#pt-importar').disabled = true;
    // Quem anotou andando pela igreja acabou de ver o item: já conta como conferido
    const { data, error } = await sb.from('patrimonio').insert(itens.map((i) => ({ ...i, local, conferido_em: ptHoje(), conferido_por: estado.email }))).select();
    if (error) { $('#pt-importar').disabled = false; return toast('Não consegui salvar: ' + error.message); }
    pt.lista.push(...data); pt.colar = false; renderPatrimonio();
    toast(`✅ ${data.length} ${data.length === 1 ? 'item incluído' : 'itens incluídos'} em ${local}.`);
  };
}

// ---------- Ficha do item ----------
function abrirBem(id) {
  const b = pt.lista.find((x) => x.id === id) || { nome: '', categoria: 'som', quantidade: 1, local: pt.local, estado: 'bom', situacao: 'em_uso', marca: '', serie: '', valor: null, origem: '', origem_nome: '', foto: '', observacoes: '', baixa_motivo: '' };
  let fotoNova = null, previa = '';
  mostrarAba('bem');
  const el = $('#aba-bem');
  el.innerHTML = `${barraVoltar(id ? `${ptNumero(b.numero)} · ${b.nome}` : 'Novo item', 'patrimonio')}
    <div class="card foto-bloco"><div id="bm-foto" style="display:flex;justify-content:center;margin-bottom:10px">${ptFoto(b, 140)}</div><div id="bm-foto-botoes"></div></div>
    <div class="card"><div class="grade">
      <div class="inteiro"><label for="bm-nome">O que é? *</label><input id="bm-nome" maxlength="120" value="${esc(b.nome)}" placeholder="Ex.: Caixa de som ativa"></div>
      <div><label for="bm-categoria">Categoria</label><select id="bm-categoria">${ptOpcoes(PT_CATEGORIAS, b.categoria)}</select></div>
      <div><label for="bm-quantidade">Quantidade</label><input id="bm-quantidade" type="number" inputmode="numeric" min="1" max="10000" value="${b.quantidade}"></div>
      <div class="inteiro"><label for="bm-local">Onde fica? *</label><input id="bm-local" list="pt-locais" maxlength="80" value="${esc(b.local)}" placeholder="Ex.: Templo">${ptListaLocais()}</div>
      <div><label for="bm-estado">Estado</label><select id="bm-estado">${ptOpcoes(PT_ESTADOS, b.estado)}</select></div>
      <div><label for="bm-situacao">Situação</label><select id="bm-situacao">${ptOpcoes(PT_SITUACOES, b.situacao)}</select></div>
      <div class="bm-emp inteiro"><label for="bm-emprestado">Emprestado para quem? *</label><input id="bm-emprestado" list="bm-membros" maxlength="120" autocomplete="off" value="${esc(ptPessoa(b.emprestado_id, b.emprestado_nome, estado.membros))}"><div class="sub" id="bm-emprestado-ok"></div></div>
      <div class="bm-emp inteiro"><label for="bm-devolver">Devolver até</label><input id="bm-devolver" type="date" value="${esc(b.devolver_em || '')}"></div>
      <div class="bm-bai inteiro"><label for="bm-baixa_em">Saiu da igreja em *</label><input id="bm-baixa_em" type="date" max="${ptHoje()}" value="${esc(b.baixa_em || ptHoje())}"></div>
      <div class="bm-bai inteiro"><label for="bm-baixa_motivo">Por quê? *</label><input id="bm-baixa_motivo" maxlength="300" value="${esc(b.baixa_motivo)}" placeholder="Ex.: vendido, doado, quebrou, foi furtado"></div>
      <div class="inteiro"><label for="bm-responsavel">Quem cuida? (procure no cadastro)</label><input id="bm-responsavel" list="bm-membros" maxlength="120" autocomplete="off" value="${esc(ptPessoa(b.responsavel_id, b.responsavel_nome, estado.membros))}"><div class="sub" id="bm-responsavel-ok"></div></div>
      <datalist id="bm-membros">${estado.membros.filter((m) => m.situacao === 'ativo').map((m) => `<option value="${esc(m.nome)}">`).join('')}</datalist>
    </div></div>
    <div class="card"><div class="nome">Valor e origem</div><div class="grade">
      <div><label for="bm-valor">Valor de cada um (R$)</label><input id="bm-valor" inputmode="decimal" value="${b.valor != null ? Number(b.valor).toFixed(2).replace('.', ',') : ''}" placeholder="Pode ser aproximado"></div>
      <div><label for="bm-origem">Como veio?</label><select id="bm-origem">${ptOpcoes({ '': '(não sei)', compra: 'Compra', doacao: 'Doação' }, b.origem)}</select></div>
      <div class="bm-ori"><label for="bm-origem_nome" id="bm-origem-rot">Loja</label><input id="bm-origem_nome" maxlength="120" value="${esc(b.origem_nome)}"></div>
      <div class="bm-ori"><label for="bm-adquirido_em">Data</label><input id="bm-adquirido_em" type="date" max="${ptHoje()}" value="${esc(b.adquirido_em || '')}"></div>
      <div class="bm-com inteiro"><label for="bm-forma">Forma de pagamento</label>${selectFormaHtml('bm-forma', b.forma_pagamento).replace('<select', '<select id="bm-forma"')}</div>
      <div><label for="bm-marca">Marca e modelo</label><input id="bm-marca" maxlength="120" value="${esc(b.marca)}"></div>
      <div><label for="bm-serie">Número de série</label><input id="bm-serie" maxlength="80" value="${esc(b.serie)}"></div>
      <div class="inteiro"><label for="bm-observacoes">Observações</label><textarea id="bm-observacoes" maxlength="1000">${esc(b.observacoes)}</textarea></div>
    </div></div>
    <div class="card"><label class="check"><input type="checkbox" id="bm-conferido" ${id && ptFaltaConferir(b) ? '' : 'checked'}> Conferi: o item está no local</label>
      ${b.conferido_em ? `<div class="sub">Última conferência: ${fmtIso(b.conferido_em)}${b.conferido_por ? ` por ${esc(b.conferido_por)}` : ''}</div>` : ''}</div>
    <div id="bm-erro" class="aviso oculto"></div>
    <div class="acoes"><button class="btn btn-pri" id="bm-salvar">Salvar</button><button class="btn btn-sec" data-voltar="patrimonio">Voltar</button></div>
    ${id ? `<div class="acoes"><a class="btn btn-sec" href="patrimonio.html?ver=etiquetas&n=${b.numero}" target="_blank" style="text-align:center;text-decoration:none">🏷️ Etiqueta deste item</a>${estado.souAdmin ? '<button class="btn btn-perigo" id="bm-excluir">Excluir</button>' : ''}</div>
      ${ptAtivo(b) && !b.termo_id ? `<div class="acoes">${b.origem === 'doacao' ? `<button class="btn btn-sec" data-td-bem="${id}" data-tipo="recebida">📝 Termo de quem doou</button>` : ''}<button class="btn btn-sec" data-td-bem="${id}" data-tipo="entregue">📝 Doar este item (termo)</button></div>` : ''}
      <p class="dica">Se a igreja não tem mais o item, mude a situação para "Baixado": ele sai da conta, mas o histórico fica guardado.</p>` : ''}`;

  montarBotoesFoto('#bm-foto-botoes', { camera: 'environment', aoEscolher: (blob) => {
    fotoNova = blob; telaSuja = true;
    if (previa) URL.revokeObjectURL(previa);
    previa = URL.createObjectURL(blob);
    $('#bm-foto').innerHTML = `<img src="${previa}" alt="Foto escolhida" style="width:140px;height:140px;object-fit:cover;border-radius:10px">`;
  } });
  const pessoa = (campo) => {
    const nome = $('#bm-' + campo).value.trim().replace(/\s+/g, ' ');
    const m = nome && estado.membros.find((x) => ptNorm(x.nome) === ptNorm(nome));
    $(`#bm-${campo}-ok`).textContent = m ? '✓ Ligado ao cadastro' : nome ? 'Não está no cadastro: fica só o nome.' : '';
    return { id: m ? m.id : null, nome: m ? m.nome.slice(0, 120) : nome };
  };
  const mostra = () => {
    const s = $('#bm-situacao').value, o = $('#bm-origem').value;
    el.querySelectorAll('.bm-emp').forEach((x) => x.classList.toggle('oculto', s !== 'emprestado'));
    el.querySelectorAll('.bm-bai').forEach((x) => x.classList.toggle('oculto', s !== 'baixado'));
    el.querySelectorAll('.bm-ori').forEach((x) => x.classList.toggle('oculto', !o));
    el.querySelectorAll('.bm-com').forEach((x) => x.classList.toggle('oculto', o !== 'compra'));
    $('#bm-origem-rot').textContent = o === 'doacao' ? 'Quem doou' : 'Loja';
  };
  for (const c of ['responsavel', 'emprestado']) { $('#bm-' + c).addEventListener('input', () => pessoa(c)); pessoa(c); }
  $('#bm-situacao').addEventListener('change', mostra); $('#bm-origem').addEventListener('change', mostra); mostra();
  vigiarAlteracoes(el);
  window.scrollTo(0, 0);

  $('#bm-salvar').onclick = async () => {
    const v = (c) => $('#bm-' + c).value.trim();
    const resp = pessoa('responsavel'), emp = pessoa('emprestado'), situacao = v('situacao'), origem = v('origem'), quantidade = Number(v('quantidade')), valor = ptValor(v('valor'));
    const erros = [];
    if (v('nome').length < 2) erros.push('Escreva o que é o item.');
    if (!v('local')) erros.push('Escreva onde o item fica.');
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 10000) erros.push('A quantidade precisa ser um número a partir de 1.');
    if (Number.isNaN(valor)) erros.push('Valor inválido (ex.: 350 ou 1.200,00).');
    if (situacao === 'emprestado' && emp.nome.length < 2) erros.push('Escreva para quem o item foi emprestado.');
    if (situacao === 'baixado' && (!v('baixa_em') || !v('baixa_motivo'))) erros.push('Para dar baixa, preencha a data e o motivo.');
    if (origem === 'compra' && valor > 0 && v('adquirido_em') && !v('forma')) erros.push('Escolha a forma de pagamento da compra.');
    const cx = $('#bm-erro');
    cx.classList.toggle('oculto', !erros.length);
    if (erros.length) { cx.innerHTML = erros.map(esc).join('<br>'); return cx.scrollIntoView({ block: 'center' }); }
    const dados = { nome: v('nome'), categoria: v('categoria'), quantidade, local: ptLocal(v('local')), estado: v('estado'), situacao, marca: v('marca'), serie: v('serie'), valor, origem,
      origem_nome: origem ? v('origem_nome') : '', adquirido_em: (origem && v('adquirido_em')) || null, forma_pagamento: (origem === 'compra' && v('forma')) || null,
      responsavel_id: resp.id, responsavel_nome: resp.nome, observacoes: v('observacoes'),
      emprestado_id: situacao === 'emprestado' ? emp.id : null, emprestado_nome: situacao === 'emprestado' ? emp.nome : '', devolver_em: (situacao === 'emprestado' && v('devolver')) || null,
      baixa_em: situacao === 'baixado' ? v('baixa_em') : null, baixa_motivo: situacao === 'baixado' ? v('baixa_motivo') : '' };
    // Só regrava a conferência quando ela é nova (senão, editar trocaria quem conferiu)
    if ($('#bm-conferido').checked && (!id || ptFaltaConferir(b))) Object.assign(dados, { conferido_em: ptHoje(), conferido_por: estado.email });
    const bt = $('#bm-salvar'); bt.disabled = true;
    const falhou = (msg) => { bt.disabled = false; toast(msg); };
    if (fotoNova) {
      dados.foto = `patrimonio/${id || crypto.randomUUID()}-${Date.now()}.jpg`;
      const up = await sb.storage.from('fotos-membros').upload(dados.foto, fotoNova, { contentType: 'image/jpeg' });
      if (up.error) return falhou('A foto não subiu e o item não foi salvo. Confira a internet e tente de novo.');
    }
    const { data, error } = id ? await sb.from('patrimonio').update(dados).eq('id', id).select().single() : await sb.from('patrimonio').insert(dados).select().single();
    if (error) {
      if (fotoNova) await sb.storage.from('fotos-membros').remove([dados.foto]);
      return falhou('Não consegui salvar: ' + error.message);
    }
    if (fotoNova && b.foto) await sb.storage.from('fotos-membros').remove([b.foto]);
    if (id) Object.assign(b, data); else pt.lista.push(data);
    await ptCarregarFotos();
    mostrarAba('patrimonio');
    toast(`✅ ${data.nome} salvo (${ptNumero(data.numero)}).`);
  };
  const ex = $('#bm-excluir');
  if (ex) ex.onclick = async () => {
    if (!confirm(`Excluir "${b.nome}" do inventário? Não dá para desfazer.\n\nSe a igreja teve o item e não tem mais, prefira a situação "Baixado".`)) return;
    const { error } = await sb.from('patrimonio').delete().eq('id', id);
    if (error) return toast('Erro: ' + error.message);
    if (b.foto) await sb.storage.from('fotos-membros').remove([b.foto]);
    pt.lista = pt.lista.filter((x) => x.id !== id);
    mostrarAba('patrimonio'); toast('Item excluído.');
  };
}

async function ptAtualizar(id, campos, msg) {
  const b = pt.lista.find((x) => x.id === id);
  const { error } = await sb.from('patrimonio').update(campos).eq('id', id);
  if (error) return toast('Erro: ' + error.message);
  Object.assign(b, campos);
  const y = window.scrollY; renderPatrimonio(); window.scrollTo(0, y);
  toast(msg);
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-pt-conferi]');
  if (c) return ptAtualizar(c.dataset.ptConferi, { conferido_em: ptHoje(), conferido_por: estado.email }, '✅ Conferido.');
  const d = e.target.closest('[data-pt-devolveu]');
  if (d) return ptAtualizar(d.dataset.ptDevolveu, { situacao: 'em_uso', emprestado_id: null, emprestado_nome: '', devolver_em: null, conferido_em: ptHoje(), conferido_por: estado.email }, '✅ Devolvido.');
  const a = e.target.closest('[data-pt-abrir]');
  if (a) abrirBem(a.dataset.ptAbrir);
});
