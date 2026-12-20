// Aba Células: todas as células da igreja num lugar só (pedido do Anderson, 20/12/2026).
// Reaproveita o que já existe: as células são as "atividades" do tipo célula (mesmas da Presença),
// as pessoas vêm de celula_membros (ligadas ao cadastro de membros) e os relatórios do líder de celula_relatorios.
// Usa do index.html: sb, estado, $, esc, toast, avatar, fmtIso, dataDeIso, idade, DIAS_SEMANA,
// carregarPresenca, abrirAtividade, abrirChamada, mostrarAba.
const cl = { membros: null, relatorios: null, erro: false, carregando: false };

function clInvalidar() { cl.membros = null; }

async function clCarregar() {
  if (cl.carregando) return;
  cl.carregando = true;
  const [m, r] = await Promise.all([
    sb.from('celula_membros').select('atividade_id, membro_id'),
    sb.from('celula_relatorios').select('atividade_id, data, visitantes, decisoes').order('data', { ascending: false }).limit(300),
  ]);
  cl.carregando = false;
  cl.erro = !!m.error;
  cl.membros = m.data || [];
  cl.relatorios = r.data || [];
  if (estado.aba === 'celulas') renderCelulas();
}

const clDescricao = (a) => [a.dia_semana != null ? DIAS_SEMANA[a.dia_semana] : 'Dia a combinar', a.horario, a.local].filter(Boolean).map(esc).join(' · ');

