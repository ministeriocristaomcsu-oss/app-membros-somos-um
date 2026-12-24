// Aba "Uso do app" (pedido do Anderson, 24/12/2026): relatório da Minha Somos Um, com os nomes de cada grupo.
// Link enviado: tabela envios (minhaLer). Última vez que abriu: membros.minha_visto_em. Avisos: adesao_sinais.
// Instalação e compartilhamentos: função minha_uso_relatorio (2026-12-24-uso-minha.sql), contados pela própria página.
// Usa do index.html: estado, sb, $, esc, toast, avatar, graficoBarras, graficoColunas, isoDe, fmtIso, minhaLer, enviarMinha;
// do adesao.js: adesaoPublico, adesaoAvisos, adesaoCarregar, textoLembrarMinha.
const uso = { dados: null, erro: false, carregando: false, grupo: 'parou_antes' };
const USO_DIAS = 30; // abriu nos últimos 30 dias = está usando
const USO_GRUPOS = {
  sem_link: '📭 Ainda não receberam o link', parou_antes: '⏳ Receberam e não abriram', recebeu: '📨 Link enviado', usando: '💚 Estão usando',
  sumiu: '💤 Abriram, mas pararam de usar', instalou: '📲 Instalaram no celular', nao_instalou: '👀 Abriram e não instalaram', avisos: '🔔 Ligaram os avisos',
};

async function usoCarregar() {
  if (uso.carregando) return;
  uso.carregando = true;
  if (minhaBanco === null) { minhaBanco = {}; await minhaCarregar(); }
  const [r] = await Promise.all([sb.rpc('minha_uso_relatorio'), adesaoAvisos === null ? adesaoCarregar() : null]);
  uso.carregando = false;
  uso.erro = !!r.error || !r.data;
  uso.dados = r.data || { desde: null, pessoas: [], compartilhou: [], versiculo_pessoas: 0, semanas: [] };
  if (estado.aba === 'uso') renderUso();
}

// Uma linha por pessoa do público, com tudo o que se sabe dela
function usoPessoas() {
  const env = minhaLer(), limite = Date.now() - USO_DIAS * 864e5;
  const marcas = Object.fromEntries((uso.dados?.pessoas || []).map((p) => [p.membro_id, p]));
  return adesaoPublico().map((m) => ({ m, enviado: env[m.id] || '', visto: m.minha_visto_em || '', instalou: marcas[m.id]?.instalou || '', dias: marcas[m.id]?.dias || 0,
    usando: !!m.minha_visto_em && Date.parse(m.minha_visto_em) >= limite, avisos: !!adesaoAvisos?.has(m.id) })).sort((a, b) => a.m.nome.localeCompare(b.m.nome, 'pt-BR'));
}
const usoFiltro = {
  sem_link: (p) => !p.enviado && !p.visto, parou_antes: (p) => p.enviado && !p.visto, recebeu: (p) => p.enviado, usando: (p) => p.usando,
  sumiu: (p) => p.visto && !p.usando, instalou: (p) => p.instalou, nao_instalou: (p) => p.visto && !p.instalou, avisos: (p) => p.avisos,
};
const usoDia = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
function usoSobre(p) {
  return [p.enviado && `link enviado em ${usoDia(p.enviado)}`, p.visto ? `abriu por último em ${usoDia(p.visto)}` : p.enviado && 'ainda não abriu',
    p.dias > 1 && `${p.dias} dias de uso no último mês`, p.instalou && '📲 instalado', p.avisos && '🔔 avisos'].filter(Boolean).join(' · ') || 'link ainda não enviado';
}
function usoCompartilhou() {
  const de = (t) => (uso.dados?.compartilhou || []).find((c) => c.tipo === t) || { total: 0, mes: 0 };
  const img = de('versiculo'), txt = de('versiculo_texto');
  return { mes: img.mes + txt.mes, total: img.total + txt.total, imagem: img.total, texto: txt.total, pessoas: uso.dados?.versiculo_pessoas || 0, convites: de('convite') };
}
function usoNumeros(l) {
  const n = (g) => l.filter(usoFiltro[g]).length;
  return [['📨 Link enviado', n('recebeu')], ['👀 Já abriram', l.filter((p) => p.visto).length], ['💚 Usando (30 dias)', n('usando')], ['📲 Instalaram', n('instalou')], ['🔔 Ligaram os avisos', n('avisos')]];
}

