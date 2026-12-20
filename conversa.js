// 20/12/2026 · Agendar conversa com o pastor.
// Aba Agenda (equipe, Mídia não): abre horários num dia ("14h, 14h30, 15h") e vê quem marcou, com WhatsApp.
// Minha Somos Um: o membro escolhe um horário livre (um por pessoa) e pode desmarcar. Vira recado "conversa".
// SQL 2026-12-20-conversa-pastor.sql (conversa_horarios, minha_horarios, minha_reservar, minha_desmarcar).

const cvQuando = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '').replace(':00', 'h').replace(':', 'h');
const cvDia = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: '2-digit' });
const cvHora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).replace(':00', 'h').replace(':', 'h');

// ---------- Minha Somos Um ----------
async function minhaConversa() {
  if (typeof id === 'undefined' || !id || !document.getElementById('conversa')) return;
  const { data, error } = await sb.rpc('minha_horarios', { p_token: id });
  if (error || !data || (!data.meu && !data.livres.length)) { document.getElementById('bloco-conversa').hidden = true; return; }
  document.getElementById('bloco-conversa').hidden = false;
  const caixa = document.getElementById('conversa');
  if (data.meu) {
    caixa.innerHTML = `<div class="feito">✓ Conversa marcada com ${esc(data.meu.com_quem)}</div>
      <b class="eq-perg" style="margin-top:6px">${esc(cvQuando(data.meu.inicio))}</b>${data.meu.local ? `<div class="sub">📍 ${esc(data.meu.local)}</div>` : ''}
      <div><button type="button" class="bt" id="cv-cal">📅 Pôr na agenda do celular</button></div>
      <button type="button" class="le-desfazer" id="cv-desmarcar">Não vou poder: desmarcar</button>`;
    document.getElementById('cv-cal').onclick = () => abrirCalendario({ titulo: `Conversa com ${data.meu.com_quem}`, ini: new Date(data.meu.inicio), minutos: 30, local: data.meu.local, lembrarMin: 120 });
    document.getElementById('cv-desmarcar').onclick = async () => {
      if (!confirm('Desmarcar a conversa? O horário fica livre para outra pessoa.')) return;
      const { data: r } = await sb.rpc('minha_desmarcar', { p_token: id });
      mnToast(r?.ok ? 'Desmarcado. Quando quiser, escolha outro horário.' : 'Não consegui desmarcar agora.');
      minhaConversa();
    };
    return;
  }
  const dias = {};
  data.livres.forEach((h) => (dias[cvDia(h.inicio)] = dias[cvDia(h.inicio)] || []).push(h));
  caixa.innerHTML = `<p class="sub" style="margin-top:0">Escolha um horário para conversar com o pastor. Não precisa dizer o assunto.</p>
    ${Object.entries(dias).map(([d, hs]) => `<div class="cv-dia">${esc(d)}${hs[0].local ? ` · 📍 ${esc(hs[0].local)}` : ''}</div>
      <div class="eq-ops">${hs.map((h) => `<button type="button" class="dn-chip" data-cv-marcar="${h.id}">${esc(cvHora(h.inicio))}</button>`).join('')}</div>`).join('')}`;
}
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-cv-marcar]');
  if (!b || typeof id === 'undefined') return;
  const dia = b.closest('.eq-ops')?.previousElementSibling?.textContent.split(' · ')[0] || '';
  if (!confirm(`Marcar conversa com o pastor: ${dia} às ${b.textContent}?`)) return;
  document.querySelectorAll('[data-cv-marcar]').forEach((x) => (x.disabled = true));
  const { data } = await sb.rpc('minha_reservar', { p_token: id, p_horario: b.dataset.cvMarcar });
  mnToast(data?.ok ? 'Conversa marcada! O pastor vai te esperar. 🙏' : data?.erro === 'ocupado' ? 'Alguém acabou de escolher esse horário. Escolha outro.' : data?.erro === 'ja_tem' ? 'Você já tem uma conversa marcada.' : 'Não consegui marcar agora.');
  minhaConversa();
});

