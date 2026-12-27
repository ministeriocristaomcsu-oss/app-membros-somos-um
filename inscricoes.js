// Inscrições em eventos (ex.: Jantar de encerramento): aba "Inscrições" do app.
// O público se inscreve pela página inscricao.html?e=<codigo> (sem login).
// Usa do index.html: sb, estado, $, esc, toast, telefoneWa.
const ins = { eventos: null, lista: [], erro: null, atual: null, busca: '', filtroPago: 'todos', aberto: null, editando: false, manual: false, escolhendo: null };
// coluna forma_pagamento (2026-12-14-ofertas-forma.sql): Pix, dinheiro, cartão débito/crédito
const insTemForma = () => !ins.lista.length || 'forma_pagamento' in ins.lista[0];
const insLink = (cod) => new URL('inscricao.html?e=' + encodeURIComponent(cod), location.href).href;
const insTz = { timeZone: 'America/Sao_Paulo' };
// prazo guardado como 00:00 do dia seguinte; na tela mostramos o último dia
const insPrazoDia = (t) => { const d = new Date(new Date(t).getTime() - 1000); return d.toLocaleDateString('en-CA', insTz); }; // AAAA-MM-DD
const insPrazoTexto = (t) => new Date(new Date(t).getTime() - 1000).toLocaleDateString('pt-BR', { ...insTz, day: '2-digit', month: '2-digit', year: 'numeric' });
const insAberto = (e) => e && e.ativo && Date.now() < new Date(e.prazo).getTime();
const insPessoas = (i) => 1 + (i.acompanhantes || []).length;
const insCriancas = (i) => (i.acompanhantes || []).filter((a) => a.crianca).length;

async function insCarregar() {
  const { data, error } = await sb.from('eventos_inscricao').select('*').order('prazo', { ascending: false });
  ins.erro = error; ins.eventos = data || [];
  if (!ins.atual || !ins.eventos.some((e) => e.codigo === ins.atual)) ins.atual = (ins.eventos.filter(insAberto).sort((x, y) => new Date(x.prazo) - new Date(y.prazo))[0] || ins.eventos[0])?.codigo || null; // o mais próximo primeiro
  await insCarregarLista();
}
// Comprovantes de pagamento enviados pela página (foto ou PDF no Storage privado "comprovantes")
async function insCarregarComprovantes() {
  ins.comp = []; ins.compUrl = {};
  const { data, error } = await sb.from('comprovantes_evento').select('*').eq('evento', ins.atual).order('criado_em');
  ins.compOk = !error;
  if (error) return;
  ins.comp = data || [];
  if (ins.comp.length) {
    const r = await sb.storage.from('comprovantes').createSignedUrls(ins.comp.map((c) => c.arquivo), 3600);
    (r.data || []).forEach((u) => { if (u.signedUrl) ins.compUrl[u.path] = u.signedUrl; });
  }
}
const insNorm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(pr|pra|dc|dca|pb)\.?\s+/g, '').replace(/\s+/g, ' ').trim();
// Família provável do comprovante: ligada pela página, ou nome igual, ou primeiro nome único
function insFamiliaDoComprovante(c) {
  if (c.inscricao_id && ins.lista.some((i) => i.id === c.inscricao_id)) return c.inscricao_id;
  const n = insNorm(c.nome);
  const igual = ins.lista.filter((i) => insNorm(i.nome) === n);
  if (igual.length === 1) return igual[0].id;
  const p1 = n.split(' ')[0];
  const mesmo = ins.lista.filter((i) => insNorm(i.nome).split(' ')[0] === p1);
  return mesmo.length === 1 ? mesmo[0].id : '';
}
function insCompCard(c) {
  const url = ins.compUrl[c.arquivo];
  const pdf = /\.pdf$/.test(c.arquivo);
  const fam = insFamiliaDoComprovante(c);
  const opcoes = [...ins.lista].sort((a, b) => (!!a.pago - !!b.pago) || a.nome.localeCompare(b.nome))
    .map((i) => `<option value="${i.id}" ${i.id === fam ? 'selected' : ''}>${esc(i.nome)} · ${insPessoas(i)} pess.${eventoValor(i.evento, insPessoas(i)) ? ' · ' + reais(eventoValor(i.evento, insPessoas(i))) : ''}${i.pago ? ' (já pago)' : ''}</option>`).join('');
  return `<div class="card" data-comp="${c.id}">
    <div class="nome">${esc(c.nome)} <span class="sub" style="font-weight:400">· enviado ${new Date(c.criado_em).toLocaleString('pt-BR', { ...insTz, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span></div>
    ${c.telefone ? `<div class="sub">${esc(c.telefone)}</div>` : ''}
    ${url ? (pdf ? `<a class="btn btn-sec" style="display:block;text-align:center;margin-top:10px" href="${url}" target="_blank" rel="noopener">📄 Abrir o PDF do comprovante</a>`
      : `<a href="${url}" target="_blank" rel="noopener"><img src="${url}" alt="Comprovante" style="display:block;max-width:100%;max-height:340px;margin:10px auto 0;border-radius:8px;border:1px solid var(--line)"></a><div class="sub" style="text-align:center">Toque na imagem para ampliar</div>`)
      : '<div class="sub" style="margin-top:8px">Não consegui abrir o arquivo.</div>'}
    <label>De qual família é este pagamento?</label>
    <select class="comp-fam"><option value="">— escolha a família —</option>${opcoes}</select>
    <div class="acoes">
      <button class="btn btn-pri" data-comp-ok>✅ Conferido: dar baixa</button>
      <button class="btn btn-perigo" data-comp-recusar>Recusar</button>
    </div>
  </div>`;
}
async function insDarBaixa(c, idFamilia) {
  const i = ins.lista.find((x) => x.id === idFamilia);
  if (!i) return toast('Escolha de qual família é o pagamento.');
  const agora = new Date().toISOString();
  if (!i.pago) {
    const campos = { pago: true, pago_em: agora };
    if (insTemForma()) campos.forma_pagamento = 'pix'; // comprovante enviado pela página é sempre Pix
    const r = await sb.from('inscricoes_evento').update(campos).eq('id', i.id);
    if (r.error) return toast('Erro: ' + r.error.message);
    Object.assign(i, campos);
  }
  const r2 = await sb.from('comprovantes_evento').update({ situacao: 'conferido', inscricao_id: i.id, conferido_em: agora }).eq('id', c.id);
  if (r2.error) return toast('Erro: ' + r2.error.message);
  Object.assign(c, { situacao: 'conferido', inscricao_id: i.id, conferido_em: agora });
  renderInscricoes(); toast(`✅ Baixa dada: ${i.nome}.`);
}

