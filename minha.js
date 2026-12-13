// Minha Somos Um: blocos que reaproveitam o que o sistema já sabe da pessoa (13/12/2026).
// Caminhada (jornada), célula, inscrições, escalas com calendário e "não vou poder", família,
// pedidos de oração, presença (com "Cheguei no culto") e convite para o próximo culto.
// Tudo vem da função minha_somos_um (link pessoal). Os pedidos da pessoa viram "recados"
// (função minha_recado), que a liderança vê na aba Hoje do app e no e-mail das 7h.
// Usa do minha.html: sb, $, esc, id, hoje, FUNCOES. Usa do agenda.js: agDia, agHora, MESES_AG, AG_DIAS_SEMANA.

const MN = { dados: null };
const mnToast = (t) => { const e = $('#toast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(mnToast.t); mnToast.t = setTimeout(() => e.classList.remove('on'), 3200); };
const mnDdMm = (iso) => (iso ? String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7) : '');
const mnIdade = (iso) => { if (!iso) return null; const n = agDia(iso), h = hoje(); let a = h.getFullYear() - n.getFullYear(); if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) a--; return a; };
const mnFaixa = (iso) => { const a = mnIdade(iso); return a == null ? '' : a <= 11 ? 'Kids' : a <= 17 ? 'Adolescentes' : a <= 29 ? 'Jovens' : ''; };
const mnRecadoFeito = (tipo, texto) => (MN.dados?.recados || []).find((r) => r.tipo === tipo && (texto == null || r.texto === texto));

// Manda um recado para a liderança. Devolve true quando deu certo.
async function mnRecado(tipo, texto = '', oracao = null) {
  const { data, error } = await sb.rpc('minha_recado', { p_token: id, p_tipo: tipo, p_texto: texto, p_oracao: oracao });
  if (error || !data?.ok) { mnToast(data?.motivo === 'limite' ? 'Muitos recados hoje. Tente amanhã.' : 'Não consegui enviar agora. Confira a internet e tente de novo.'); return false; }
  (MN.dados.recados = MN.dados.recados || []).push({ tipo, texto, situacao: 'novo', criado_em: new Date().toISOString() });
  return true;
}
// Botão que manda recado e vira "✓ ..." no lugar
function mnBotaoRecado(sel, tipo, texto, feito, depois) {
  const b = $(sel);
  if (!b) return;
  b.onclick = async () => {
    b.disabled = true;
    if (await mnRecado(tipo, typeof texto === 'function' ? texto() : texto)) { b.outerHTML = `<span class="feito">✓ ${esc(feito)}</span>`; depois && depois(); }
    else b.disabled = false;
  };
}

function minhaNovidades(d) {
  MN.dados = d;
  const blocos = [mnEscalas, mnInscricoes, mnCaminhada, mnCelula, mnFamilia, mnOracoes, mnPresenca, mnCheckin];
  blocos.forEach((f) => { try { f(d); } catch (e) { console.error(f.name, e); } }); // um bloco com problema não derruba os outros
}

// ---------- 4. Minhas escalas: calendário, "não vou poder" e quem serve junto ----------
function mnEscalas(d) {
  if (!d.voluntario) return;
  $('#bloco-escalas').hidden = false;
  const lista = d.escalas || [];
  if (!lista.length) { $('#escalas').innerHTML = '<span class="vazio">Você não está escalado nos próximos dias.</span>'; return; }
  $('#escalas').innerHTML = lista.map((e, i) => {
    const dt = agDia(e.data), funcao = FUNCOES[e.funcao] || e.funcao;
    const colegas = (e.colegas || []).filter(Boolean);
    const avisou = mnRecadoFeito('escala_falta', mnTextoFalta(e));
    return `<div class="esc"><div class="dt">${dt.getDate()}<small>${MESES_AG[dt.getMonth()].slice(0, 3)}</small></div>
      <div style="flex:1"><b>${esc(funcao)}</b><div class="sub">${esc(AG_DIAS_SEMANA[dt.getDay()])} · ${esc(e.culto || 'Culto')}${e.hora ? ' · ' + esc(agHora(e.hora)) : ''}</div>
      ${colegas.length ? `<div class="sub">Servindo com você: ${esc(colegas.join(', '))}</div>` : ''}
      <div><button type="button" class="bt" data-cal="${i}">📅 Pôr no calendário</button>${avisou ? '<span class="feito">✓ Você avisou a Diaconia que não vai poder</span>' : `<button type="button" class="bt" data-falta="${i}">🙋 Não vou poder</button>`}</div></div></div>`;
  }).join('') + '<p class="sub" style="margin:10px 0 0">Chegue 30 minutos antes. 🙏</p>';
  document.querySelectorAll('[data-cal]').forEach((b) => (b.onclick = () => mnCalendario(lista[+b.dataset.cal])));
  document.querySelectorAll('[data-falta]').forEach((b) => (b.onclick = async () => {
    const e = lista[+b.dataset.falta];
    if (!confirm(`Avisar a Diaconia que você não vai poder servir em ${mnTextoFalta(e)}?`)) return;
    b.disabled = true;
    if (await mnRecado('escala_falta', mnTextoFalta(e))) { b.outerHTML = '<span class="feito">✓ Diaconia avisada. Obrigado por avisar!</span>'; mnToast('Pronto! A Diaconia vai procurar alguém para o seu lugar.'); }
    else b.disabled = false;
  }));
}
const mnTextoFalta = (e) => { const dt = agDia(e.data); return `${FUNCOES[e.funcao] || e.funcao} · ${AG_DIAS_SEMANA[dt.getDay()].replace('-feira', '').toLowerCase()} ${mnDdMm(e.data)} · ${e.culto || 'Culto'}`; };