// ---------- App da secretaria: aba Agenda ----------
const cv = { lista: null, erro: false };
async function cvCarregar() {
  const { data, error } = await sb.from('conversa_horarios').select('*').gte('inicio', new Date(Date.now() - 864e5).toISOString()).order('inicio').limit(200);
  cv.erro = !!error; cv.lista = data || [];
  const el = document.getElementById('cv-lista');
  if (el) el.innerHTML = cvListaHtml();
}
function cvHtml() {
  if (estado.souMidia) return '';
  if (cv.lista === null) setTimeout(cvCarregar, 0);
  return `<h2>🗓️ Conversa com o pastor</h2>
    <p class="dica">Abra horários e cada membro escolhe um na <b>Minha Somos Um</b>. Quem marcou aparece aqui e nos recados da aba Hoje.</p>
    <div class="barra"><button class="btn btn-pri" id="cv-novo">+ Abrir horários</button></div><div id="cv-form"></div>
    <div id="cv-lista">${cv.lista === null ? '<div class="card vazio">Carregando…</div>' : cvListaHtml()}</div>`;
}
function cvListaHtml() {
  if (cv.erro) return '<div class="aviso">Para agendar conversas, falta rodar o SQL 2026-12-20-conversa-pastor.sql no Supabase.</div>';
  const futuros = cv.lista.filter((h) => new Date(h.inicio) > new Date(Date.now() - 3600e3));
  if (!futuros.length) return '<div class="card vazio">Nenhum horário aberto.</div>';
  const dias = {};
  futuros.forEach((h) => (dias[cvDia(h.inicio)] = dias[cvDia(h.inicio)] || []).push(h));
  return Object.entries(dias).map(([d, hs]) => `<div class="card"><div class="nome">${esc(d)}</div>
    ${hs.map((h) => { const m = estado.membros.find((x) => x.id === h.membro_id), tel = m && telefoneWa(m.telefone);
      return `<div class="linha" style="padding:6px 0;border-top:1px solid var(--line)"><b style="width:56px;flex:none">${esc(cvHora(h.inicio))}</b>
        <div class="info">${m ? `<span class="clicavel" data-editar="${m.id}">${esc(m.nome)}</span>` : '<span class="sub">livre</span>'}<div class="sub">${esc(h.com_quem)}${h.local ? ' · ' + esc(h.local) : ''}</div></div>
        ${tel ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(`Paz do Senhor, ${primeiroNome(m.nome)}! 🙏 Confirmando sua conversa com ${h.com_quem} ${cvQuando(h.inicio)}${h.local ? ` (${h.local})` : ''}. Até lá!\n\nMinistério Cristão Somos Um – Resgatando Vidas`)}">WhatsApp</a>` : ''}
        ${m ? '' : `<button class="btn btn-sec" data-cv-apagar="${h.id}" aria-label="Apagar horário">🗑</button>`}</div>`; }).join('')}</div>`).join('');
}
function cvForm() {
  const amanha = new Date(Date.now() + 864e5).toLocaleDateString('en-CA');
  $('#cv-form').innerHTML = `<div class="card" style="border-color:var(--red)">
    <div class="grade"><div><label for="cv-data">Dia</label><input id="cv-data" type="date" value="${amanha}" min="${new Date().toLocaleDateString('en-CA')}"></div>
      <div><label for="cv-dur">Cada conversa (minutos)</label><input id="cv-dur" type="number" min="10" max="180" value="30"></div></div>
    <label for="cv-horas">Horários (separe por vírgula)</label><input id="cv-horas" placeholder="Ex.: 14h, 14h30, 15h, 15h30">
    <div class="grade"><div><label for="cv-quem">Com quem</label><input id="cv-quem" maxlength="60" value="Pastor"></div>
      <div><label for="cv-local">Local</label><input id="cv-local" maxlength="120" placeholder="Ex.: Sala pastoral da igreja"></div></div>
    <div class="acoes"><button class="btn btn-pri" id="cv-salvar">Abrir horários</button><button class="btn btn-sec" id="cv-cancelar">Cancelar</button></div></div>`;
  $('#cv-horas').focus();
}
async function cvSalvar() {
  const dia = $('#cv-data').value, horas = $('#cv-horas').value.split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
  const lista = [];
  for (const h of horas) {
    const m = /^(\d{1,2})(?:[h:](\d{2})?)?$/i.exec(h);
    if (!m || +m[1] > 23 || +(m[2] || 0) > 59) return toast(`Horário "${h}" não entendi. Use assim: 14h, 14h30`);
    const ini = new Date(`${dia}T${m[1].padStart(2, '0')}:${(m[2] || '00')}:00`);
    if (ini < new Date()) return toast(`O horário ${h} já passou.`);
    lista.push({ inicio: ini.toISOString(), duracao_min: Math.max(10, Math.min(180, +$('#cv-dur').value || 30)), com_quem: $('#cv-quem').value.trim() || 'Pastor', local: $('#cv-local').value.trim() });
  }
  if (!dia || !lista.length) return toast('Escolha o dia e escreva pelo menos um horário.');
  $('#cv-salvar').disabled = true;
  const { error } = await sb.from('conversa_horarios').insert(lista);
  if (error) { $('#cv-salvar').disabled = false; return toast(/conversa_horarios/.test(error.message) ? 'Falta rodar o SQL 2026-12-20-conversa-pastor.sql no Supabase.' : /duplicate|unico/.test(error.message) ? 'Algum desses horários já estava aberto.' : 'Erro: ' + error.message); }
  $('#cv-form').innerHTML = '';
  toast(`${lista.length} ${lista.length === 1 ? 'horário aberto' : 'horários abertos'} na Minha Somos Um. 🗓️`);
  cvCarregar();
}
document.addEventListener('click', async (ev) => {
  if (ev.target.closest('#cv-novo')) return cvForm();
  if (ev.target.closest('#cv-salvar')) return cvSalvar();
  if (ev.target.closest('#cv-cancelar')) { $('#cv-form').innerHTML = ''; return; }
  const ap = ev.target.closest('[data-cv-apagar]');
  if (ap) {
    const { error } = await sb.from('conversa_horarios').delete().eq('id', ap.dataset.cvApagar).is('membro_id', null);
    if (error) return toast('Erro: ' + error.message);
    cvCarregar();
  }
});