async function insCarregarLista() {
  ins.lista = [];
  if (ins.atual) {
    const { data, error } = await sb.from('inscricoes_evento').select('*').eq('evento', ins.atual).order('criado_em');
    if (error) ins.erro = error; else ins.lista = data || [];
    await insCarregarComprovantes();
    if (typeof ofeCarregar === 'function') await ofeCarregar(ins.atual);
  }
  if (estado.aba === 'inscricoes') renderInscricoes();
}

function insTotais(lista) {
  const pessoas = lista.reduce((s, i) => s + insPessoas(i), 0);
  const criancas = lista.reduce((s, i) => s + insCriancas(i), 0);
  const valor = lista.reduce((s, i) => s + (eventoValor(i.evento, insPessoas(i)) || 0), 0);
  const pagos = lista.filter((i) => i.pago);
  const recebido = pagos.reduce((s, i) => s + (eventoValor(i.evento, insPessoas(i)) || 0), 0);
  return { inscricoes: lista.length, pessoas, criancas, adultos: pessoas - criancas, valor, pagos: pagos.length, recebido, falta: valor - recebido };
}

function renderInscricoes() {
  const el = $('#aba-inscricoes'); if (!el) return;
  if (ins.eventos === null) { el.innerHTML = '<h2>Inscrições</h2><div class="card vazio">Carregando…</div>'; insCarregar(); return; }
  if (ins.erro) {
    el.innerHTML = `<h2>Inscrições</h2><div class="aviso">${/does not exist|schema cache|relation/i.test(ins.erro.message) ? 'Falta rodar uma vez o arquivo 2026-11-30-inscricoes-eventos.sql no Supabase (SQL Editor). Depois disso, esta aba funciona.' : 'Erro ao carregar: ' + esc(ins.erro.message)}</div>`;
    return;
  }
  const ev = ins.eventos.find((e) => e.codigo === ins.atual);
  if (!ev || ins.editando === 'novo') { el.innerHTML = '<h2>Inscrições</h2>' + insFormEvento(null); insLigarForm(null); return; }

  const link = insLink(ev.codigo);
  const t = insTotais(ins.lista);
  // mesmo telefone em mais de uma inscrição = possível repetida
  const porTel = {};
  ins.lista.forEach((i) => { const n = telefoneWa(i.telefone); if (n) porTel[n] = (porTel[n] || 0) + 1; });
  const b = ins.busca.toLowerCase();
  const cobra = !!EVENTOS_VALORES[ev.codigo]; // evento grátis: sem nada de pagamento
  const temPago = cobra && (ins.lista.length === 0 || 'pago' in ins.lista[0]);
  const semCad = insMembros().length ? ins.lista.filter((i) => !insMembroIgual(i)).length : 0;
  const semTel = temPago ? ins.lista.filter((i) => !i.pago && !telefoneWa(i.telefone)).length : 0;
  const novos = (ins.comp || []).filter((c) => c.situacao === 'novo');
  const lista = ins.lista.filter((i) => (ins.filtroPago === 'todos' || (ins.filtroPago === 'pagos') === !!i.pago)).filter((i) => !b || [i.nome, i.telefone, ...(i.acompanhantes || []).map((a) => a.nome)].join(' ').toLowerCase().includes(b));

  el.innerHTML = `
    <h2>Inscrições</h2>
    ${ins.eventos.length > 1 ? `<p class="dica" style="margin:0 0 6px">Escolha o evento:</p><div style="display:grid;gap:6px;margin-bottom:12px">${ins.eventos.map((e) => `<button type="button" class="btn ${e.codigo === ev.codigo ? 'btn-pri' : 'btn-sec'}" data-ins-ev="${esc(e.codigo)}" style="text-align:left">${e.codigo === ev.codigo ? '✓ ' : ''}${esc(e.titulo)}${insAberto(e) ? '' : ' (encerrada)'}</button>`).join('')}</div>` : ''}
    <div class="card">
      <div class="nome">${esc(ev.titulo)}</div>
      ${ev.quando ? `<div class="sub">📅 ${esc(ev.quando)}</div>` : ''}
      ${ev.local ? `<div class="sub">📍 <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.local)}" target="_blank" rel="noopener">${esc(ev.local)}</a></div>` : ''}
      ${EVENTOS_VALORES[ev.codigo] ? `<div class="sub">💰 ${EVENTOS_VALORES[ev.codigo].textos.map(esc).join(' · ')}</div>` : ''}
      <div style="margin-top:8px">${insAberto(ev) ? `<span class="tag" style="background:var(--green-soft,#e6f4ea);color:var(--green,#1f7a3d)">Inscrições abertas até ${insPrazoTexto(ev.prazo)}</span>` : '<span class="tag">Inscrições encerradas</span>'}</div>
      <div class="acoes">
        <button class="btn btn-sec" id="ins-copiar">Copiar link</button>
        <button class="btn btn-wa" id="ins-wa">Enviar no WhatsApp</button>
        <button class="btn btn-sec" id="ins-qr-btn">Mostrar QR code</button>
        <button class="btn btn-sec" id="ins-editar">Editar evento</button>
      </div>
      <div class="acoes">${insAberto(ev)
        ? '<button class="btn btn-pri" id="ins-encerrar" style="width:100%">🔒 Encerrar inscrições agora</button>'
        : !ev.ativo ? '<button class="btn btn-sec" id="ins-reabrir" style="width:100%">🔓 Reabrir inscrições</button>' : ''}</div>
      <div id="ins-qr" class="oculto" style="text-align:center;margin-top:12px"></div>
    </div>
    ${ins.editando === ev.codigo ? insFormEvento(ev) : ''}
    <div class="card">
      <div class="grade" style="text-align:center;grid-template-columns:repeat(4,1fr)">
        <div><div class="nome" style="font-size:24px">${t.pessoas}</div><div class="sub">pessoas</div></div>
        <div><div class="nome" style="font-size:24px">${t.adultos}</div><div class="sub">adultos</div></div>
        <div><div class="nome" style="font-size:24px">${t.criancas}</div><div class="sub">crianças</div></div>
        <div><div class="nome" style="font-size:24px">${t.inscricoes}</div><div class="sub">inscrições</div></div>
      </div>
      ${t.valor ? `<div class="sub" style="text-align:center;margin-top:10px">💰 Valor previsto: <b>${reais(t.valor)}</b>${temPago ? `<br>✅ Recebido: <b>${reais(t.recebido)}</b> (${t.pagos} ${t.pagos === 1 ? 'família' : 'famílias'}) · ⏳ Falta receber: <b>${reais(t.falta)}</b>` : ''}${temPago && t.pagos && insTemForma() ? `<br>${totaisPorForma(ins.lista.filter((i) => i.pago).map((i) => ({ forma: i.forma_pagamento, valor: eventoValor(i.evento, insPessoas(i)) || 0 })))}` : ''}</div>` : ''}
      ${temPago && !insTemForma() ? '<div class="aviso" style="margin-top:10px">Para anotar a forma de pagamento (Pix, dinheiro, cartão), falta rodar uma vez o arquivo 2026-12-14-ofertas-forma.sql no Supabase (SQL Editor).</div>' : ''}
      ${cobra && !temPago ? '<div class="aviso" style="margin-top:10px">Para marcar quem pagou, falta rodar uma vez o arquivo 2026-11-30-inscricoes-pago.sql no Supabase (SQL Editor).</div>' : ''}
      <div class="acoes">
        <button class="btn btn-pri" id="ins-imprimir" ${ins.lista.length ? '' : 'disabled'}>Imprimir lista</button>
        <button class="btn btn-sec" id="ins-planilha" ${ins.lista.length ? '' : 'disabled'}>Baixar planilha</button>
        <button class="btn btn-sec" id="ins-texto" ${ins.lista.length ? '' : 'disabled'}>Copiar lista</button>
      </div>
    </div>
    ${typeof ofeHtml === 'function' ? ofeHtml(ev) : ''}
    ${typeof ofe !== 'undefined' && ofe.aberta && !ofe.erro ? `<h2>📝 Inscrições (${t.inscricoes})</h2>` : ''}
    ${ins.compOk === false && temPago ? '<div class="aviso">Para receber comprovantes pela página, falta rodar uma vez o arquivo 2026-11-30-comprovantes.sql no Supabase (SQL Editor).</div>' : ''}
    ${novos.length ? `<h2 id="ins-comprovantes">📎 Comprovantes para conferir (${novos.length})</h2><p class="dica">Confira se o valor e a data batem com o extrato do banco, escolha a família e dê baixa.</p>${novos.map(insCompCard).join('')}<h2>Famílias inscritas</h2>` : ''}
    ${temPago && ins.lista.length ? `<div class="barra">${[['todos', `Todos (${t.inscricoes})`], ['faltam', `Falta pagar (${t.inscricoes - t.pagos})`], ['pagos', `Pagaram (${t.pagos})`]].map(([k, tx]) => `<button class="btn ${ins.filtroPago === k ? 'btn-pri' : 'btn-sec'}" style="flex:1;min-width:0;padding:9px 4px;font-size:13px" data-ins-filtro="${k}">${tx}</button>`).join('')}</div>` : ''}
    <div class="acoes"><button class="btn ${ins.manual ? 'btn-sec' : 'btn-pri'}" id="ins-manual" style="width:100%">${ins.manual ? 'Fechar' : '➕ Incluir inscrição manualmente'}</button></div>
    ${ins.manual ? insFormManual(cobra && temPago) : ''}
    ${semCad ? `<p class="dica" style="margin:8px 0">🔗 ${semCad} ${semCad === 1 ? 'nome da lista não está ligado' : 'nomes da lista não estão ligados'} ao cadastro de membros. Em cada um, toque no nome certo para trazer o nome completo e o WhatsApp.</p>` : ''}
    ${semTel ? `<p class="dica" style="margin:8px 0">📵 ${semTel} ${semTel === 1 ? 'família que falta pagar está' : 'famílias que faltam pagar estão'} sem WhatsApp. Toque em <b>Falta pagar</b> e coloque o número em cada uma para poder cobrar.</p>` : ''}
    ${ins.lista.length > 5 ? `<div class="barra"><input id="ins-busca" placeholder="Procurar nome..." value="${esc(ins.busca)}"></div>` : ''}
    ${lista.map((i, k) => insCard(i, ins.lista.indexOf(i) + 1, porTel)).join('') || `<div class="card vazio">${ins.lista.length ? 'Ninguém com esse nome.' : 'Ainda não há inscrições. Mande o link no WhatsApp!'}</div>`}
    <div class="acoes"><button class="btn btn-sec" id="ins-novo-evento">+ Criar outro evento com inscrição</button></div>`;

  const texto = `${/jantar/i.test(ev.titulo) ? '🍽️' : /natal/i.test(ev.titulo) ? '🎄' : '📣'} *${ev.titulo}*${ev.quando ? `\n📅 ${ev.quando}` : ''}${ev.local ? `\n📍 ${ev.local}` : ''}\n\nFaça a inscrição de você e de quem vai com você até ${insPrazoTexto(ev.prazo).slice(0, 5)}: ${link}`;
  $('#ins-copiar').onclick = () => navigator.clipboard.writeText(texto).then(() => toast('Mensagem com o link copiada.'), () => toast(link));
  $('#ins-wa').onclick = () => window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(texto), '_blank');
  $('#ins-qr-btn').onclick = () => {
    const box = $('#ins-qr');
    if (!box.innerHTML) {
      const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
      box.innerHTML = `<div style="width:220px;max-width:70vw;margin:0 auto;background:#fff;padding:6px;border-radius:8px">${qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true })}</div>
        <p class="dica">Aponte a câmera do celular para abrir a inscrição.</p>
        <a class="btn btn-sec" href="${qr.createDataURL(12, 4)}" download="qrcode-inscricao-${esc(ev.codigo)}.png">Baixar QR code</a>`;
    }
    box.classList.toggle('oculto');
    $('#ins-qr-btn').textContent = box.classList.contains('oculto') ? 'Mostrar QR code' : 'Esconder QR code';
  };
  const mudarAtivo = async (ativo) => {
    if (!confirm(ativo ? 'Reabrir as inscrições? O link volta a aceitar novas inscrições.' : 'Encerrar as inscrições agora? O link para de aceitar novas inscrições. A lista de quem já se inscreveu continua aqui.')) return;
    const { error } = await sb.from('eventos_inscricao').update({ ativo }).eq('codigo', ev.codigo);
    if (error) return toast('Não consegui: ' + error.message);
    ev.ativo = ativo;
    if (ativo && Date.now() >= new Date(ev.prazo).getTime()) toast('Reaberto, mas o prazo já passou: toque em "Editar evento" e mude o dia.');
    else toast(ativo ? 'Inscrições reabertas.' : 'Inscrições encerradas.');
    renderInscricoes();
  };
  if ($('#ins-encerrar')) $('#ins-encerrar').onclick = () => mudarAtivo(false);
  if ($('#ins-reabrir')) $('#ins-reabrir').onclick = () => mudarAtivo(true);
  $('#ins-editar').onclick = () => { ins.editando = ins.editando === ev.codigo ? false : ev.codigo; renderInscricoes(); };
  $('#ins-novo-evento').onclick = () => { ins.editando = 'novo'; renderInscricoes(); window.scrollTo(0, 0); };
  if (ins.editando === ev.codigo) insLigarForm(ev);
  document.querySelectorAll('[data-ins-ev]').forEach((b) => (b.onclick = () => { ins.atual = b.dataset.insEv; ins.editando = false; ins.aberto = null; ins.manual = false; ins.busca = ''; ins.filtroPago = 'todos'; insCarregarLista(); }));
  const bu = $('#ins-busca');
  if (bu) bu.oninput = () => { ins.busca = bu.value; const pos = bu.selectionStart; renderInscricoes(); const nb = $('#ins-busca'); nb.focus(); nb.setSelectionRange(pos, pos); };
  $('#ins-manual').onclick = () => { ins.manual = !ins.manual; renderInscricoes(); if (ins.manual) $('#im-nome').focus(); };
  if (ins.manual) {
    $('#im-salvar').onclick = () => insSalvarManual(ev);
    if ($('#im-pago')) $('#im-pago').onchange = () => { const b = $('#im-forma-box'); if (b) b.classList.toggle('oculto', !$('#im-pago').checked); };
    const resumo = () => {
      const a = insNomes('im-adultos').length, c = insNomes('im-criancas').length, n = 1 + a + c;
      const v = eventoValor(ev.codigo, n);
      $('#im-resumo').textContent = `Total: ${n} ${n === 1 ? 'pessoa' : 'pessoas'} (${1 + a} ${a ? 'adultos' : 'adulto'}${c ? `, ${c} ${c === 1 ? 'criança' : 'crianças'}` : ''})${v ? ' · ' + reais(v) : ''}`;
    };
    ['im-adultos', 'im-criancas'].forEach((id) => ($('#' + id).oninput = resumo)); resumo();
  }
  if (typeof ofeLigar === 'function') ofeLigar(ev);
  $('#ins-imprimir').onclick = () => insImprimir(ev);
  $('#ins-planilha').onclick = () => insPlanilha(ev);
  $('#ins-texto').onclick = () => {
    const txt = `*${ev.titulo}* · ${t.pessoas} pessoas (${t.adultos} adultos, ${t.criancas} crianças)\n\n` + ins.lista.map((i, k) => `${k + 1}. ${i.nome}${(i.acompanhantes || []).length ? ' + ' + i.acompanhantes.map((a) => a.nome + (a.crianca ? ' (criança)' : '')).join(', ') : ''} (${insPessoas(i)})`).join('\n') + (t.valor ? `\n\nValor previsto: ${reais(t.valor)}` : '');
    navigator.clipboard.writeText(txt).then(() => toast('Lista copiada.'), () => toast('Não foi possível copiar.'));
  };
  el.querySelectorAll('[data-comp]').forEach((card) => {
    const c = ins.comp.find((x) => x.id === card.dataset.comp);
    card.querySelector('[data-comp-ok]').onclick = () => insDarBaixa(c, card.querySelector('.comp-fam').value);
    card.querySelector('[data-comp-recusar]').onclick = async () => {
      if (!confirm(`Recusar o comprovante enviado por ${c.nome}? (por exemplo: valor errado ou comprovante repetido)`)) return;
      const r = await sb.from('comprovantes_evento').update({ situacao: 'recusado', conferido_em: new Date().toISOString() }).eq('id', c.id);
      if (r.error) return toast('Erro: ' + r.error.message);
      c.situacao = 'recusado'; renderInscricoes(); toast('Comprovante recusado.');
    };
  });
  el.querySelectorAll('[data-ins-filtro]').forEach((bt) => (bt.onclick = () => { ins.filtroPago = bt.dataset.insFiltro; renderInscricoes(); }));
  el.querySelectorAll('[data-ins]').forEach((card) => {
    const i = ins.lista.find((x) => x.id === card.dataset.ins);
    const pg = card.querySelector('[data-ins-pago]');
    if (pg) pg.onclick = async () => {
      if (i.pago && !confirm(`Desmarcar o pagamento de ${i.nome}?`)) return;
      if (!i.pago && insTemForma()) { ins.escolhendo = ins.escolhendo === i.id ? null : i.id; return renderInscricoes(); } // pergunta como pagou
      const campos = { pago: !i.pago, pago_em: i.pago ? null : new Date().toISOString() };
      if (i.pago && 'forma_pagamento' in i) campos.forma_pagamento = null;
      const { error } = await sb.from('inscricoes_evento').update(campos).eq('id', i.id);
      if (error) return toast(/pago/.test(error.message) ? 'Falta rodar o arquivo 2026-11-30-inscricoes-pago.sql no Supabase.' : 'Erro: ' + error.message);
      Object.assign(i, campos); renderInscricoes(); toast(campos.pago ? `✅ ${i.nome}: pagamento marcado.` : 'Pagamento desmarcado.');
    };
    card.querySelectorAll('[data-ins-forma]').forEach((b) => (b.onclick = async () => {
      const campos = { pago: true, pago_em: new Date().toISOString(), forma_pagamento: b.dataset.insForma };
      const { error } = await sb.from('inscricoes_evento').update(campos).eq('id', i.id);
      if (error) return toast('Erro: ' + error.message);
      ins.escolhendo = null; Object.assign(i, campos); renderInscricoes(); toast(`✅ ${i.nome}: pago (${formaPagamentoTexto(campos.forma_pagamento)}).`);
    }));
    const fcan = card.querySelector('[data-ins-forma-cancelar]');
    if (fcan) fcan.onclick = () => { ins.escolhendo = null; renderInscricoes(); };
    const fsv = card.querySelector('[data-ins-forma-salvar]');
    if (fsv) fsv.onclick = async () => {
      const campos = { forma_pagamento: card.querySelector('.ins-e-forma').value || null };
      const { error } = await sb.from('inscricoes_evento').update(campos).eq('id', i.id);
      if (error) return toast('Erro: ' + error.message);
      Object.assign(i, campos); renderInscricoes(); toast('Forma de pagamento salva.');
    };
    const ligar = (root) => root.querySelectorAll('[data-ins-ligar]').forEach((bt) => (bt.onclick = () => insLigarMembro(i, insMembros().find((m) => m.id === bt.dataset.insLigar))));
    ligar(card);
    const bm = card.querySelector('.ins-busca-membro');
    if (bm) bm.oninput = () => {
      const achados = insBuscaMembro(bm.value);
      const box = card.querySelector('.ins-chips');
      box.innerHTML = (bm.value.trim().length < 2 ? insSugestoes(i) : achados).map(insChip).join('') || '<span class="sub">Ninguém com esse nome no cadastro.</span>';
      ligar(box);
    };
    const st = card.querySelector('[data-ins-tel]');
    if (st) st.onclick = async () => {
      const tel = card.querySelector('.ins-tel').value.trim().slice(0, 20);
      if (tel && !telefoneWa(tel)) return toast('Número incompleto: coloque o DDD e o número (ex.: 41 99999-9999).');
      const { error } = await sb.from('inscricoes_evento').update({ telefone: tel }).eq('id', i.id);
      if (error) return toast('Erro: ' + error.message);
      i.telefone = tel; renderInscricoes(); toast(tel ? 'WhatsApp salvo.' : 'WhatsApp apagado.');
    };
    card.querySelector('[data-ins-mais]').onclick = () => { ins.aberto = ins.aberto === i.id ? null : i.id; renderInscricoes(); };
    if (card.querySelector('[data-ins-pessoas]')) insLigarPessoas(card, i);
    const sv = card.querySelector('[data-ins-salvar]');
    if (sv) sv.onclick = async () => {
      const campos = { observacoes: card.querySelector('.ins-obs').value.trim().slice(0, 500) };
      const { error } = await sb.from('inscricoes_evento').update(campos).eq('id', i.id);
      if (error) return toast('Erro: ' + error.message);
      Object.assign(i, campos); renderInscricoes(); toast('Anotação salva.');
    };
    const ex = card.querySelector('[data-ins-excluir]');
    if (ex) ex.onclick = async () => {
      if (!confirm(`Excluir a inscrição de ${i.nome} (${insPessoas(i)} ${insPessoas(i) === 1 ? 'pessoa' : 'pessoas'})? Não dá para desfazer.`)) return;
      const { error } = await sb.from('inscricoes_evento').delete().eq('id', i.id);
      if (error) return toast('Erro: ' + error.message);
      ins.lista = ins.lista.filter((x) => x.id !== i.id); ins.aberto = null; renderInscricoes(); toast('Inscrição excluída.');
    };
  });
}

// Inscrição feita pela equipe (pessoa que falou pessoalmente, sem usar o link). Vale mesmo com o prazo encerrado.
function insFormManual(mostraPago) {
  return `<div class="card" id="ins-manual-form">
    <div class="nome">Nova inscrição</div>
    <label>Nome de quem faz a inscrição *</label><input id="im-nome" maxlength="120" autocomplete="off">
    <label>WhatsApp (se souber)</label><input id="im-tel" inputmode="tel" maxlength="20" placeholder="(41) 9 9999-9999">
    <label>Adultos que vão junto</label><textarea id="im-adultos" style="min-height:60px" placeholder="Um nome por linha (ex.: esposa Maria)"></textarea>
    <label>Crianças que vão junto</label><textarea id="im-criancas" style="min-height:60px" placeholder="Um nome por linha"></textarea>
    <p class="dica" id="im-resumo" style="margin:4px 0 0"></p>
    ${mostraPago ? `<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="im-pago" style="width:auto"> Já pagou</label>
      ${insTemForma() ? `<div id="im-forma-box" class="oculto"><label>Forma de pagamento</label><select id="im-forma">${FORMAS_PAGAMENTO.map(([k, tx]) => `<option value="${k}">${tx}</option>`).join('')}</select></div>` : ''}` : ''}
    <label>Anotação da equipe</label><input id="im-obs" maxlength="400" placeholder="Opcional">
    <div class="acoes"><button class="btn btn-pri" id="im-salvar" style="width:100%">Salvar inscrição</button></div>
  </div>`;
}

const insNomes = (id) => ($('#' + id).value || '').split(/\n|,/).map((t) => t.trim()).filter(Boolean).map((t) => t.slice(0, 80));

async function insSalvarManual(ev) {
  const nome = $('#im-nome').value.trim().replace(/\s+/g, ' ');
  if (nome.length < 2) { toast('Escreva o nome.'); return $('#im-nome').focus(); }
  const acompanhantes = [...insNomes('im-adultos').map((n) => ({ nome: n, crianca: false })), ...insNomes('im-criancas').map((n) => ({ nome: n, crianca: true }))];
  if (acompanhantes.length > 20) return toast('No máximo 20 acompanhantes por inscrição.');
  const repetido = ins.lista.find((i) => insNorm(i.nome) === insNorm(nome));
  if (repetido && !confirm(`Já existe uma inscrição de ${repetido.nome}. Incluir mesmo assim?`)) return;
  const pago = !!($('#im-pago') && $('#im-pago').checked);
  const obs = $('#im-obs').value.trim();
  const linha = { evento: ev.codigo, nome: nome.slice(0, 120), telefone: $('#im-tel').value.trim().slice(0, 20), acompanhantes, observacoes: ('Incluída pela equipe' + (obs ? ' · ' + obs : '')).slice(0, 500) };
  if (pago) Object.assign(linha, { pago: true, pago_em: new Date().toISOString() });
  if (pago && $('#im-forma')) linha.forma_pagamento = $('#im-forma').value;
  const bt = $('#im-salvar'); bt.disabled = true; bt.textContent = 'Salvando…';
  const { data, error } = await sb.from('inscricoes_evento').insert(linha).select().single();
  if (error) { bt.disabled = false; bt.textContent = 'Salvar inscrição'; return toast('Não consegui salvar: ' + error.message); }
  ins.lista.push(data); ins.manual = false; ins.busca = ''; ins.filtroPago = 'todos';
  renderInscricoes();
  const n = insPessoas(data);
  toast(`✅ ${data.nome} incluído(a): ${n} ${n === 1 ? 'pessoa' : 'pessoas'}.`);
}

// Mensagem de cobrança pelo WhatsApp (grátis: abre o WhatsApp do celular com o texto pronto)
function insTextoCobranca(i) {
  const ev = (ins.eventos || []).find((e) => e.codigo === i.evento) || { titulo: 'evento', quando: '' };
  const n = insPessoas(i), valor = eventoValor(i.evento, n);
  const link = insLink(i.evento) + '&v=' + valor + '&nome=' + encodeURIComponent(i.nome) + '#comprovante';
  return `Olá, ${primeiroNome(i.nome)}! Paz do Senhor! 🙏\n\n`
    + `Sua inscrição no *${ev.titulo}*${ev.quando ? ` (${ev.quando})` : ''} está confirmada: ${n} ${n === 1 ? 'pessoa' : 'pessoas'}.\n\n`
    + `💰 Valor: *${reais(valor)}*\n`
    + `Pix da igreja (${PIX_IGREJA.tipo}): *${PIX_IGREJA.chaveMostrar}*\n${PIX_IGREJA.nome} · ${PIX_IGREJA.banco}\n\n`
    + `Ou copie o Pix copia e cola (já vai com o valor):\n${pixCopiaECola(valor)}\n\n`
    + `Depois de pagar, mande o comprovante por este link, é rapidinho:\n${link}\n\n`
    + `Se já pagou, desconsidere. Obrigado! ❤️\nMinistério Cristão Somos Um`;
}

// ---------- Ligar a inscrição ao cadastro de membros ----------
// Não precisa de coluna nova: ao ligar, o nome vira o nome completo do cadastro e o WhatsApp vem do cadastro.
const insMembros = () => (estado.membros || []);
function insMembroIgual(i) {
  const n = insNorm(i.nome);
  return insMembros().find((m) => insNorm(m.nome) === n) || null;
}
function insSugestoes(i) {
  const partes = insNorm(i.nome).replace(/\(.*?\)/g, ' ').split(' ').filter((t) => t.length > 1);
  if (!partes.length) return [];
  const acomp = (i.acompanhantes || []).map((a) => insNorm(a.nome).split(' ')[0]);
  const conj = (m) => { const c = m.conjuge_id && insMembros().find((x) => x.id === m.conjuge_id); return insNorm(c ? c.nome : m.conjuge_nome || '').split(' ')[0]; };
  return insMembros().map((m) => {
    const mp = insNorm(m.nome).split(' ');
    if (mp[0] !== partes[0] && !mp[0].startsWith(partes[0])) return null;
    let pts = mp[0] === partes[0] ? 2 : 1;
    pts += partes.slice(1).filter((t) => mp.includes(t)).length * 2;
    if (conj(m) && acomp.includes(conj(m))) pts += 3; // esposa/marido está entre os acompanhantes
    return { m, pts };
  }).filter(Boolean).sort((a, b) => b.pts - a.pts).slice(0, 4).map((x) => x.m);
}
function insBuscaMembro(txt) {
  const t = insNorm(txt); if (t.length < 2) return [];
  return insMembros().filter((m) => insNorm(m.nome).includes(t)).slice(0, 6);
}
const insChip = (m) => `<button type="button" class="btn btn-sec" data-ins-ligar="${m.id}" style="padding:7px 10px;font-size:13px;flex:none">${esc(m.nome)}${telefoneWa(m.telefone) ? ' 📱' : ''}</button>`;
function insBlocoCadastro(i) {
  if (!insMembros().length) return '';
  const igual = insMembroIgual(i);
  if (igual) {
    if (telefoneWa(i.telefone) || !telefoneWa(igual.telefone)) return '';
    return `<div style="margin-top:8px"><button type="button" class="btn btn-sec" data-ins-ligar="${igual.id}" style="width:100%">📲 Puxar o WhatsApp do cadastro</button></div>`;
  }
  const sug = insSugestoes(i);
  return `<div style="margin-top:8px;padding:8px;border:1px dashed var(--line,#ddd);border-radius:10px">
    <div class="sub" style="margin-bottom:6px">🔗 Quem é no cadastro de membros?</div>
    <div class="ins-chips" style="display:flex;flex-wrap:wrap;gap:6px">${sug.map(insChip).join('')}</div>
    <input class="ins-busca-membro" placeholder="Procurar outro nome no cadastro..." style="margin-top:6px">
  </div>`;
}

async function insLigarMembro(i, m) {
  const tel = telefoneWa(i.telefone) ? i.telefone : (m.telefone || '').slice(0, 20);
  const msg = insNorm(i.nome) === insNorm(m.nome)
    ? `Colocar o WhatsApp do cadastro (${m.telefone}) na inscrição de ${i.nome}?`
    : `Ligar "${i.nome}" ao cadastro de ${m.nome}?\n\nO nome na lista passa a ser "${m.nome}"${tel !== i.telefone ? ' e o WhatsApp vem do cadastro' : ''}.`;
  if (!confirm(msg)) return;
  const campos = { nome: m.nome.slice(0, 120), telefone: tel };
  const { error } = await sb.from('inscricoes_evento').update(campos).eq('id', i.id);
  if (error) return toast('Erro: ' + error.message);
  Object.assign(i, campos); renderInscricoes();
  toast(telefoneWa(tel) ? `✅ Ligado a ${m.nome}, com WhatsApp.` : `✅ Ligado a ${m.nome} (o cadastro não tem WhatsApp).`);
}

// Mudar quem vai junto depois de feita a inscrição (ex.: a família resolveu trazer mais gente). O valor é recalculado pela regra do evento.
const insLinhasNomes = (el) => (el.value || '').split(/\n|,/).map((t) => t.trim()).filter(Boolean).map((t) => t.slice(0, 80));
function insFormPessoas(i) {
  const acomp = i.acompanhantes || [];
  const nomes = (cr) => esc(acomp.filter((a) => !!a.crianca === cr).map((a) => a.nome).join('\n'));
  return `<div class="ins-pessoas" style="margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:10px">
    <div class="nome" style="font-size:15px">👨‍👩‍👧 Quem vai junto com ${esc(i.nome.split(' ')[0])}</div>
    <p class="dica" style="margin:4px 0 0">Um nome por linha. Não sabe o nome? Escreva "convidado".</p>
    <label>Adultos que vão junto</label><textarea class="ins-p-adultos" style="min-height:60px">${nomes(false)}</textarea>
    <label>Crianças que vão junto</label><textarea class="ins-p-criancas" style="min-height:60px">${nomes(true)}</textarea>
    <p class="dica ins-p-resumo" style="margin:6px 0 0;font-weight:600"></p>
    <div class="acoes"><button class="btn btn-pri" data-ins-pessoas style="width:100%">Salvar pessoas</button></div>
  </div>`;
}
function insLigarPessoas(card, i) {
  const ad = card.querySelector('.ins-p-adultos'), cr = card.querySelector('.ins-p-criancas'), rs = card.querySelector('.ins-p-resumo');
  const antes = insPessoas(i), vAntes = eventoValor(i.evento, antes);
  const novos = () => [...insLinhasNomes(ad).map((n) => ({ nome: n, crianca: false })), ...insLinhasNomes(cr).map((n) => ({ nome: n, crianca: true }))];
  const resumo = () => {
    const n = 1 + novos().length, v = eventoValor(i.evento, n);
    let t = `Total: ${n} ${n === 1 ? 'pessoa' : 'pessoas'}${v ? ' · ' + reais(v) : ''}`;
    if (n !== antes) t += ` (antes: ${antes}${vAntes ? ' · ' + reais(vAntes) : ''})`;
    if (i.pago && v && vAntes && v > vAntes) t += ` · falta pagar ${reais(v - vAntes)}`;
    rs.textContent = t;
  };
  ad.oninput = cr.oninput = resumo; resumo();
  card.querySelector('[data-ins-pessoas]').onclick = async () => {
    const acompanhantes = novos();
    if (acompanhantes.length > 20) return toast('No máximo 20 acompanhantes por inscrição.');
    const n = 1 + acompanhantes.length, v = eventoValor(i.evento, n);
    let manterPago = true;
    if (i.pago && v && vAntes && v > vAntes) manterPago = confirm(`O valor passa de ${reais(vAntes)} para ${reais(v)} (diferença de ${reais(v - vAntes)}).\n\nOK = já pagou a diferença (continua como pago)\nCancelar = ainda falta pagar (fica como não pago)`);
    const campos = { acompanhantes };
    if (!manterPago) Object.assign(campos, { pago: false, pago_em: null }, 'forma_pagamento' in i ? { forma_pagamento: null } : {});
    const { error } = await sb.from('inscricoes_evento').update(campos).eq('id', i.id);
    if (error) return toast('Não consegui salvar: ' + error.message);
    Object.assign(i, campos); renderInscricoes();
    toast(`✅ ${i.nome}: agora ${n} ${n === 1 ? 'pessoa' : 'pessoas'}${v ? ' · ' + reais(v) : ''}.`);
  };
}

function insCard(i, num, porTel) {
  const tel = telefoneWa(i.telefone);
  const acomp = i.acompanhantes || [];
  const n = insPessoas(i);
  const aberto = ins.aberto === i.id;
  const cobrar = 'pago' in i && !i.pago && !!eventoValor(i.evento, n);
  return `<div class="card" data-ins="${i.id}">
    <div class="nome">${num}. ${esc(i.nome)} <span class="sub" style="font-weight:400">· ${n} ${n === 1 ? 'pessoa' : 'pessoas'}${eventoValor(i.evento, n) ? ' · ' + reais(eventoValor(i.evento, n)) : ''}</span></div>
    ${i.pago ? `<div style="margin:6px 0"><span class="tag" style="background:var(--green-soft);color:var(--green)">✅ Pago${i.pago_em ? ' em ' + new Date(i.pago_em).toLocaleDateString('pt-BR', { ...insTz, day: '2-digit', month: '2-digit' }) : ''}${i.forma_pagamento ? ' · ' + formaPagamentoTexto(i.forma_pagamento) : ''}</span>${'forma_pagamento' in i && !i.forma_pagamento ? ' <span class="tag">❓ forma de pagamento</span>' : ''}</div>` : ''}
    ${(ins.comp || []).filter((c) => c.inscricao_id === i.id && c.situacao !== 'recusado' && ins.compUrl[c.arquivo]).map((c) => `<div style="margin:4px 0"><a href="${ins.compUrl[c.arquivo]}" target="_blank" rel="noopener">📎 Ver comprovante${c.situacao === 'novo' ? ' (a conferir)' : ''}</a></div>`).join('')}
    ${tel && porTel[tel] > 1 ? '<div style="margin:6px 0"><span class="tag">⚠️ mesmo telefone em outra inscrição</span></div>' : ''}
    ${acomp.length ? `<div class="sub" style="margin-top:4px">+ ${acomp.map((a) => esc(a.nome) + (a.crianca ? ' <i>(criança)</i>' : '')).join(', ')}</div>` : ''}
    <div class="sub" style="margin-top:4px">${[esc(i.telefone), 'inscrito em ' + new Date(i.criado_em).toLocaleDateString('pt-BR', { ...insTz, day: '2-digit', month: '2-digit' })].filter(Boolean).join(' · ')}</div>
    ${i.observacoes ? `<div class="sub" style="margin-top:4px">📝 ${esc(i.observacoes)}</div>` : ''}
    ${insBlocoCadastro(i)}
    ${cobrar && !tel ? `<div style="margin-top:8px"><span class="tag">📵 Sem WhatsApp: coloque o número para poder cobrar</span>
      <div style="display:flex;gap:6px;margin-top:6px"><input class="ins-tel" inputmode="tel" maxlength="20" placeholder="(41) 9 9999-9999" style="flex:1;min-width:0"><button class="btn btn-sec" data-ins-tel style="flex:none">Salvar</button></div></div>` : ''}
    <div class="acoes" style="margin-top:10px">
      ${'pago' in i && EVENTOS_VALORES[i.evento] ? `<button class="btn ${i.pago ? 'btn-sec' : 'btn-pri'}" data-ins-pago>${i.pago ? 'Desmarcar pago' : '💰 Marcar como pago'}</button>` : ''}
      ${cobrar && tel ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(insTextoCobranca(i))}">💬 Cobrar no WhatsApp</a>` : tel ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${tel}">WhatsApp</a>` : ''}
      <button class="btn btn-sec" data-ins-mais>${aberto ? 'Fechar' : 'Mais'}</button>
    </div>
    ${ins.escolhendo === i.id ? escolhaFormaHtml(`Como ${esc(primeiroNome(i.nome))} pagou${eventoValor(i.evento, n) ? ' ' + reais(eventoValor(i.evento, n)) : ''}?`, 'data-ins-forma', 'data-ins-forma-cancelar') : ''}
    ${aberto ? `${i.pago && 'forma_pagamento' in i ? `<label>Forma de pagamento</label><div style="display:flex;gap:6px">${selectFormaHtml('ins-e-forma', i.forma_pagamento)}<button class="btn btn-sec" data-ins-forma-salvar style="flex:none">Salvar</button></div>` : ''}${tel || !cobrar ? `<label>WhatsApp</label><div style="display:flex;gap:6px"><input class="ins-tel" inputmode="tel" maxlength="20" value="${esc(i.telefone)}" style="flex:1;min-width:0"><button class="btn btn-sec" data-ins-tel style="flex:none">Salvar</button></div>` : ''}
      ${insFormPessoas(i)}
      <label>Anotação da equipe</label><textarea class="ins-obs" style="min-height:60px" maxlength="500">${esc(i.observacoes)}</textarea>
      <div class="acoes"><button class="btn btn-sec" data-ins-salvar>Salvar anotação</button><button class="btn btn-perigo" data-ins-excluir>Excluir inscrição</button></div>` : ''}
  </div>`;
}

