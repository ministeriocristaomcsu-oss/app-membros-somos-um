// Ofertas (arrecadação) para um evento: quem prometeu ofertar, quanto, e se já entregou.
// Aparece na aba "Inscrições", dentro do evento escolhido. Primeiro uso: Festa de Natal das Crianças (19/12/2026).
// Tabela ofertas_evento (supabase/sql/2026-12-14-ofertas-evento.sql). Só a equipe vê.
// Usa do index.html / inscricoes.js: sb, $, esc, toast, telefoneWa, primeiroNome, reais, ins, insNorm, insMembros, insTz, PIX_IGREJA, pixCopiaECola.
const ofe = { lista: [], erro: null, evento: null, aberta: false, filtro: 'todos', novo: false, colar: false, aberto: null, escolhendo: null, temForma: true };

// Formas de pagamento de quem já entregou
const OFE_FORMAS = [['pix', 'Pix', '📱'], ['dinheiro', 'Dinheiro', '💵'], ['debito', 'Cartão débito', '💳'], ['credito', 'Cartão crédito', '💳']];
const ofeForma = (k) => OFE_FORMAS.find((f) => f[0] === k);
const ofeFormaTexto = (k) => { const f = ofeForma(k); return f ? f[2] + ' ' + f[1] : ''; };

async function ofeCarregar(evento) {
  ofe.evento = evento; ofe.lista = []; ofe.erro = null; ofe.aberto = null;
  if (!evento) return;
  const { data, error } = await sb.from('ofertas_evento').select('*').eq('evento', evento).order('criado_em');
  if (error) ofe.erro = error; else ofe.lista = data || [];
  ofe.temForma = !ofe.lista.length || 'forma_pagamento' in ofe.lista[0]; // coluna nova (2026-12-14-ofertas-forma.sql)
  if (ofe.lista.length) ofe.aberta = true;
}

function ofeTotais() {
  const soma = (l) => l.reduce((s, o) => s + Number(o.valor || 0), 0);
  const pagos = ofe.lista.filter((o) => o.pago);
  const porForma = {};
  pagos.forEach((o) => { const k = o.forma_pagamento || ''; porForma[k] = (porForma[k] || 0) + Number(o.valor || 0); });
  return { porForma, qtd: ofe.lista.length, prometido: soma(ofe.lista), recebido: soma(pagos), pagos: pagos.length, faltam: ofe.lista.length - pagos.length, falta: soma(ofe.lista) - soma(pagos) };
}

// "50", "50.00", "50,00", "R$ 50" -> 50
const ofeValor = (t) => { const m = String(t || '').replace(/\s/g, '').replace(/^R\$/i, '').match(/^(\d{1,6})(?:[.,](\d{1,2}))?$/); return m ? Number(m[1] + '.' + (m[2] || '0').padEnd(2, '0')) : null; };

// Lista colada do WhatsApp: uma pessoa por linha, nome + valor (+ "pago"). Linha com só número (o total) é ignorada.
function ofeLerLista(txt) {
  const linhas = [], ignoradas = [];
  String(txt || '').split(/\n/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
    const n = l.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const forma = /\bpix\b/.test(n) ? 'pix' : /\bdinheiro\b|\bespecie\b/.test(n) ? 'dinheiro' : /\bdebito\b/.test(n) ? 'debito' : /\bcredito\b/.test(n) ? 'credito' : null;
    const pago = /\bpag[oa]\b|✅/i.test(l) || !!forma;
    const semPago = l.replace(/\bpag[oa]\b|✅|\bpix\b|\bdinheiro\b|\besp[eé]cie\b|\b(cart[aã]o\s+)?(de\s+)?(d[eé]bito|cr[eé]dito)\b|\bno\b|\bem\b|[()–-]+\s*$/gi, ' ').replace(/\s+/g, ' ').trim();
    const m = semPago.match(/^(.*?)[\s:–-]*(?:R\$\s*)?(\d{1,6}(?:[.,]\d{1,2})?)\s*(?:reais)?$/i);
    const nome = m ? m[1].replace(/[\s:–-]+$/, '').trim().replace(/\s+/g, ' ') : '';
    const valor = m ? ofeValor(m[2]) : null;
    if (nome.length >= 2 && !/\d/.test(nome) && valor > 0) linhas.push({ nome: nome.slice(0, 120), valor, pago, forma });
    else if (!/^\s*(R\$\s*)?[\d.,]+\s*$/.test(l)) ignoradas.push(l);
  });
  return { linhas, ignoradas };
}