function renderUso() {
  const el = $('#aba-uso');
  if (!uso.dados) { el.innerHTML = '<h2>Uso do app</h2><div class="card vazio">Carregando…</div>'; usoCarregar(); return; }
  const l = usoPessoas(), c = usoCompartilhou(), desde = uso.dados.desde;
  const lista = l.filter(usoFiltro[uso.grupo]);
  const semanas = uso.dados.semanas || [];
  el.innerHTML = `
    <h2>Uso do app</h2>
    <p class="dica">Como a igreja está usando a Minha Somos Um. São ${l.length} cadastros ativos com 12 anos ou mais e WhatsApp.</p>
    ${uso.erro ? '<div class="aviso">Falta um ajuste no banco para contar instalações e compartilhamentos. O restante já aparece.</div>' : ''}
    <div class="card" id="uso-numeros">${graficoBarras(usoNumeros(l).map(([rot, v]) => ({ rot, v })), l.length)}
      <p class="dica" style="margin-bottom:0">📲 Instalações ${desde ? `contam desde ${fmtIso(desde)}` : 'começam a contar agora'}: quem já tinha instalado entra na lista na próxima vez que abrir pelo ícone.</p></div>

    <h2>📖 Versículo compartilhado</h2>
    <div class="card" id="uso-versiculo">
      <div style="display:flex;justify-content:space-around;text-align:center;gap:12px">
        ${[[c.mes, 'neste mês'], [c.total, 'no total'], [c.pessoas, c.pessoas === 1 ? 'pessoa' : 'pessoas']].map(([n, t]) => `<div><div class="nome" style="font-size:24px">${n}</div><div class="sub">${t}</div></div>`).join('')}
      </div>
      <p class="dica" style="margin-bottom:0">${c.imagem} com a imagem e ${c.texto} só com o texto${desde ? `, desde ${fmtIso(desde)}` : ''}. Convites para o culto pelo WhatsApp: <b>${c.convites.mes}</b> neste mês. Conta cada toque no botão de enviar; o WhatsApp não avisa se a pessoa concluiu o envio.</p>
    </div>

    ${desde ? `<h2>Pessoas que abriram, por semana</h2><div class="card">${graficoColunas(semanas.map((s) => ({ rot: fmtIso(s.ini).slice(0, 5), titulo: 'Semana de ' + fmtIso(s.ini), v: s.pessoas })))}</div>` : ''}

    <h2>Quem está em cada grupo</h2>
    <select id="uso-grupo">${Object.entries(USO_GRUPOS).map(([k, t]) => `<option value="${k}" ${k === uso.grupo ? 'selected' : ''}>${t} (${l.filter(usoFiltro[k]).length})</option>`).join('')}</select>
    <div id="uso-lista" style="margin-top:12px">${lista.map((p) => {
      const bt = !p.enviado && !p.visto ? 'Enviar' : !p.visto ? 'Lembrar' : '';
      return `<div class="card linha clicavel" data-editar="${p.m.id}">${avatar(p.m)}<div class="info"><div class="nome">${esc(p.m.nome)}</div><div class="sub">${usoSobre(p)}</div></div>
        ${bt ? `<button class="btn btn-wa" data-uso-wa="${p.m.id}">${bt}</button>` : ''}</div>`;
    }).join('') || '<div class="card vazio">Ninguém neste grupo.</div>'}</div>
    <div class="acoes" style="flex-wrap:wrap"><button class="btn btn-pri" id="uso-copiar">📋 Copiar resumo</button><button class="btn btn-sec" id="uso-planilha">📊 Baixar planilha</button></div>
    <p class="dica">O resumo leva só os números, sem nomes. A planilha leva os nomes e é de uso interno.</p>`;
  $('#uso-grupo').onchange = (e) => { uso.grupo = e.target.value; renderUso(); };
  $('#uso-copiar').onclick = () => navigator.clipboard.writeText(usoTexto(l, c)).then(() => toast('Resumo copiado.'), () => toast('Não foi possível copiar.'));
  $('#uso-planilha').onclick = () => usoPlanilha(l);
  el.querySelectorAll('[data-uso-wa]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation();
    const p = l.find((x) => x.m.id === b.dataset.usoWa);
    if (p.enviado) { window.open(`https://api.whatsapp.com/send?phone=${telefoneWa(p.m.telefone)}&text=${encodeURIComponent(textoLembrarMinha(p.m))}`, '_blank'); minhaMarcar(p.m.id); } else enviarMinha(p.m);
    renderUso();
  }));
}
function usoTexto(l, c) {
  return [`📱 *Uso da Minha Somos Um* (${usoDia(Date.now())})`, '', `Cadastros com WhatsApp: ${l.length}`, ...usoNumeros(l).map(([t, v]) => `${t}: ${v}`),
    `📖 Versículo compartilhado: ${c.mes} neste mês, ${c.total} no total`, `💌 Convites para o culto: ${c.convites.mes} neste mês`, '', 'Ministério Cristão Somos Um – Resgatando Vidas'].join('\n');
}
// Planilha: CSV com ; e BOM, que o Excel em português abre direto com acentos
function usoPlanilha(l) {
  // Texto começando com = + - @ viraria fórmula no Excel: o apóstrofo evita
  const cel = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const linhas = [['Nome', 'WhatsApp', 'Link enviado em', 'Abriu por último em', 'Usando (30 dias)', 'Dias de uso no último mês', 'Instalado (visto em)', 'Avisos ligados'],
    ...l.map((p) => [p.m.nome, p.m.telefone, p.enviado && usoDia(p.enviado), p.visto && usoDia(p.visto), p.usando ? 'sim' : 'não', p.dias, fmtIso(p.instalou), p.avisos ? 'sim' : 'não'])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + linhas.map((x) => x.map(cel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `uso-do-app-${isoDe(hoje())}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
