// Jornada do membro (discipulado): do visitante até quem está servindo.
// Mostra quantas pessoas estão em cada etapa e quem está "parado", com o próximo passo e o WhatsApp pronto.
// Usa do index.html: sb, estado, $, esc, toast, telefoneWa, primeiroNome, idade, fmtIso, avatar, abrirForm, hoje.
const jr = { servindo: null, aberto: 'discipulado' };
const JR_LIDERANCA = ['membro', 'obreiro', 'lider', 'pastor'];

const jrTemColunas = () => estado.membros.some((m) => 'discipulado_inicio' in m);
const jrDias = (iso) => (iso ? Math.floor((hoje() - new Date(iso + 'T00:00')) / 864e5) : null);

async function jrCarregar() {
  const { data, error } = await sb.from('voluntarios').select('data');
  jr.servindo = new Set(error ? [] : (data || []).filter((v) => v.data?.ativo !== false && v.data?.membro_id).map((v) => v.data.membro_id));
  if (estado.aba === 'jornada') renderJornada();
}

// Próximos passos: cada grupo é quem precisa de um empurrãozinho, com a mensagem pronta
// Quem aceitou Jesus pelo link /aceitei e ainda não tem cadastro de membro (fica na lista de visitantes)
const jrNovosNaFe = () => (estado.visitantes || []).filter((v) => v.aceitou_jesus && !v.membro_id && v.situacao !== 'arquivado');

function jrGrupos(adultos, temCol) {
  const g = [];
  if (temCol) {
    g.push({ id: 'convertidos', titulo: '✝️ Aceitaram Jesus e ainda não começaram o discipulado', passo: 'Convidar para o discipulado',
      pessoas: [...adultos.filter((m) => m.aceitou_jesus && !m.discipulado_inicio && !m.batizado),
        ...jrNovosNaFe().map((v) => ({ ...v, visitante: true }))].sort((a, b) => (a.aceitou_jesus < b.aceitou_jesus ? 1 : -1)),
      info: (m) => `aceitou Jesus em ${fmtIso(m.aceitou_jesus)}${m.visitante ? ' · ainda sem cadastro de membro' : ''}`,
      msg: (m) => `Olá, ${primeiroNome(m.nome)}! 🙌 Que alegria a sua decisão por Jesus! Queremos caminhar com você: vamos começar o discipulado? Me fala o melhor dia para você. Ministério Cristão Somos Um ❤️` });
    g.push({ id: 'discipulado', titulo: '📖 Em discipulado', passo: 'Acompanhar',
      pessoas: adultos.filter((m) => m.discipulado_inicio && !m.discipulado_fim).sort((a, b) => (a.discipulado_inicio < b.discipulado_inicio ? -1 : 1)),
      info: (m) => `começou em ${fmtIso(m.discipulado_inicio)} (${jrDias(m.discipulado_inicio)} dias)`,
      msg: (m) => `Olá, ${primeiroNome(m.nome)}! Como está o seu discipulado? Estamos orando por você. Qualquer dúvida, conte com a gente! 🙏` });
    g.push({ id: 'para-batismo', titulo: '💧 Concluíram o discipulado e não são batizados', passo: 'Convidar para o batismo',
      pessoas: adultos.filter((m) => m.discipulado_fim && !m.batizado),
      msg: (m) => `Olá, ${primeiroNome(m.nome)}! 🙌 Parabéns por concluir o discipulado! O próximo passo é o batismo nas águas. Vamos conversar sobre a próxima data? Ministério Cristão Somos Um 💧` });
  }
  g.push({ id: 'nao-batizados', titulo: temCol ? '🌱 Frequentam, não são batizados e não estão no discipulado' : '🌱 Frequentam e não são batizados', passo: temCol ? 'Convidar para o discipulado' : 'Convidar para o batismo',
    pessoas: adultos.filter((m) => !m.batizado && (!temCol || (!m.discipulado_inicio && !m.aceitou_jesus))),
    msg: (m) => `Olá, ${primeiroNome(m.nome)}! Que bom ter você com a gente no Somos Um. 🙌 Queremos te convidar para dar o próximo passo na sua caminhada com Jesus. Podemos conversar esta semana?` });
  g.push({ id: 'servir', titulo: '🙌 Batizados que ainda não servem', passo: 'Convidar para servir',
    pessoas: jr.servindo ? adultos.filter((m) => m.batizado && (idade(m) ?? 99) >= 15 && !jr.servindo.has(m.id)) : [],
    msg: (m) => `Olá, ${primeiroNome(m.nome)}! 🙌 Na Somos Um cada um tem um dom para servir. Temos lugar para você na recepção, no apoio, no louvor, no Kids e em outras áreas. Quer conhecer? ❤️` });
  return g;
}

