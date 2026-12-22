// 20/12/2026 · Cuidado pastoral + linha do tempo da pessoa (ficha do membro → "🕊️ Cuidado e linha do tempo").
// Junta, numa lista só, tudo o que o banco já sabe da pessoa (ecossistema): cadastro, primeira visita, aceitou Jesus,
// discipulado, batismo, casamento, certificados, presenças, escalas servidas, inscrições, pedidos "Quero...",
// pedidos de oração (só a data, nunca o texto), contatos do "Sentimos falta" e os cuidados registrados aqui.
// Cuidados ficam na tabela cuidados (SQL 2026-12-20-cuidado.sql). Só a equipe logada vê.
// Usa do index.html: estado, sb, $, esc, toast, primeiroNome, telefoneWa.

const CD_TIPOS = { ligacao: '📞 Ligação', visita: '🏠 Visita', conversa: '🤝 Conversa', oracao: '🙏 Oração juntos', whatsapp: '💬 WhatsApp', outro: '📝 Outro' };
const CD_RECADOS = { batismo: 'Pediu o batismo', discipulado: 'Quer fazer o discipulado', servir: 'Quer servir', celula: 'Quer participar de uma célula',
  apresentacao: 'Quer apresentar o filho', conversa: 'Pediu conversa com o pastor', visita: 'Pediu uma visita', testemunho: 'Contou um testemunho', acesso: 'Pediu acesso ao app' };
const CD_FUNCOES = { abertura: 'Abertura', recepcao: 'Recepção', apoio_recepcao: 'Apoio Recepção', oferta: 'Oferta', palco: 'Apoio de Palco', geral: 'Apoio Geral',
  estac: 'Estacionamento', encerramento: 'Encerramento', leitura: 'Leitura do Texto', oracao: 'Oração Elementos', distribuicao: 'Distribuição' };
const cd = { membro: null, itens: null, semSql: false, mostrar: 15 };
const cdHoje = () => new Date().toLocaleDateString('en-CA');
const cdData = (iso) => { const s = String(iso || '').slice(0, 10); return s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : ''; };
const cdNorm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const cdTel8 = (t) => { const d = String(t || '').replace(/\D/g, ''); return d.length >= 8 ? d.slice(-8) : null; };

// Cartão que entra na ficha (abrirForm). A lista só carrega quando a pessoa toca no botão.
function htmlCuidado(m) {
  if (!m?.id || estado.souMidia) return '';
  return `<div class="card" id="cd-bloco" data-cd-membro="${m.id}">
    <div class="nome">🕊️ Cuidado e linha do tempo</div>
    <div class="sub">Tudo o que a igreja viveu com ${esc(primeiroNome(m.nome))}, e os cuidados da liderança.</div>
    <div class="acoes"><button class="btn btn-sec" data-cd-abrir="${m.id}">Ver a linha do tempo</button><button class="btn btn-pri" data-cd-novo="${m.id}">+ Registrar cuidado</button></div>
    <div id="cd-form"></div><div id="cd-lista"></div></div>`;
}

