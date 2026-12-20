// 20/12/2026 · Enquetes e votação.
// Painel → "📊 Enquetes": a secretaria cria a pergunta (2 a 8 opções), vê a contagem e encerra.
// Minha Somos Um → "📊 Vote": cada membro vota uma vez (pode trocar enquanto estiver aberta). Voto secreto.
// SQL 2026-12-20-enquetes.sql (enquetes, enquete_votos, minha_enquetes, minha_votar, enquete_resultados).

const enqBarras = (opcoes, r, meu) => {
  const tot = r?.total || 0;
  return opcoes.map((o, i) => { const n = r?.votos?.[i] || 0, pct = tot ? Math.round((n / tot) * 100) : 0;
    return `<div class="eq-res"><div class="eq-rot">${i === meu ? '✓ ' : ''}${esc(o)} <span>${n} (${pct}%)</span></div><div class="eq-barra"><span style="width:${pct}%"></span></div></div>`; }).join('')
    + `<div class="sub">${tot} ${tot === 1 ? 'voto' : 'votos'}</div>`;
};

// ---------- Minha Somos Um ----------
async function minhaEnquetes() {
  if (typeof id === 'undefined' || !id || !document.getElementById('enquetes')) return;
  const { data, error } = await sb.rpc('minha_enquetes', { p_token: id });
  if (error || !Array.isArray(data) || !data.length) return;
  document.getElementById('bloco-enquetes').hidden = false;
  document.getElementById('enquetes').innerHTML = data.map((e) => `<div class="card eq-card" data-eq="${e.id}">
      <b class="eq-perg">${esc(e.pergunta)}</b>${e.fim ? `<div class="sub">Até ${e.fim.slice(8, 10)}/${e.fim.slice(5, 7)}</div>` : ''}
      <div class="eq-corpo">${eqCorpoMinha(e)}</div></div>`).join('');
  window.__enquetes = Object.fromEntries(data.map((e) => [e.id, e]));
}
function eqCorpoMinha(e) {
  if (e.meu_voto != null && !e.trocar) {
    return `${e.resultado ? enqBarras(e.opcoes, e.resultado, e.meu_voto) : `<div class="feito">✓ Seu voto: ${esc(e.opcoes[e.meu_voto])}</div>`}
      <button type="button" class="le-desfazer" data-eq-trocar="${e.id}">Mudar meu voto</button>`;
  }
  return `<div class="eq-ops">${e.opcoes.map((o, i) => `<button type="button" class="dn-chip${i === e.meu_voto ? ' on' : ''}" data-eq-votar="${e.id}" data-op="${i}">${esc(o)}</button>`).join('')}</div>
    <p class="sub" style="margin:6px 0 0">🔒 Voto secreto: a liderança vê só a contagem.</p>`;
}
document.addEventListener('click', async (ev) => {
  const t = ev.target.closest('[data-eq-trocar]');
  if (t) { const e = window.__enquetes[t.dataset.eqTrocar]; e.trocar = true; t.closest('.eq-card').querySelector('.eq-corpo').innerHTML = eqCorpoMinha(e); return; }
  const b = ev.target.closest('[data-eq-votar]');
  if (!b || typeof id === 'undefined') return;
  const e = window.__enquetes[b.dataset.eqVotar];
  b.closest('.eq-ops').querySelectorAll('button').forEach((x) => (x.disabled = true));
  const { data, error } = await sb.rpc('minha_votar', { p_token: id, p_enquete: e.id, p_opcao: +b.dataset.op });
  if (error || !data?.ok) {
    mnToast(data?.erro === 'encerrada' ? 'Esta votação já foi encerrada.' : data?.erro === 'so_membros' ? 'Esta votação é só para membros.' : 'Não consegui registrar. Tente de novo.');
    return minhaEnquetes();
  }
  Object.assign(e, { meu_voto: +b.dataset.op, resultado: data.resultado, trocar: false });
  b.closest('.eq-card').querySelector('.eq-corpo').innerHTML = eqCorpoMinha(e);
  mnToast('Voto registrado. Obrigado! 🙌');
});