function clCard(a, pessoas) {
  const ultimo = (estado.resumo || []).find((r) => r.atividade_id === a.id);
  const rel = cl.relatorios.find((r) => r.atividade_id === a.id);
  const falta = [!a.lider && 'líder', a.dia_semana == null && 'dia', !a.horario && 'horário', !a.local && 'local', !a.lider_email && 'e-mail do líder'].filter(Boolean);
  return `<div class="card">
    <div class="linha"><div class="avatar" style="background:var(--red)">🏠</div><div class="info">
      <div class="nome">${esc(a.nome)} ${a.ativa ? '' : '<span class="tag">parada</span>'}</div>
      <div class="sub">${clDescricao(a)}</div>
      <div class="sub">👤 Líder: ${a.lider ? esc(a.lider) : '<i>sem líder</i>'} · 👥 ${pessoas.length} ${pessoas.length === 1 ? 'pessoa' : 'pessoas'}</div>
      <div class="sub">${ultimo ? `📋 Último encontro: ${fmtIso(ultimo.data)} (${ultimo.total} ${ultimo.total === 1 ? 'presente' : 'presentes'})` : '📋 Nenhuma presença registrada ainda'}${rel ? ` · 📝 Relatório de ${fmtIso(rel.data)}` : ''}</div>
    </div></div>
    ${pessoas.length ? `<div class="cl-rostos" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">${pessoas.slice(0, 12).map((m) => `<span class="clicavel" data-editar="${m.id}" title="${esc(m.nome)}">${avatar(m)}</span>`).join('')}${pessoas.length > 12 ? `<span class="tag" style="align-self:center">+${pessoas.length - 12}</span>` : ''}</div>` : ''}
    ${falta.length ? `<p class="dica" style="margin-bottom:0">⚠ Falta preencher: ${falta.join(', ')}.</p>` : ''}
    <div class="acoes" style="margin-top:10px">
      <button class="btn btn-pri" data-cl-editar="${a.id}">Pessoas e dados</button>
      ${a.ativa ? `<button class="btn btn-sec" data-cl-chamada="${a.id}">Fazer chamada</button><a class="btn btn-sec" href="cartaz-presenca.html?c=${encodeURIComponent(a.codigo)}" target="_blank">QR code</a>` : ''}
    </div>
  </div>`;
}

function renderCelulas() {
  const el = $('#aba-celulas');
  if (estado.presencaOk === false) { el.innerHTML = '<h2>Células</h2><div class="aviso">Falta rodar o SQL da presença no Supabase (arquivo 2026-11-22-presenca.sql).</div>'; return; }
  if (!estado.atividades) { el.innerHTML = '<div class="card vazio">Carregando…</div>'; return; }
  if (!cl.membros) { el.innerHTML = '<h2>Células</h2><div class="card vazio">Carregando…</div>'; clCarregar(); return; }
  const celulas = estado.atividades.filter((a) => a.tipo === 'celula').sort((x, y) => (y.ativa - x.ativa) || x.nome.localeCompare(y.nome));
  const ativas = celulas.filter((a) => a.ativa);
  const porId = Object.fromEntries(estado.membros.map((m) => [m.id, m]));
  const pessoasDe = (a) => cl.membros.filter((x) => x.atividade_id === a.id).map((x) => porId[x.membro_id]).filter(Boolean).sort((x, y) => x.nome.localeCompare(y.nome));
  const idsAtivas = new Set(ativas.map((a) => a.id));
  const emCelula = new Set(cl.membros.filter((x) => idsAtivas.has(x.atividade_id)).map((x) => x.membro_id));
  const semCelula = estado.membros.filter((m) => m.situacao === 'ativo' && (idade(m) ?? 99) >= 12 && !emCelula.has(m.id)).sort((x, y) => x.nome.localeCompare(y.nome));
  el.innerHTML = `
    <h2>Células</h2>
    <p class="dica">Todas as células da igreja: quem lidera, quem participa, quando foi o último encontro e o relatório do líder.</p>
    <div class="card"><div style="display:flex;justify-content:space-around;text-align:center;gap:12px">
      <div><div class="nome" style="font-size:24px">${ativas.length}</div><div class="sub">${ativas.length === 1 ? 'célula ativa' : 'células ativas'}</div></div>
      <div><div class="nome" style="font-size:24px">${emCelula.size}</div><div class="sub">pessoas em células</div></div>
    </div></div>
    ${cl.erro ? '<div class="aviso">Para ligar pessoas e o líder à célula, falta rodar o SQL das células (2026-11-28-RODAR-TUDO.sql) no Supabase.</div>' : ''}
    ${celulas.map((a) => clCard(a, pessoasDe(a))).join('') || '<div class="card vazio">Nenhuma célula cadastrada ainda. Toque em "+ Nova célula".</div>'}
    <div class="acoes"><button class="btn btn-pri" id="cl-nova">+ Nova célula</button><button class="btn btn-sec" id="cl-confirmados">📋 Confirmações de eventos</button></div>
    ${!cl.erro && ativas.length ? `<h2>Ainda sem célula (${semCelula.length})</h2>
    <p class="dica">Membros ativos com 12 anos ou mais que ainda não estão em nenhuma célula. Toque no nome para abrir o cadastro; para colocar alguém numa célula, use "Pessoas e dados" na célula.</p>
    <details class="card"><summary class="nome" style="cursor:pointer">Ver a lista</summary>
      ${semCelula.map((m) => `<div class="linha clicavel" data-editar="${m.id}" style="margin-top:8px">${avatar(m)}<div class="info"><div class="nome">${esc(m.nome)}</div></div></div>`).join('') || '<p class="dica">Todo mundo já está numa célula. 🙌</p>'}
    </details>` : ''}`;
  $('#cl-nova').onclick = () => abrirAtividade(null, 'celula', 'celulas');
  $('#cl-confirmados').onclick = () => { mostrarAba('inscricoes'); window.scrollTo(0, 0); };
  el.querySelectorAll('[data-cl-editar]').forEach((b) => (b.onclick = () => { abrirAtividade(b.dataset.clEditar, 'celula', 'celulas'); window.scrollTo(0, 0); }));
  el.querySelectorAll('[data-cl-chamada]').forEach((b) => (b.onclick = () => { abrirChamada(b.dataset.clChamada); mostrarAba('presenca'); setTimeout(() => $('#pr-ativ')?.scrollIntoView({ block: 'center' }), 50); }));
}