function renderJornada() {
  const el = $('#aba-jornada'); if (!el) return;
  if (jr.servindo === null) { el.innerHTML = '<h2>Jornada do membro</h2><div class="card vazio">Carregando…</div>'; jrCarregar(); return; }
  const temCol = jrTemColunas();
  const adultos = estado.membros.filter((m) => m.situacao === 'ativo' && (idade(m) ?? 99) >= 12);
  const lim = new Date(); lim.setDate(lim.getDate() - 90);
  const visitantes = (estado.visitantes || []).filter((v) => !v.membro_id && !v.aceitou_jesus && new Date(v.primeira_visita || v.criado_em) >= lim).length;
  const etapas = [
    ['🙋 Visitantes (90 dias)', visitantes, 'visitantes'],
    temCol && ['✝️ Aceitaram Jesus', adultos.filter((m) => m.aceitou_jesus).length + jrNovosNaFe().length],
    temCol && ['📖 Em discipulado', adultos.filter((m) => m.discipulado_inicio && !m.discipulado_fim).length],
    ['💧 Batizados', adultos.filter((m) => m.batizado).length],
    ['🏠 Membros', adultos.filter((m) => JR_LIDERANCA.includes(m.categoria)).length],
    ['🙌 Servindo (nas escalas)', jr.servindo.size],
  ].filter(Boolean);
  const max = Math.max(1, ...etapas.map((e) => e[1]));
  const grupos = jrGrupos(adultos, temCol);
  el.innerHTML = `
    <h2>Jornada do membro</h2>
    <p class="dica" style="margin-top:-4px">Cada pessoa (a partir de 12 anos, cadastro ativo) numa caminhada: visitante, decisão por Jesus, discipulado, batismo, membro e servindo.</p>
    ${temCol ? '' : '<div class="aviso" style="margin-bottom:12px">Para marcar quem aceitou Jesus e quem está no discipulado, falta rodar uma vez o arquivo 2026-11-28-jornada.sql no Supabase. O resto já funciona.</div>'}
    <div class="card"><div class="hbarras">${etapas.map(([n, v, aba]) => `<div class="item"><span>${aba ? `<a href="#" data-ir-aba="${aba}" style="color:inherit">${n}</a>` : n}</span>
      <div class="trilho"><div class="preench" style="width:${(v / max) * 100}%"></div></div><span class="n">${v}</span></div>`).join('')}</div></div>
    <h2>Próximos passos</h2>
    <p class="dica" style="margin-top:-4px">Toque no grupo para ver quem está nele. "WhatsApp" abre com a mensagem pronta; toque no nome para atualizar o cadastro${temCol ? ' (as datas da jornada ficam lá, junto do batismo)' : ''}.</p>
    ${grupos.map((g) => `<div class="card">
      <div class="linha clicavel" data-jr-grupo="${g.id}"><div class="info"><div class="nome">${g.titulo}</div><div class="sub">${g.passo}</div></div><b style="font-size:20px">${g.pessoas.length}</b><span class="sub">${jr.aberto === g.id ? '▲' : '▼'}</span></div>
      ${jr.aberto === g.id ? (g.pessoas.map((m) => `<div class="linha" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">${avatar(m)}
        <div class="info clicavel" ${m.visitante ? `data-vis-abrir="${m.id}"` : `data-editar="${m.id}"`}><div class="nome">${esc(m.nome)}</div><div class="sub">${g.info ? esc(g.info(m)) : esc(CATEGORIAS[m.categoria] || '')}</div></div>
        ${telefoneWa(m.telefone) ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=${telefoneWa(m.telefone)}&text=${encodeURIComponent(g.msg(m))}">WhatsApp</a>` : '<span class="sub">sem WhatsApp</span>'}</div>`).join('') || '<p class="dica">Ninguém aqui agora. 🙌</p>') : ''}
    </div>`).join('')}`;
  el.querySelectorAll('[data-jr-grupo]').forEach((b) => (b.onclick = () => { jr.aberto = jr.aberto === b.dataset.jrGrupo ? null : b.dataset.jrGrupo; renderJornada(); }));
}