// Calendário: iPhone abre o arquivo .ics (Calendário da Apple); os outros abrem o Google Agenda
function mnCalendario(e) {
  const min = cultoHoraMin(e.hora) ?? 19 * 60;
  const ini = agDia(e.data); ini.setMinutes(min - 30); // chegar 30 minutos antes
  const fim = new Date(ini.getTime() + 150 * 60000);
  const p = (n) => String(n).padStart(2, '0');
  const local = (t) => `${t.getFullYear()}${p(t.getMonth() + 1)}${p(t.getDate())}T${p(t.getHours())}${p(t.getMinutes())}00`;
  const titulo = `Servir: ${FUNCOES[e.funcao] || e.funcao} (${e.culto || 'Culto'})`;
  const detalhes = 'Escala da Diaconia · Ministério Cristão Somos Um. Chegar 30 minutos antes.';
  if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) {
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Somos Um//Minha Somos Um//PT', 'BEGIN:VEVENT', `UID:${e.data}-${e.funcao}@ministeriocristaosomosum.com.br`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;TZID=America/Sao_Paulo:${local(ini)}`, `DTEND;TZID=America/Sao_Paulo:${local(fim)}`,
      `SUMMARY:${titulo}`, `DESCRIPTION:${detalhes}`, 'BEGIN:VALARM', 'TRIGGER:-PT3H', 'ACTION:DISPLAY', `DESCRIPTION:${titulo}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = `escala-${e.data}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
  } else {
    window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(titulo) + '&dates=' + local(ini) + '/' + local(fim)
      + '&ctz=America/Sao_Paulo&details=' + encodeURIComponent(detalhes), '_blank', 'noopener');
  }
}

// ---------- 3. Minhas inscrições ----------
function mnInscricoes(d) {
  const ins = d.inscricoes || [], abertos = d.eventos_abertos || [];
  if (!ins.length && !abertos.length) return;
  $('#bloco-inscricoes').hidden = false;
  $('#inscricoes').innerHTML = ins.map((i) => {
    const valor = typeof eventoValor === 'function' ? eventoValor(i.evento, i.pessoas) : null;
    let tag, acao = '';
    if (i.pago) tag = '<span class="tag ok">Pago ✓</span>';
    else if (valor && i.comprovante) tag = '<span class="tag esp">Comprovante em conferência</span>';
    else if (valor) {
      tag = '<span class="tag esp">Falta o Pix</span>';
      acao = `<a class="bt r" href="inscricao.html?e=${encodeURIComponent(i.evento)}&v=${valor}&nome=${encodeURIComponent(i.nome)}">Pagar ${esc(reais(valor))} no Pix</a>`
        + `<a class="bt" href="inscricao.html?e=${encodeURIComponent(i.evento)}&v=${valor}&nome=${encodeURIComponent(i.nome)}#comprovante">Enviar comprovante</a>`;
    } else tag = '<span class="tag ok">Inscrito ✓</span>';
    return `<div class="lin" style="flex-wrap:wrap"><div style="flex:1;min-width:60%"><b>${esc(i.titulo)}</b><div class="sub">${esc(i.quando || '')}</div>
      <div class="sub">${i.pessoas} ${i.pessoas === 1 ? 'pessoa' : 'pessoas'} · inscrição em nome de ${esc(String(i.nome || '').split(' ')[0])}</div></div>${tag}
      ${acao ? `<div style="width:100%">${acao}</div>` : ''}</div>`;
  }).join('') + abertos.map((e) => `<div class="lin" style="flex-wrap:wrap"><div style="flex:1"><b>${esc(e.titulo)}</b><div class="sub">${esc(e.quando || '')}</div>
      ${e.prazo ? `<div class="sub">Inscrições até ${esc(mnDdMm(new Date(new Date(e.prazo).getTime() - 1).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })))}</div>` : ''}</div>
      <span class="tag esp">Inscrições abertas</span><div style="width:100%"><a class="bt r" href="inscricao.html?e=${encodeURIComponent(e.evento)}">Quero me inscrever</a></div></div>`).join('');
}