async function cdCarregar(id) {
  const m = estado.membros.find((x) => x.id === id);
  if (!m) return;
  cd.membro = m; cd.mostrar = 15;
  $('#cd-lista').innerHTML = '<div class="vazio">Carregando…</div>';
  const tel8 = cdTel8(m.telefone);
  const [cuid, aus, pres, ativ, cult, vol, insc, rec, cert, ora, evs, ajd] = await Promise.all([
    sb.from('cuidados').select('*').eq('membro_id', id),
    sb.from('ausencias_contatos').select('*').eq('membro_id', id),
    sb.from('presencas').select('data, atividade_id').eq('membro_id', id).order('data', { ascending: false }).limit(200),
    sb.from('atividades').select('id, nome'),
    sb.from('cultos').select('id, data'),
    sb.from('voluntarios').select('id, data'),
    tel8 ? sb.from('inscricoes_evento').select('evento, criado_em, telefone') : Promise.resolve({ data: [] }),
    sb.from('minha_recados').select('tipo, criado_em, situacao').eq('membro_id', id),
    sb.from('certificados').select('tipo, data, criado_em').eq('membro_id', id),
    tel8 ? sb.from('pedidos_oracao').select('criado_em, telefone, situacao') : Promise.resolve({ data: [] }),
    sb.from('eventos_inscricao').select('codigo, titulo'),
    sb.from('ajudas').select('tipo, quantidade, entregue_em, entregue_por, descricao').eq('membro_id', id),
  ]);
  const nomeEvento = Object.fromEntries((evs.data || []).map((e) => [e.codigo, e.titulo]));
  cd.semSql = !!cuid.error;
  const it = [];
  const add = (data, ico, texto, extra = {}) => { if (data) it.push({ data: String(data).slice(0, 10), ico, texto, ...extra }); };

  // Do cadastro
  add(m.criado_em, '📝', 'Cadastro no app da igreja');
  // Pode ser só o ano ou mês e ano: completa para ordenar, mas mostra só o que a pessoa informou
  if (m.frequenta_desde) add((m.frequenta_desde + '-01-01').slice(0, 10), '⛪', 'Começou a frequentar a igreja', { quando: freqTexto(m.frequenta_desde) });
  add(m.aceitou_jesus, '✝️', 'Aceitou Jesus');
  add(m.discipulado_inicio, '📘', 'Começou o discipulado');
  add(m.discipulado_fim, '🎓', 'Concluiu o discipulado');
  add(m.data_batismo, '💧', 'Batismo nas águas');
  if (m.casamento) add(m.casamento, '💍', 'Casamento');
  for (const v of estado.visitantes.filter((x) => x.membro_id === id)) {
    add(v.primeira_visita, '👋', 'Primeira visita à igreja');
    add(v.aceitou_jesus, '✝️', 'Aceitou Jesus (como visitante)');
  }
  for (const c of cert.data || []) add(c.data || c.criado_em, '📜', c.tipo === 'batismo' ? 'Certificado de batismo' : 'Apresentação ao Senhor');

  // Presenças: agrupa por mês para não encher a lista
  const nomeAtiv = Object.fromEntries((ativ.data || []).map((a) => [a.id, a.nome]));
  const porMes = {};
  for (const p of pres.data || []) { const k = p.data.slice(0, 7); (porMes[k] = porMes[k] || []).push(p); }
  for (const [k, l] of Object.entries(porMes)) {
    const nomes = [...new Set(l.map((p) => nomeAtiv[p.atividade_id] || 'Culto'))].slice(0, 2).join(', ');
    add(l[0].data, '⛪', `${l.length} ${l.length === 1 ? 'presença' : 'presenças'} no mês (${nomes})`, { mes: k });
  }

  // Escalas que serviu (pelo nome e apelidos do voluntário ligado a este cadastro)
  const v = (vol.data || []).map((x) => x.data).find((d) => d?.membro_id === id);
  if (v) {
    const nomes = new Set([v.nome, ...(v.apelidos || [])].map(cdNorm));
    const hj = cdHoje();
    for (const c of cult.data || []) {
      const d = c.data || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '') || d.date > hj) continue;
      const f = Object.entries(d.assign || {}).filter(([, ns]) => Array.isArray(ns) && ns.some((n) => nomes.has(cdNorm(n)))).map(([k]) => CD_FUNCOES[k] || k);
      if (f.length) add(d.date, '🙌', `Serviu: ${f.join(' e ')} (${d.nome || 'Culto'})`);
    }
  }
  for (const i of (insc.data || []).filter((x) => cdTel8(x.telefone) === tel8)) add(i.criado_em, '🎟️', `Inscrição: ${nomeEvento[i.evento] || i.evento}`);
  for (const r of rec.data || []) add(r.criado_em, '💌', `${CD_RECADOS[r.tipo] || r.tipo} (pela Minha Somos Um)`);
  for (const o of (ora.data || []).filter((x) => cdTel8(x.telefone) === tel8)) add(o.criado_em, '🙏', `Pedido de oração${o.situacao === 'respondido' ? ' (Deus respondeu!)' : ''}`);
  for (const a of aus.data || []) if (a.canal !== 'pulado') add(a.feito_em, '💛', `"Sentimos falta": contato ${a.canal === 'pessoalmente' ? 'pessoalmente' : 'pelo WhatsApp'}`, { por: a.feito_por, nota: a.nota });
  for (const a of ajd.data || []) add(a.entregue_em, '🤲', `Recebeu ajuda: ${(typeof AJ_TIPOS !== 'undefined' && AJ_TIPOS[a.tipo] ? AJ_TIPOS[a.tipo].split(' ').slice(1).join(' ') : a.tipo)}${a.quantidade > 1 ? ` (${a.quantidade})` : ''}`, { por: a.entregue_por, nota: a.descricao });
  for (const c of cuid.data || []) add(c.feito_em, (CD_TIPOS[c.tipo] || '📝').split(' ')[0], `Cuidado: ${(CD_TIPOS[c.tipo] || c.tipo).split(' ').slice(1).join(' ')}`, { por: c.feito_por, nota: c.nota, cuidado: c.id });

  cd.itens = it.sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  cdPintar();
}