function insFormEvento(ev) {
  const novo = !ev;
  return `<div class="card">
    <div class="nome">${novo ? 'Novo evento com inscrição' : 'Editar evento'}</div>
    <div class="grade">
      <div class="inteiro"><label for="ie-titulo">Nome do evento *</label><input id="ie-titulo" maxlength="120" value="${esc(ev?.titulo || '')}" placeholder="Ex.: Retiro de Jovens 2027"></div>
      <div class="inteiro"><label for="ie-quando">Data e horário (como vai aparecer)</label><input id="ie-quando" maxlength="200" value="${esc(ev?.quando || '')}" placeholder="Ex.: Sábado, 20 de março, às 19h"></div>
      <div class="inteiro"><label for="ie-local">Local</label><input id="ie-local" maxlength="200" value="${esc(ev?.local || '')}" placeholder="Ex.: Salão da igreja"></div>
      <div class="inteiro"><label for="ie-desc">Recado na página</label><textarea id="ie-desc" maxlength="1000" style="min-height:60px">${esc(ev?.descricao || '')}</textarea></div>
      <div><label for="ie-data">Dia do evento</label><input id="ie-data" type="date" value="${esc(ev?.data_evento || '')}"></div>
      <div><label for="ie-prazo">Inscrições até o dia *</label><input id="ie-prazo" type="date" value="${ev ? insPrazoDia(ev.prazo) : ''}"></div>
      <div><label for="ie-ativo">Situação</label><select id="ie-ativo"><option value="1" ${!ev || ev.ativo ? 'selected' : ''}>Aberta</option><option value="0" ${ev && !ev.ativo ? 'selected' : ''}>Fechada agora</option></select></div>
    </div>
    <div class="acoes">
      <button class="btn btn-pri" id="ie-salvar">Salvar</button>
      ${ins.eventos.length ? '<button class="btn btn-sec" id="ie-cancelar">Cancelar</button>' : ''}
    </div>
  </div>`;
}

