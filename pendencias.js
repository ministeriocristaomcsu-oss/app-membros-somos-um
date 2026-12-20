// 20/12/2026 · Central de pendências no topo da aba Hoje: tudo o que espera alguém da equipe, num lugar só.
// Cada item leva direto para onde se resolve. Itens com zero não aparecem.
// Usa do index.html: estado, sb, esc, ausentes, visitantesPendentes, faltando, ehMembro.
// Usa (se existirem) rc (recados.js) e mostrarAba.

const pd = { contas: null, carregando: false };

async function pdContar() {
  if (pd.carregando) return;
  pd.carregando = true;
  const conta = async (q) => { const { count, error } = await q; return error ? 0 : count || 0; };
  const [oracao, comprov, pix] = await Promise.all([
    conta(sb.from('pedidos_oracao').select('id', { count: 'exact' }).eq('situacao', 'novo').limit(1)),
    conta(sb.from('comprovantes_evento').select('id', { count: 'exact' }).eq('situacao', 'novo').limit(1)),
    estado.souTesoureiro ? conta(sb.from('minha_semeaduras').select('id', { count: 'exact' }).eq('situacao', 'novo').limit(1)) : 0,
  ]);
  pd.contas = { oracao, comprov, pix };
  pd.carregando = false;
  if (typeof atualizarTopo === 'function') atualizarTopo();
  const el = document.getElementById('pd-central');
  if (el) el.outerHTML = pdHtml(true);
}

// pendentesMsg = mensagens de aniversário/bodas de hoje ainda não enviadas (calculado no renderHoje)
function pdHtml(pendentesMsg) {
  if (estado.souMidia) return '';
  if (typeof pendentesMsg === 'number') { pd.msg = pendentesMsg; setTimeout(pdContar, 0); } // a cada vez que a aba Hoje abre
  const c = pd.contas || {};
  const ativos = estado.membros.filter((m) => m.situacao === 'ativo');
  const itens = [
    [pd.msg, '🎂', 'mensagens de aniversário para enviar', 'rolar:hj-aniver'],
    [typeof rc !== 'undefined' ? rc.lista.length : 0, '📬', 'recados da Minha Somos Um', 'rolar:rc'],
    [estado.pedidos.length, '📝', 'pedidos de cadastro para aprovar', 'aba:pedidos'],
    [visitantesPendentes().length, '👋', 'visitantes para contatar', 'rolar:vis'],
    [c.oracao, '🙏', 'pedidos de oração novos', 'aba:oracao'],
    [c.comprov, '🧾', 'comprovantes de inscrição para conferir', 'aba:inscricoes'],
    [c.pix, '🌳', 'Pix do "Semeie na Casa" para conferir', 'aba:tesouraria'],
    [ausentes().length, '💛', 'pessoas que sumiram (3 semanas ou mais)', 'aba:presenca'],
    [ativos.filter((m) => ehMembro(m) && faltando(m).length).length, '🧩', 'cadastros incompletos', 'aba:membros'],
  ].filter(([n]) => n > 0);
  if (!itens.length) return `<div id="pd-central" class="card pd-ok">✅ Nada pendente agora. Glória a Deus!</div>`;
  const total = itens.reduce((t, [n]) => t + n, 0);
  return `<div id="pd-central" class="card pd-central">
    <div class="nome">📋 Pendências (${total})</div>
    ${itens.map(([n, ico, txt, ir]) => `<button type="button" class="pd-item" data-pd-ir="${esc(ir)}"><span class="pd-ico">${ico}</span><b>${n}</b> ${esc(txt)}<span class="pd-seta">›</span></button>`).join('')}
  </div>`;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pd-ir]');
  if (!b) return;
  const [tipo, alvo] = b.dataset.pdIr.split(':');
  if (tipo === 'aba') { mostrarAba(alvo); window.scrollTo(0, 0); return; }
  const el = document.getElementById('pd-' + alvo);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