function cdPintar() {
  const el = $('#cd-lista');
  if (!el || !cd.itens) return;
  const ultimo = cd.itens.find((x) => x.cuidado || x.texto.startsWith('"Sentimos'));
  const ultPres = cd.itens.find((x) => x.mes);
  const dias = (iso) => Math.round((new Date(cdHoje()) - new Date(iso)) / 864e5);
  el.innerHTML = `${cd.semSql ? '<div class="aviso">Para registrar cuidados, falta rodar o SQL 2026-12-20-cuidado.sql no Supabase. A linha do tempo já funciona.</div>' : ''}
    <div class="sub" style="margin:8px 0">${ultimo ? `Último cuidado: <b>${cdData(ultimo.data)}</b> (há ${dias(ultimo.data)} dias)` : 'Nenhum cuidado registrado ainda.'}
      ${ultPres ? ` · Última presença: <b>${cdData(ultPres.data)}</b>` : ''}</div>
    ${cd.itens.length ? `<ul class="cd-linha">${cd.itens.slice(0, cd.mostrar).map((x) => `<li><span class="cd-ico">${x.ico}</span><div><div>${esc(x.texto)}</div>
      <div class="sub">${x.quando || cdData(x.data)}${x.por ? ` · ${esc(x.por.split('@')[0])}` : ''}</div>${x.nota ? `<div class="cd-nota">${esc(x.nota)}</div>` : ''}</div></li>`).join('')}</ul>
      ${cd.itens.length > cd.mostrar ? `<button class="btn btn-sec" data-cd-mais>Ver mais (${cd.itens.length - cd.mostrar})</button>` : ''}` : '<div class="vazio">Ainda não há nada registrado.</div>'}`;
}

function cdForm(id) {
  $('#cd-form').innerHTML = `<div class="card" style="border-color:var(--red);margin-top:10px">
    <label for="cd-tipo">Que cuidado foi feito?</label><select id="cd-tipo">${Object.entries(CD_TIPOS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
    <label for="cd-data">Quando</label><input id="cd-data" type="date" value="${cdHoje()}" max="${cdHoje()}">
    <label for="cd-nota">Anotação (opcional, só a equipe vê)</label><textarea id="cd-nota" rows="3" maxlength="1000" placeholder="Ex.: está bem, pediu oração pelo emprego"></textarea>
    <div class="acoes"><button class="btn btn-pri" id="cd-salvar" data-cd-membro="${id}">Salvar cuidado</button><button class="btn btn-sec" id="cd-cancelar">Cancelar</button></div></div>`;
  // O que se escreve aqui não conta como "alteração do cadastro" (não pergunta "Sair sem salvar?")
  $('#cd-form').oninput = $('#cd-form').onchange = (e) => e.stopPropagation();
  $('#cd-tipo').focus();
}

async function cdSalvar(id) {
  const b = $('#cd-salvar');
  const reg = { membro_id: id, tipo: $('#cd-tipo').value, feito_em: $('#cd-data').value || cdHoje(), nota: $('#cd-nota').value.trim() };
  if (reg.feito_em > cdHoje()) return toast('A data não pode ser no futuro.');
  b.disabled = true; b.textContent = 'Salvando…';
  const { error } = await sb.from('cuidados').insert(reg);
  if (error) { b.disabled = false; b.textContent = 'Salvar cuidado'; return toast(/cuidados/.test(error.message) ? 'Falta rodar o SQL 2026-12-20-cuidado.sql no Supabase.' : 'Erro: ' + error.message); }
  $('#cd-form').innerHTML = '';
  toast('Cuidado registrado. 🕊️');
  cdCarregar(id);
}

document.addEventListener('click', (e) => {
  const ab = e.target.closest('[data-cd-abrir]');
  if (ab) { ab.remove(); return cdCarregar(ab.dataset.cdAbrir); }
  const nv = e.target.closest('[data-cd-novo]');
  if (nv) return cdForm(nv.dataset.cdNovo);
  if (e.target.closest('#cd-salvar')) return cdSalvar(e.target.closest('#cd-salvar').dataset.cdMembro);
  if (e.target.closest('#cd-cancelar')) { $('#cd-form').innerHTML = ''; return; }
  if (e.target.closest('[data-cd-mais]')) { cd.mostrar += 30; cdPintar(); }
});