// ---------- App da secretaria: Painel → Enquetes ----------
const eq = { lista: null, res: {}, erro: false };
async function eqCarregar() {
  const [l, r] = await Promise.all([sb.from('enquetes').select('*').order('criado_em', { ascending: false }).limit(20), sb.rpc('enquete_resultados')]);
  eq.erro = !!l.error; eq.lista = l.data || []; eq.res = r.data || {};
  if (estado.aba === 'painel') renderPainel();
}
function htmlEnquetes() {
  if (estado.souMidia) return '';
  if (eq.lista === null) { eq.lista = []; eqCarregar(); }
  const hj = new Date().toLocaleDateString('en-CA');
  const aberta = (e) => e.ativo && (!e.fim || e.fim >= hj);
  return `<h2>📊 Enquetes e votação</h2>
    ${eq.erro ? '<div class="aviso">Para usar as enquetes, falta rodar o SQL 2026-12-20-enquetes.sql no Supabase.</div>' : ''}
    <p class="dica">Os membros votam na <b>Minha Somos Um</b>, um voto por pessoa. O voto é secreto: aqui aparece só a contagem.</p>
    <div class="barra"><button class="btn btn-pri" id="eq-novo">+ Nova enquete</button></div><div id="eq-form"></div>
    ${eq.lista.map((e) => `<div class="card"><div class="nome">${esc(e.pergunta)}</div>
      <div class="sub">${aberta(e) ? '🟢 Aberta' : '⚪ Encerrada'}${e.fim ? ` · até ${e.fim.slice(8, 10)}/${e.fim.slice(5, 7)}` : ''} · ${e.so_membros ? 'só membros' : 'todos com link'}</div>
      ${enqBarras(e.opcoes, eq.res[e.id])}
      ${aberta(e) ? `<div class="acoes"><button class="btn btn-sec" data-eq-encerrar="${e.id}">Encerrar votação</button></div>` : ''}</div>`).join('')}`;
}
function eqForm() {
  $('#eq-form').innerHTML = `<div class="card" style="border-color:var(--red)">
    <label for="eq-perg">Pergunta</label><input id="eq-perg" maxlength="200" placeholder="Ex.: Qual o melhor horário para o culto de quarta?">
    <label for="eq-ops">Opções (uma por linha, de 2 a 8)</label><textarea id="eq-ops" rows="4" placeholder="19h30\n20h"></textarea>
    <div class="grade"><div><label for="eq-fim">Votação até (opcional)</label><input id="eq-fim" type="date" min="${new Date().toLocaleDateString('en-CA')}"></div>
      <div><label for="eq-quem">Quem vota</label><select id="eq-quem"><option value="1">Só membros (12 anos ou mais)</option><option value="0">Todos que têm o link</option></select></div></div>
    <label class="check"><input type="checkbox" id="eq-mostrar" checked> Mostrar o resultado para quem já votou</label>
    <div class="acoes"><button class="btn btn-pri" id="eq-salvar">Publicar enquete</button><button class="btn btn-sec" id="eq-cancelar">Cancelar</button></div></div>`;
  $('#eq-perg').focus();
}
async function eqSalvar() {
  const opcoes = [...new Set($('#eq-ops').value.split('\n').map((x) => x.trim()).filter(Boolean))];
  const reg = { pergunta: $('#eq-perg').value.trim(), opcoes, fim: $('#eq-fim').value || null, so_membros: $('#eq-quem').value === '1', mostrar_resultado: $('#eq-mostrar').checked };
  if (reg.pergunta.length < 3) return toast('Escreva a pergunta.');
  if (opcoes.length < 2 || opcoes.length > 8) return toast('Coloque de 2 a 8 opções, uma por linha.');
  $('#eq-salvar').disabled = true;
  const { error } = await sb.from('enquetes').insert(reg);
  if (error) { $('#eq-salvar').disabled = false; return toast(/enquetes/.test(error.message) ? 'Falta rodar o SQL 2026-12-20-enquetes.sql no Supabase.' : 'Erro: ' + error.message); }
  toast('Enquete publicada na Minha Somos Um. 📊');
  eqCarregar();
}
document.addEventListener('click', async (ev) => {
  if (ev.target.closest('#eq-novo')) return eqForm();
  if (ev.target.closest('#eq-salvar')) return eqSalvar();
  if (ev.target.closest('#eq-cancelar')) { $('#eq-form').innerHTML = ''; return; }
  const en = ev.target.closest('[data-eq-encerrar]');
  if (en) {
    if (!confirm('Encerrar esta votação? Ninguém mais poderá votar.')) return;
    const { error } = await sb.from('enquetes').update({ ativo: false }).eq('id', en.dataset.eqEncerrar);
    if (error) return toast('Erro: ' + error.message);
    toast('Votação encerrada.');
    eqCarregar();
  }
});