// ---------- 1. Minha caminhada (jornada do membro) ----------
function mnCaminhada(d) {
  const j = d.jornada;
  if (!j || j.menor) return;
  const lid = j.lideranca, batizado = j.batizado || lid;
  const passos = [
    ['✝️', 'Aceitou Jesus', !!(j.aceitou_jesus || j.membro || j.discipulado_inicio || batizado)],
    ['📖', 'Discipulado', !!(j.discipulado_fim || batizado)],
    ['💧', 'Batismo', !!batizado],
    ['🏠', 'Membro', !!(j.membro && batizado)],
    ['🙌', 'Servindo', !!(d.voluntario || lid)],
  ];
  const atual = passos.findIndex((p) => !p[2]);
  const trilha = `<div class="trilha">${passos.map((p, i) => `<div class="passo ${p[2] ? 'f' : i === atual ? 'a' : ''}"><i>${p[2] ? '✓' : p[0]}</i>${p[1]}</div>`).join('')}</div>`;
  const jaBatizado = batizado ? '' : mnRecadoFeito('batismo', 'Já sou batizado(a)')
    ? '<span class="feito">✓ Você avisou que já é batizado(a). A secretaria vai atualizar.</span>'
    : '<div class="sub" style="margin-top:10px">Já é batizado(a) nas águas? <a href="#" id="mn-ja-batizado" style="color:var(--red);font-weight:600">Avise aqui</a> que a gente atualiza.</div>';
  let texto = '', botao = '';
  const pedido = (tipo, rotulo, feito) => (mnRecadoFeito(tipo, rotulo)
    ? `<span class="feito">✓ ${feito}</span>` : `<button type="button" class="bt r" id="mn-passo" data-tipo="${tipo}" data-texto="${esc(rotulo)}">${rotulo}</button>`);
  if (atual === 0 || atual === 1) {
    if (j.discipulado_inicio && !j.discipulado_fim) texto = `<b>Você está no discipulado</b> desde ${mnDdMm(j.discipulado_inicio)}. Continue firme! 🙌 O próximo passo é o batismo nas águas.`;
    else { texto = '<b>Próximo passo: o discipulado.</b> São encontros para conhecer melhor a Palavra e caminhar com a igreja.'; botao = pedido('discipulado', 'Quero fazer o discipulado', 'Recebemos! Alguém da liderança vai falar com você.'); }
  } else if (atual === 2) {
    texto = '<b>Próximo passo: o batismo nas águas.</b> Uma decisão linda, para todos verem que você é de Jesus. 💧';
    botao = pedido('batismo', 'Quero me batizar', 'Que alegria! O pastor vai falar com você sobre a próxima data.');
  } else if (atual === 4) {
    texto = '<b>Próximo passo: servir.</b> Na recepção, no louvor, no Kids, na mídia... tem lugar para você!';
    botao = pedido('servir', 'Quero servir', 'Recebemos! A liderança vai falar com você.');
  } else if (atual === -1) texto = '<b>Que alegria ver você servindo na casa de Deus!</b> 🙌';
  else texto = '<b>Você está caminhando com a gente.</b> 🙌';
  $('#bloco-caminhada').hidden = false;
  $('#caminhada').innerHTML = trilha + `<div class="sub" style="margin-top:8px;color:var(--ink)">${texto}</div>${botao}${atual >= 0 && atual <= 2 ? jaBatizado : ''}`;
  const b = $('#mn-passo');
  if (b) {
    const tipo = b.dataset.tipo, msg = { discipulado: 'Recebemos! Alguém da liderança vai falar com você.', batismo: 'Que alegria! O pastor vai falar com você sobre a próxima data.', servir: 'Recebemos! A liderança vai falar com você.' }[tipo];
    mnBotaoRecado('#mn-passo', tipo, b.dataset.texto, msg, () => mnToast('Recado enviado! 🙌'));
  }
  const jb = $('#mn-ja-batizado');
  if (jb) jb.onclick = async (ev) => {
    ev.preventDefault();
    if (!confirm('Avisar a secretaria que você já é batizado(a) nas águas?')) return;
    if (await mnRecado('batismo', 'Já sou batizado(a)')) { mnToast('Obrigado! A secretaria vai atualizar o seu cadastro.'); jb.parentElement.outerHTML = '<span class="feito">✓ Você avisou que já é batizado(a). A secretaria vai atualizar.</span>'; }
  };
}