function insLigarForm(ev) {
  const c = $('#ie-cancelar');
  if (c) c.onclick = () => { ins.editando = false; renderInscricoes(); };
  $('#ie-salvar').onclick = async () => {
    const v = (id) => $('#' + id).value.trim();
    if (v('ie-titulo').length < 3) return toast('Escreva o nome do evento.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v('ie-prazo'))) return toast('Escolha até que dia vão as inscrições.');
    // até o fim do dia escolhido, no horário de Brasília
    const d = new Date(v('ie-prazo') + 'T00:00:00-03:00'); d.setUTCDate(d.getUTCDate() + 1);
    const campos = { titulo: v('ie-titulo'), quando: v('ie-quando'), local: v('ie-local'), descricao: v('ie-desc'), prazo: d.toISOString(), ativo: v('ie-ativo') === '1' };
    // Dia do evento: depois dele, o evento some da Minha Somos Um à meia-noite
    if (/^\d{4}-\d{2}-\d{2}$/.test(v('ie-data'))) campos.data_evento = v('ie-data');
    else if (ev?.data_evento) campos.data_evento = null;
    let r;
    if (ev) r = await sb.from('eventos_inscricao').update(campos).eq('codigo', ev.codigo);
    else {
      const base = campos.titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'evento';
      campos.codigo = ins.eventos.some((e) => e.codigo === base) ? base.slice(0, 25) + '-' + Math.random().toString(36).slice(2, 6) : base.padEnd(3, '0');
      r = await sb.from('eventos_inscricao').insert(campos);
    }
    if (r.error) return toast('Erro: ' + r.error.message);
    ins.editando = false; if (!ev) ins.atual = campos.codigo;
    toast(ev ? 'Evento salvo.' : 'Evento criado. Agora é só mandar o link.');
    insCarregar();
  };
}

function insLinhas() {
  return ins.lista.map((i, k) => ({ num: k + 1, nome: i.nome, telefone: i.telefone, acomp: (i.acompanhantes || []).map((a) => a.nome + (a.crianca ? ' (criança)' : '')).join(', '), pessoas: insPessoas(i), valor: eventoValor(i.evento, insPessoas(i)), criancas: insCriancas(i), pago: !!i.pago, forma: i.forma_pagamento ? formaPagamentoTexto(i.forma_pagamento).replace(/^\S+ /, '') : '', obs: i.observacoes || '' }));
}

function insImprimir(ev) {
  const t = insTotais(ins.lista);
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=820"><title>${esc(ev.titulo)} - inscritos</title>
    <style>body{font-family:system-ui,sans-serif;margin:24px;color:#111}h1{font-size:20px;margin:0}p{margin:4px 0 14px;color:#444}
    table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #bbb;padding:6px 8px;text-align:left;vertical-align:top}th{background:#eee}
    td.n{text-align:center;width:1%;white-space:nowrap}.ok{width:28px}@media print{button,.botoes{display:none}}</style></head><body>
    <h1>${esc(ev.titulo)}</h1><p>${esc(ev.quando)}${ev.local ? ' · ' + esc(ev.local) : ''}<br><b>${t.pessoas} pessoas</b> (${t.adultos} adultos, ${t.criancas} crianças) em ${t.inscricoes} inscrições${t.valor ? ' · valor previsto ' + reais(t.valor) + ' · recebido ' + reais(t.recebido) + ' · falta ' + reais(t.falta) : ''}</p>
    <div class="botoes"><button onclick="voltar()" style="padding:12px 20px;margin:0 8px 12px 0;font-size:16px;font-weight:600;background:#c4161c;color:#fff;border:0;border-radius:10px">← Voltar ao app</button><button onclick="print()" style="padding:12px 20px;margin-bottom:12px;font-size:16px">Imprimir</button></div>
    <table><thead><tr><th>#</th><th>Nome</th><th>Acompanhantes</th><th>Pessoas</th>${t.valor ? '<th>Valor</th>' : ''}<th>Telefone</th><th>Pago</th></tr></thead><tbody>
    ${insLinhas().map((l) => `<tr><td class="n">${l.num}</td><td>${esc(l.nome)}${l.obs ? `<br><small>${esc(l.obs)}</small>` : ''}</td><td>${esc(l.acomp)}</td><td class="n">${l.pessoas}</td>${t.valor ? `<td style="white-space:nowrap">${l.valor ? reais(l.valor) : ''}</td>` : ''}<td style="white-space:nowrap">${esc(l.telefone)}</td><td class="n">${l.pago ? '✅' + (l.forma ? ' ' + esc(l.forma) : '') : ''}</td></tr>`).join('')}
    </tbody></table><script>function voltar(){try{window.close()}catch(e){}setTimeout(()=>{location.href=${JSON.stringify(location.origin + '/#inscricoes')}},300)}setTimeout(()=>print(),400)<\/script></body></html>`;
  const w = window.open('', '_blank');
  if (!w) return toast('Libere as janelas (pop-up) para imprimir.');
  w.document.write(html); w.document.close();
}

function insPlanilha(ev) {
  const cel = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const linhas = [['#', 'Nome', 'Telefone', 'Acompanhantes', 'Total de pessoas', 'Crianças', 'Valor (R$)', 'Pago', 'Forma de pagamento', 'Anotação'].map(cel).join(';'),
    ...insLinhas().map((l) => [l.num, l.nome, l.telefone, l.acomp, l.pessoas, l.criancas, l.valor ? l.valor.toFixed(2).replace('.', ',') : '', l.pago ? 'sim' : 'não', l.forma, l.obs].map(cel).join(';'))];
  const blob = new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `inscritos-${ev.codigo}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