// Nome igual no cadastro de membros (para puxar o WhatsApp)
const ofeMembroIgual = (o) => insMembros().find((m) => insNorm(m.nome) === insNorm(o.nome)) || null;
// Sugestões parecidas no cadastro: apelido (Manu → Emanuel, Vice → Vicentina), grafia (Michelle → Michele, Aliff → Alef)
function ofeDist(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function ofeSugestoes(o) {
  const p = insNorm(o.nome).replace(/^(cunhad[oa]|irma[o]?|esposa|marido|filh[oa]|mae|pai|tia?|tio) (d[aoe]s? )?/, '').split(' ').filter((t) => t.length > 1);
  if (!p.length) return [];
  const pontos = (m) => {
    const mp = insNorm(m.nome).split(' ');
    let melhor = 0;
    mp.forEach((w, k) => {
      const peso = k === 0 ? 1 : 0.6; // primeiro nome conta mais
      p.forEach((t) => {
        let v = 0;
        if (w === t) v = 4;
        else if (t.length >= 3 && (w.startsWith(t) || t.startsWith(w) && w.length >= 3)) v = 3;
        else if (t.length >= 4 && ofeDist(w, t) <= (t.length >= 5 ? 2 : 1)) v = 3;
        else if (t.length >= 3 && w.includes(t)) v = 2;
        melhor = Math.max(melhor, v * peso);
      });
    });
    return melhor + p.slice(1).filter((t) => mp.includes(t)).length * 2;
  };
  return insMembros().map((m) => ({ m, pts: pontos(m) })).filter((x) => x.pts >= 1.8).sort((a, b) => b.pts - a.pts || a.m.nome.localeCompare(b.m.nome)).slice(0, 5).map((x) => x.m);
}
const ofeChip = (m) => `<button type="button" class="btn btn-sec" data-ofe-membro="${m.id}" style="padding:7px 10px;font-size:13px;flex:none">${esc(m.nome)}${telefoneWa(m.telefone) ? ' 📱' : ''}</button>`;
function ofeBlocoCadastro(o) {
  if (!insMembros().length || ofeMembroIgual(o)) return '';
  const sug = ofeSugestoes(o);
  return `<div style="margin-top:8px;padding:8px;border:1px dashed var(--line,#ddd);border-radius:10px">
    <div class="sub" style="margin-bottom:6px">🔗 Quem é no cadastro de membros? Toque no nome certo.</div>
    <div class="ofe-chips" style="display:flex;flex-wrap:wrap;gap:6px">${sug.map(ofeChip).join('') || '<span class="sub">Nenhum nome parecido. Procure abaixo.</span>'}</div>
    <input class="ofe-busca-membro" placeholder="Procurar outro nome no cadastro..." style="margin-top:6px">
  </div>`;
}

function ofeTextoCobranca(o) {
  const ev = (ins.eventos || []).find((e) => e.codigo === o.evento) || { titulo: 'evento', quando: '' };
  const v = Number(o.valor);
  return `Olá, ${primeiroNome(o.nome)}! Paz do Senhor! 🙏\n\n`
    + `Muito obrigado por abençoar a *${ev.titulo}*${ev.quando ? ` (${ev.quando})` : ''} com a sua oferta de *${reais(v)}*! ❤️\n`
    + `Graças a pessoas como você, as crianças vão ter um dia muito especial. 🎄\n\n`
    + `Quando puder, o Pix da igreja (${PIX_IGREJA.tipo}) é: *${PIX_IGREJA.chaveMostrar}*\n${PIX_IGREJA.nome} · ${PIX_IGREJA.banco}\n\n`
    + `Ou copie o Pix copia e cola (já vai com o valor):\n${pixCopiaECola(v)}\n\n`
    + `Se já entregou, desconsidere. Deus abençoe! 🙌\n`
    + `Ministério Cristão Somos Um – Resgatando Vidas\n📸 @mcsomosum · 📅 ${new URL('agenda.html', location.href).href}`;
}

function ofeTextoLista(ev) {
  const t = ofeTotais();
  return `🎁 *Ofertas – ${ev.titulo}*\n\n`
    + ofe.lista.map((o, k) => `${k + 1}. ${o.nome} – ${reais(o.valor)}${o.pago ? ' ✅' : ''}`).join('\n')
    + `\n\n💰 Total: *${reais(t.prometido)}*\n✅ Entregue: ${reais(t.recebido)} · ⏳ Falta: ${reais(t.falta)}`;
}

function ofeHtml(ev) {
  if (!ev) return '';
  if (ofe.erro) {
    return /does not exist|schema cache|relation/i.test(ofe.erro.message)
      ? `<div class="card"><div class="nome">🎁 Ofertas para o evento</div><div class="aviso" style="margin-top:8px">Para anotar as ofertas, falta rodar uma vez o arquivo 2026-12-14-ofertas-evento.sql no Supabase (SQL Editor).</div></div>`
      : `<div class="aviso">Erro ao carregar as ofertas: ${esc(ofe.erro.message)}</div>`;
  }
  if (!ofe.aberta) return `<div class="acoes"><button class="btn btn-sec" id="ofe-abrir" style="width:100%">🎁 Anotar ofertas para este evento</button></div>`;
  const t = ofeTotais();
  const pct = t.prometido ? Math.round((t.recebido / t.prometido) * 100) : 0;
  const lista = ofe.lista.filter((o) => ofe.filtro === 'todos' || (ofe.filtro === 'pagos') === !!o.pago);
  const semCad = insMembros().length ? ofe.lista.filter((o) => !ofeMembroIgual(o)).length : 0;
  return `<h2>🎁 Ofertas para o evento</h2>
    <div class="card" id="ofe-resumo">
      <div class="grade" style="text-align:center;grid-template-columns:repeat(3,1fr)">
        <div><div class="nome" style="font-size:22px">${reais(t.prometido)}</div><div class="sub">prometido (${t.qtd})</div></div>
        <div><div class="nome" style="font-size:22px;color:var(--green)">${reais(t.recebido)}</div><div class="sub">✅ entregue (${t.pagos})</div></div>
        <div><div class="nome" style="font-size:22px">${reais(t.falta)}</div><div class="sub">⏳ falta (${t.faltam})</div></div>
      </div>
      <div style="height:10px;border-radius:6px;background:var(--line,#ddd);margin-top:10px;overflow:hidden"><div style="height:100%;width:${pct}%;background:var(--green)"></div></div>
      <div class="sub" style="text-align:center;margin-top:4px">${pct}% já entregue</div>
      ${t.pagos && ofe.temForma ? `<div class="sub" style="text-align:center;margin-top:6px">${Object.entries(t.porForma).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k ? ofeFormaTexto(k) : '❓ Sem forma'}: <b>${reais(v)}</b>`).join(' · ')}</div>` : ''}
      ${!ofe.temForma ? '<div class="aviso" style="margin-top:10px">Para anotar a forma de pagamento (Pix, dinheiro, cartão), falta rodar uma vez o arquivo 2026-12-14-ofertas-forma.sql no Supabase (SQL Editor).</div>' : ''}
      <div class="acoes">
        <button class="btn btn-pri" id="ofe-novo">${ofe.novo ? 'Fechar' : '➕ Incluir oferta'}</button>
        <button class="btn btn-sec" id="ofe-colar">${ofe.colar ? 'Fechar' : '📋 Colar lista'}</button>
        <button class="btn btn-sec" id="ofe-copiar" ${t.qtd ? '' : 'disabled'}>Copiar lista p/ o grupo</button>
      </div>
    </div>
    ${ofe.novo ? `<div class="card">
      <div class="nome">Nova oferta</div>
      <label>Nome *</label><input id="ofe-nome" maxlength="120" autocomplete="off" list="ofe-membros">
      <datalist id="ofe-membros">${insMembros().map((m) => `<option value="${esc(m.nome)}">`).join('')}</datalist>
      <div class="grade"><div><label>Valor (R$) *</label><input id="ofe-valor" inputmode="decimal" placeholder="50"></div>
      <div><label>WhatsApp (se souber)</label><input id="ofe-tel" inputmode="tel" maxlength="20" placeholder="(41) 9 9999-9999"></div></div>
      <label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="ofe-pago" style="width:auto"> Já entregou</label>
      ${ofe.temForma ? `<div id="ofe-forma-box" class="oculto"><label>Forma de pagamento</label><select id="ofe-forma">${OFE_FORMAS.map(([k, tx]) => `<option value="${k}">${tx}</option>`).join('')}</select></div>` : ''}
      <div class="acoes"><button class="btn btn-pri" id="ofe-salvar" style="width:100%">Salvar oferta</button></div>
    </div>` : ''}
    ${ofe.colar ? `<div class="card">
      <div class="nome">Colar a lista do WhatsApp</div>
      <p class="dica">Uma pessoa por linha, com o nome e o valor. Se já entregou, escreva <b>pago</b> ou a forma (<b>pix</b>, <b>dinheiro</b>, <b>débito</b>, <b>crédito</b>) no fim. Ex.:<br>Oziel 50.00<br>Bruno 50 pago pix</p>
      <textarea id="ofe-texto" style="min-height:160px"></textarea>
      <p class="dica" id="ofe-previa" style="font-weight:600"></p>
      <div class="acoes"><button class="btn btn-pri" id="ofe-importar" style="width:100%">Incluir estas ofertas</button></div>
    </div>` : ''}
    ${t.qtd ? `<div class="barra">${[['todos', `Todos (${t.qtd})`], ['faltam', `Falta entregar (${t.faltam})`], ['pagos', `Entregaram (${t.pagos})`]].map(([k, tx]) => `<button class="btn ${ofe.filtro === k ? 'btn-pri' : 'btn-sec'}" style="flex:1;min-width:0;padding:9px 4px;font-size:13px" data-ofe-filtro="${k}">${tx}</button>`).join('')}</div>` : ''}
    ${semCad ? `<p class="dica" style="margin:8px 0">🔗 ${semCad} ${semCad === 1 ? 'nome ainda não está ligado' : 'nomes ainda não estão ligados'} ao cadastro de membros. Em cada um, toque no nome certo para trazer o nome completo e o WhatsApp.</p>` : ''}
    ${lista.map(ofeCard).join('') || (t.qtd ? '<div class="card vazio">Ninguém aqui.</div>' : '<div class="card vazio">Nenhuma oferta anotada ainda.</div>')}`;
}

function ofeCard(o) {
  const tel = telefoneWa(o.telefone);
  const aberto = ofe.aberto === o.id;
  const num = ofe.lista.indexOf(o) + 1;
  const igual = ofeMembroIgual(o);
  return `<div class="card" data-ofe="${o.id}">
    <div class="nome">${num}. ${esc(o.nome)} <span style="font-weight:600">· ${reais(o.valor)}</span></div>
    ${o.pago ? `<div style="margin:6px 0"><span class="tag" style="background:var(--green-soft);color:var(--green)">✅ Entregue${o.pago_em ? ' em ' + new Date(o.pago_em).toLocaleDateString('pt-BR', { ...insTz, day: '2-digit', month: '2-digit' }) : ''}${o.forma_pagamento ? ' · ' + ofeFormaTexto(o.forma_pagamento) : ''}</span>${ofe.temForma && !o.forma_pagamento ? ' <span class="tag">❓ forma de pagamento</span>' : ''}</div>` : '<div style="margin:6px 0"><span class="tag">⏳ Falta entregar</span></div>'}
    ${o.telefone ? `<div class="sub">${esc(o.telefone)}</div>` : ''}
    ${o.observacoes ? `<div class="sub" style="margin-top:4px">📝 ${esc(o.observacoes)}</div>` : ''}
    ${ofeBlocoCadastro(o)}
    <div class="acoes" style="margin-top:10px">
      <button class="btn ${o.pago ? 'btn-sec' : 'btn-pri'}" data-ofe-pago>${o.pago ? 'Desmarcar' : '💰 Marcar entregue'}</button>
      ${!o.pago && tel ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(ofeTextoCobranca(o))}">💬 Lembrar no WhatsApp</a>` : ''}
      <button class="btn btn-sec" data-ofe-mais>${aberto ? 'Fechar' : 'Mais'}</button>
    </div>
    ${ofe.escolhendo === o.id ? `<div style="margin-top:8px;padding:10px;border:1px solid var(--line);border-radius:10px">
      <div class="sub" style="margin-bottom:6px">Como ${esc(primeiroNome(o.nome))} entregou ${reais(o.valor)}?</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${OFE_FORMAS.map(([k, tx, ic]) => `<button type="button" class="btn btn-pri" data-ofe-forma="${k}">${ic} ${tx}</button>`).join('')}</div>
      <div class="acoes"><button type="button" class="btn btn-sec" data-ofe-forma-cancelar style="width:100%">Cancelar</button></div>
    </div>` : ''}
    ${aberto ? `
      ${!tel && igual && telefoneWa(igual.telefone) ? `<div class="acoes"><button class="btn btn-sec" data-ofe-membro="${igual.id}" style="width:100%">📲 Puxar o WhatsApp do cadastro (${esc(igual.nome)})</button></div>` : ''}
      <div class="grade">
        <div class="inteiro"><label>Nome</label><input class="ofe-e-nome" maxlength="120" value="${esc(o.nome)}"></div>
        <div><label>Valor (R$)</label><input class="ofe-e-valor" inputmode="decimal" value="${Number(o.valor).toFixed(2).replace('.', ',')}"></div>
        <div><label>WhatsApp</label><input class="ofe-e-tel" inputmode="tel" maxlength="20" value="${esc(o.telefone)}"></div>
        ${o.pago && ofe.temForma ? `<div class="inteiro"><label>Forma de pagamento</label><select class="ofe-e-forma"><option value="">(não informada)</option>${OFE_FORMAS.map(([k, tx]) => `<option value="${k}" ${o.forma_pagamento === k ? 'selected' : ''}>${tx}</option>`).join('')}</select></div>` : ''}
        <div class="inteiro"><label>Anotação</label><input class="ofe-e-obs" maxlength="500" value="${esc(o.observacoes)}"></div>
      </div>
      <div class="acoes"><button class="btn btn-pri" data-ofe-salvar>Salvar</button><button class="btn btn-perigo" data-ofe-excluir>Excluir oferta</button></div>` : ''}
  </div>`;
}

async function ofeAtualizar(o, campos, msg) {
  const { error } = await sb.from('ofertas_evento').update(campos).eq('id', o.id);
  if (error) return toast('Erro: ' + error.message);
  Object.assign(o, campos); renderInscricoes(); if (msg) toast(msg);
}

function ofeLigar(ev) {
  if (!ev || ofe.erro) return;
  const ab = $('#ofe-abrir');
  if (ab) { ab.onclick = () => { ofe.aberta = true; ofe.colar = true; renderInscricoes(); }; return; }
  if (!ofe.aberta) return;
  $('#ofe-novo').onclick = () => { ofe.novo = !ofe.novo; ofe.colar = false; renderInscricoes(); if (ofe.novo) $('#ofe-nome').focus(); };
  $('#ofe-colar').onclick = () => { ofe.colar = !ofe.colar; ofe.novo = false; renderInscricoes(); if (ofe.colar) $('#ofe-texto').focus(); };
  $('#ofe-copiar').onclick = () => navigator.clipboard.writeText(ofeTextoLista(ev)).then(() => toast('Lista copiada. É só colar no grupo.'), () => toast('Não foi possível copiar.'));
  document.querySelectorAll('[data-ofe-filtro]').forEach((b) => (b.onclick = () => { ofe.filtro = b.dataset.ofeFiltro; renderInscricoes(); }));

  if (ofe.novo) {
    const nome = $('#ofe-nome');
    $('#ofe-pago').onchange = () => { const b = $('#ofe-forma-box'); if (b) b.classList.toggle('oculto', !$('#ofe-pago').checked); };
    nome.onchange = () => { const m = insMembros().find((x) => x.nome === nome.value); if (m && telefoneWa(m.telefone) && !$('#ofe-tel').value) $('#ofe-tel').value = m.telefone; };
    $('#ofe-salvar').onclick = async () => {
      const n = nome.value.trim().replace(/\s+/g, ' '), v = ofeValor($('#ofe-valor').value), tel = $('#ofe-tel').value.trim().slice(0, 20);
      if (n.length < 2) return toast('Escreva o nome.');
      if (!(v > 0)) return toast('Escreva o valor (ex.: 50 ou 50,00).');
      if (tel && !telefoneWa(tel)) return toast('Número incompleto: coloque o DDD e o número.');
      const pago = $('#ofe-pago').checked;
      const linha = { evento: ev.codigo, nome: n.slice(0, 120), valor: v, telefone: tel, pago, pago_em: pago ? new Date().toISOString() : null };
      if (pago && $('#ofe-forma')) linha.forma_pagamento = $('#ofe-forma').value;
      const { data, error } = await sb.from('ofertas_evento').insert(linha).select().single();
      if (error) return toast('Não consegui salvar: ' + error.message);
      ofe.lista.push(data); ofe.novo = false; renderInscricoes(); toast(`✅ Oferta de ${data.nome} anotada: ${reais(data.valor)}.`);
    };
  }
  if (ofe.colar) {
    const tx = $('#ofe-texto'), pv = $('#ofe-previa');
    const previa = () => {
      const { linhas, ignoradas } = ofeLerLista(tx.value);
      const soma = linhas.reduce((s, l) => s + l.valor, 0), pagos = linhas.filter((l) => l.pago).length;
      pv.innerHTML = linhas.length ? `${linhas.length} ${linhas.length === 1 ? 'oferta' : 'ofertas'} · total ${reais(soma)} · ${pagos} já ${pagos === 1 ? 'entregue' : 'entregues'}${ignoradas.length ? `<br><span style="font-weight:400">Linhas deixadas de fora (sem nome e valor): ${ignoradas.map(esc).join(' · ')}</span>` : ''}` : '';
    };
    tx.oninput = previa;
    $('#ofe-importar').onclick = async () => {
      const { linhas } = ofeLerLista(tx.value);
      if (!linhas.length) return toast('Cole a lista com nome e valor em cada linha.');
      const jaTem = linhas.filter((l) => ofe.lista.some((o) => insNorm(o.nome) === insNorm(l.nome) && Number(o.valor) === l.valor));
      if (jaTem.length && !confirm(`${jaTem.length} ${jaTem.length === 1 ? 'nome já está' : 'nomes já estão'} na lista com o mesmo valor (${jaTem.map((l) => l.nome).join(', ')}). Incluir assim mesmo?`)) return;
      const agora = new Date().toISOString();
      const novos = linhas.map((l) => {
        const m = insMembros().find((x) => insNorm(x.nome) === insNorm(l.nome));
        const linha = { evento: ev.codigo, nome: l.nome, valor: l.valor, telefone: m && telefoneWa(m.telefone) ? m.telefone.slice(0, 20) : '', pago: l.pago, pago_em: l.pago ? agora : null };
        if (ofe.temForma && l.forma) linha.forma_pagamento = l.forma;
        return linha;
      });
      const bt = $('#ofe-importar'); bt.disabled = true; bt.textContent = 'Salvando…';
      const { data, error } = await sb.from('ofertas_evento').insert(novos).select();
      if (error) { bt.disabled = false; bt.textContent = 'Incluir estas ofertas'; return toast('Não consegui salvar: ' + error.message); }
      ofe.lista.push(...(data || [])); ofe.colar = false; renderInscricoes();
      toast(`✅ ${data.length} ofertas incluídas.`);
    };
  }

  document.querySelectorAll('[data-ofe]').forEach((card) => {
    const o = ofe.lista.find((x) => x.id === card.dataset.ofe);
    card.querySelector('[data-ofe-pago]').onclick = () => {
      if (o.pago) {
        if (!confirm(`Desmarcar a oferta de ${o.nome} como entregue?`)) return;
        return ofeAtualizar(o, ofe.temForma ? { pago: false, pago_em: null, forma_pagamento: null } : { pago: false, pago_em: null }, 'Desmarcado.');
      }
      if (!ofe.temForma) return ofeAtualizar(o, { pago: true, pago_em: new Date().toISOString() }, `✅ ${o.nome}: ${reais(o.valor)} entregue.`);
      ofe.escolhendo = ofe.escolhendo === o.id ? null : o.id; renderInscricoes(); // pergunta a forma de pagamento
    };
    card.querySelectorAll('[data-ofe-forma]').forEach((b) => (b.onclick = () => {
      ofe.escolhendo = null;
      ofeAtualizar(o, { pago: true, pago_em: new Date().toISOString(), forma_pagamento: b.dataset.ofeForma }, `✅ ${o.nome}: ${reais(o.valor)} entregue (${ofeForma(b.dataset.ofeForma)[1]}).`);
    }));
    const fc = card.querySelector('[data-ofe-forma-cancelar]');
    if (fc) fc.onclick = () => { ofe.escolhendo = null; renderInscricoes(); };
    card.querySelector('[data-ofe-mais]').onclick = () => { ofe.aberto = ofe.aberto === o.id ? null : o.id; renderInscricoes(); };
    const ligar = (root) => root.querySelectorAll('[data-ofe-membro]').forEach((b) => (b.onclick = () => {
      const m = insMembros().find((x) => x.id === b.dataset.ofeMembro);
      if (!m || !confirm(`Ligar "${o.nome}" a ${m.nome}?\nO nome passa a ser o do cadastro${telefoneWa(m.telefone) ? ` e o WhatsApp vem junto (${m.telefone})` : ''}.`)) return;
      ofeAtualizar(o, { nome: m.nome.slice(0, 120), telefone: telefoneWa(m.telefone) ? m.telefone.slice(0, 20) : o.telefone }, `✅ Ligado a ${m.nome}.`);
    }));
    ligar(card);
    const bm = card.querySelector('.ofe-busca-membro');
    if (bm) bm.oninput = () => {
      const box = card.querySelector('.ofe-chips');
      box.innerHTML = (bm.value.trim().length < 2 ? ofeSugestoes(o) : insBuscaMembro(bm.value)).map(ofeChip).join('') || '<span class="sub">Ninguém com esse nome no cadastro.</span>';
      ligar(box);
    };
    const sv = card.querySelector('[data-ofe-salvar]');
    if (sv) sv.onclick = () => {
      const n = card.querySelector('.ofe-e-nome').value.trim().replace(/\s+/g, ' '), v = ofeValor(card.querySelector('.ofe-e-valor').value);
      const tel = card.querySelector('.ofe-e-tel').value.trim().slice(0, 20);
      if (n.length < 2) return toast('Escreva o nome.');
      if (!(v > 0)) return toast('Valor inválido (ex.: 50 ou 50,00).');
      if (tel && !telefoneWa(tel)) return toast('Número incompleto: coloque o DDD e o número.');
      const campos = { nome: n.slice(0, 120), valor: v, telefone: tel, observacoes: card.querySelector('.ofe-e-obs').value.trim().slice(0, 500) };
      const fs = card.querySelector('.ofe-e-forma');
      if (fs) campos.forma_pagamento = fs.value || null;
      ofeAtualizar(o, campos, 'Oferta salva.');
    };
    const ex = card.querySelector('[data-ofe-excluir]');
    if (ex) ex.onclick = async () => {
      if (!confirm(`Excluir a oferta de ${o.nome} (${reais(o.valor)})? Não dá para desfazer.`)) return;
      const { error } = await sb.from('ofertas_evento').delete().eq('id', o.id);
      if (error) return toast('Erro: ' + error.message);
      ofe.lista = ofe.lista.filter((x) => x.id !== o.id); ofe.aberto = null; renderInscricoes(); toast('Oferta excluída.');
    };
  });
}