// ---------- 2. Minha célula ----------
function mnCelula(d) {
  const c = d.celula;
  if (!c && !d.tem_celulas) return;
  $('#bloco-celula').hidden = false;
  if (c) {
    const quando = [c.dia_semana != null ? AG_DIAS_SEMANA[c.dia_semana] : '', c.horario ? agHora(c.horario) : ''].filter(Boolean).join(' · ');
    $('#celula').innerHTML = `<b style="font-size:17px">🏡 ${esc(c.nome)}</b>${quando ? `<div class="sub">${esc(quando)}</div>` : ''}${c.local ? `<div class="sub">📍 ${esc(c.local)}</div>` : ''}${c.lider ? `<div class="sub">Liderança: ${esc(c.lider)}</div>` : ''}`;
    return;
  }
  $('#celula').innerHTML = '<div class="sub" style="color:var(--ink)">As células são encontros pequenos, nas casas, para orar, ler a Palavra e fazer amigos. 🏡</div>'
    + (mnRecadoFeito('celula') ? '<span class="feito">✓ Você já pediu. A liderança vai te indicar uma célula perto de você.</span>' : '<button type="button" class="bt r" id="mn-celula">Quero participar de uma célula</button>');
  mnBotaoRecado('#mn-celula', 'celula', 'Quero participar de uma célula', 'Recebemos! A liderança vai te indicar uma célula perto de você.');
}

// ---------- 5. Minha família (filhos ligados no cadastro) ----------
function mnFamilia(d) {
  const f = d.familia || [];
  if (!f.length) return;
  $('#bloco-familia').hidden = false;
  const NOMES = { nascimento: 'data de nascimento', foto: 'foto' };
  $('#familia').innerHTML = f.map((k) => {
    const falta = (k.falta || []).filter((x) => NOMES[x]);
    const faixa = mnFaixa(k.nascimento);
    return `<div class="lin"><div><b>${esc(k.nome)}</b>${faixa ? ` <span class="sub">· ${faixa}</span>` : ''}${k.nascimento ? `<div class="sub">🎂 ${mnDdMm(k.nascimento)}</div>` : ''}</div>
      ${falta.length ? `<a class="tag esp" style="text-decoration:none" href="atualizar.html?p=${esc(k.token)}&nome=${encodeURIComponent(k.nome)}&f=${falta.join(',')}">Falta ${esc(falta.map((x) => NOMES[x]).join(' e '))} ›</a>` : '<span class="tag ok">Cadastro ok ✓</span>'}</div>`;
  }).join('') + '<a class="bt" href="cadastro-kids.html">➕ Cadastrar outro filho</a>';
}

// ---------- 6. Meus pedidos de oração (só data e situação; o texto não aparece, por sigilo) ----------
function mnOracoes(d) {
  const lista = d.oracoes || [];
  if (!lista.length) return;
  $('#bloco-oracao').hidden = false;
  const SIT = { novo: '🙏 Recebido. A equipe de intercessão vai orar por você.', orando: '🙏 A igreja está orando por você.', respondido: '🙌 Deus respondeu! Glória a Deus.' };
  $('#oracoes').innerHTML = lista.map((o) => `<div class="lin" style="flex-wrap:wrap"><div style="flex:1"><div class="sub">Pedido de ${esc(new Date(o.criado_em).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' }))}</div>
      <b>${esc(SIT[o.situacao] || SIT.novo)}</b></div>${o.situacao === 'respondido' ? '' : `<div style="width:100%"><button type="button" class="bt" data-respondeu="${esc(o.id)}">🙌 Deus respondeu!</button></div>`}</div>`).join('')
    + '<a class="bt" href="oracao.html">Fazer um novo pedido</a>';
  document.querySelectorAll('[data-respondeu]').forEach((b) => (b.onclick = async () => {
    const t = prompt('Que bênção! Quer contar o que Deus fez? (opcional)\nA liderança vai ler e se alegrar com você.', '');
    if (t === null) return;
    b.disabled = true;
    if (await mnRecado('oracao_respondida', t.trim().slice(0, 1000), b.dataset.respondeu)) {
      b.closest('.lin').querySelector('b').textContent = SIT.respondido;
      b.outerHTML = '<span class="feito">✓ Obrigado por contar! Glória a Deus! 🙌</span>';
    } else b.disabled = false;
  }));
}

// ---------- 7. Minha presença (só a própria pessoa vê) ----------
function mnPresenca(d) {
  const p = d.presenca;
  if (!p) return;
  const sem = p.semanas || [], n = sem.filter(Boolean).length;
  if (!n && !p.mes) return; // sem nenhuma presença registrada, o bloco não aparece
  $('#bloco-presenca').hidden = false;
  const mes = MESES_AG[hoje().getMonth()];
  $('#presenca').innerHTML = `<b>${p.mes ? `Você esteve em ${p.mes} ${p.mes === 1 ? 'encontro' : 'encontros'} em ${mes}. 💛` : `Você esteve com a gente em ${n} das últimas ${sem.length} semanas. 💛`}</b>
    <div class="barras" aria-label="Últimas ${sem.length} semanas">${sem.map((x) => `<span class="${x ? 's' : ''}"></span>`).join('')}</div>
    <div class="sub">Últimas ${sem.length} semanas. Só você vê isto. A presença é marcada pelo QR da igreja ou pelo botão "Cheguei" no dia do culto.</div>`;
}
// "Cheguei no culto": aparece de 1 hora antes até 3 horas depois do início do culto
function mnCheckin(d) {
  const h = d.presenca?.hoje;
  if (!h) return;
  if (h.marcado) { $('#checkin').innerHTML = `<div class="card checkin"><b>✅ Presença marcada no ${esc(h.atividade)}.</b><div class="sub">Que bom ter você aqui hoje!</div></div>`; return; }
  $('#checkin').innerHTML = `<div class="card checkin"><b>Hoje tem ${esc(h.atividade)}! ⛪</b><div class="sub">Chegou na igreja? Marque a sua presença.</div><button type="button" class="bt r" id="mn-cheguei" style="font-size:16px;padding:11px 20px">✅ Cheguei no culto</button></div>`;
  $('#mn-cheguei').onclick = async () => {
    const b = $('#mn-cheguei'); b.disabled = true;
    const { data, error } = await sb.rpc('minha_checkin', { p_token: id });
    if (error || !data?.ok) { b.disabled = false; mnToast(data?.motivo === 'horario' ? 'A presença só pode ser marcada no horário do culto.' : 'Não consegui marcar agora. Tente de novo.'); return; }
    $('#checkin').innerHTML = `<div class="card checkin"><b>✅ Presença marcada no ${esc(data.atividade)}.</b><div class="sub">Que bom ter você aqui hoje! Bom culto! 🙌</div></div>`;
  };
}

// ---------- 8. Convide alguém (próximo culto da Agenda) ----------
// O atalho "Convidar alguém" da grade abre o WhatsApp direto (com o próximo culto, quando houver)
const mnTextoConvite = (frase) => {
  const site = location.origin.startsWith('http') ? location.origin : 'https://ministeriocristaosomosum.com.br';
  return `Oi! Tudo bem? 😊\n\nQuero te convidar para ir comigo à igreja.${frase ? `\n\n${frase}` : ''}\n\n📍 Rua Jerônimo Alberti, 204 – Arruda, Colombo\n\nVou te esperar! 🙏\n\nMinistério Cristão Somos Um – Resgatando Vidas\n📸 Instagram: https://www.instagram.com/mcsomosum\n📅 Agenda da igreja: ${site}/agenda`;
};
const mnLinkConvite = (frase) => 'https://api.whatsapp.com/send?text=' + encodeURIComponent(mnTextoConvite(frase));
document.addEventListener('DOMContentLoaded', () => { const a = $('#at-convite'); if (a) a.href = mnLinkConvite(''); });
function minhaConvite(ag) {
  const h = hoje(), iso = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
  const agora = new Date(), frase = cultoProximo(ag.itens, ag.cultos, iso, agora.getHours() * 60 + agora.getMinutes());
  const at = $('#at-convite');
  if (at) at.href = mnLinkConvite(frase);
  if (!frase) return;
  const texto = mnTextoConvite(frase);
  $('#bloco-convite').hidden = false;
  $('#convite').innerHTML = `<div class="sub" style="color:var(--ink)">${esc(frase.replace(/^📅\s*/, '').replace(/\*/g, ''))}</div>
    <div class="sub">Pense em alguém que precisa ouvir a Palavra e mande o convite. 💌</div>
    <a class="bt r" href="https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">💬 Mandar convite no WhatsApp</a>`;
}
