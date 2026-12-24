// "Culto ao vivo" na aba Agenda (24/12/2026). Secretaria e Mídia tocam em "Estamos ao vivo":
// aparece o quadro AO VIVO na Minha Somos Um e a função avisos-celular manda a notificação (grátis).
// Usa do index.html: sb, estado, $, esc, toast, hoje. Usa do agenda.js: AG_INSTAGRAM, expandirAgenda, agHora, agMinutos.

const AO_HORAS = 4; // igual à função ao_vivo_agora do banco: se esquecerem de encerrar, some sozinho
const ao = { atual: null, youtube: '', carregou: false, erro: false, quando: 0 };

async function aoCarregar(repintar = true) {
  ao.quando = Date.now();
  const { data, error } = await sb.from('transmissoes').select('*').order('inicio', { ascending: false }).limit(20);
  const antes = ao.carregou && !ao.erro && !error ? ao.atual?.id || '' : null;
  ao.carregou = true;
  ao.erro = !!error;
  const lista = data || [];
  ao.atual = lista.find((t) => !t.fim && Date.now() - new Date(t.inicio) < AO_HORAS * 36e5) || null;
  ao.youtube = lista.find((t) => t.youtube)?.youtube || ''; // já deixa o último link do YouTube preenchido
  // conferência de fundo: se nada mudou, não mexe na tela (a pessoa pode estar preenchendo)
  if (repintar || antes !== (ao.atual?.id || '')) aoPintar();
}

function aoPintar() { const el = $('#ao-caixa'); if (el) el.innerHTML = aoCorpo(); }

// Bloco que entra no começo da aba Agenda (renderAgenda)
function aoHtml() {
  if (Date.now() - ao.quando > 20000) setTimeout(() => aoCarregar(!ao.carregou), 0); // outra pessoa pode ter começado ou encerrado
  return `<h2>🔴 Culto ao vivo</h2><div id="ao-caixa">${aoCorpo()}</div>`;
}

// Culto de hoje na Agenda (ou na escala) mais perto de agora, para já vir escrito
function aoTitulo() {
  const agora = new Date().getHours() * 60 + new Date().getMinutes();
  const cultos = expandirAgenda(estado.agenda, estado.cultosEscala, hoje(), 1).filter((e) => e.culto || e.origem === 'escala');
  cultos.sort((a, b) => Math.abs(agMinutos(a.hora) - agora) - Math.abs(agMinutos(b.hora) - agora));
  return (cultos[0]?.titulo || 'Culto ao vivo').slice(0, 60);
}

function aoTextoWa(t) {
  return `Paz do Senhor, família! 🙌\n\n🔴 *Estamos AO VIVO:* ${t.titulo}\n\nVenha participar com a gente:${t.youtube ? `\n▶️ YouTube: ${t.youtube}` : ''}${t.instagram ? `\n📸 Instagram: ${t.instagram}` : ''}\n\nCompartilhe com quem precisa ouvir a Palavra! 🙏\n\nMinistério Cristão Somos Um – Resgatando Vidas ❤️\n📸 @mcsomosum\n📅 Agenda: https://ministeriocristaosomosum.com.br/agenda`;
}

function aoCorpo() {
  if (ao.erro) return '<div class="aviso">Não consegui abrir as transmissões. Se for a primeira vez, falta rodar o SQL 2026-12-24-ao-vivo.sql no Supabase.</div>';
  if (!ao.carregou) return '<div class="card vazio">Carregando…</div>';
  const t = ao.atual;
  if (t) {
    const hora = new Date(t.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const aviso = !t.avisado_em ? '<div class="aviso" style="margin-top:10px">A notificação ainda não foi enviada. <button class="btn btn-sec" id="ao-avisar">Enviar agora</button></div>'
      : `<div class="sub">${t.avisados == null ? 'Notificação enviada.' : `Notificação enviada para ${t.avisados} ${t.avisados === 1 ? 'celular' : 'celulares'}.`}</div>`;
    return `<div class="card" style="border:2px solid var(--red)"><div class="nome">🔴 No ar: ${esc(t.titulo)}</div>
      <div class="sub">Desde ${hora} · ${[t.youtube && 'YouTube', t.instagram && 'Instagram'].filter(Boolean).join(' e ')} · aparece no topo da Minha Somos Um</div>${aviso}
      <div class="acoes" style="margin-top:10px"><a class="btn btn-wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?text=${encodeURIComponent(aoTextoWa(t))}">Mandar no grupo</a><button class="btn btn-perigo" id="ao-encerrar">Encerrar</button></div></div>`;
  }
  return `<details class="card" id="ao-form"><summary style="cursor:pointer;font-weight:600">Começou a transmissão? Avise os membros</summary>
    <p class="dica">Toque no botão <b>depois</b> que a live já estiver no ar. Os membros recebem a notificação e o quadro AO VIVO aparece na Minha Somos Um. Se esquecer de encerrar, ele some sozinho depois de ${AO_HORAS} horas.</p>
    <label for="ao-titulo">O que está ao vivo</label><input id="ao-titulo" maxlength="60" value="${esc(aoTitulo())}">
    <label for="ao-youtube">Link do YouTube</label><input id="ao-youtube" inputmode="url" maxlength="300" value="${esc(ao.youtube)}" placeholder="https://www.youtube.com/...">
    <p class="dica">Deixe em branco se hoje for só no Instagram.</p>
    <label class="check"><input type="checkbox" id="ao-instagram"> Também está no Instagram ${esc(AG_INSTAGRAM.arroba)}</label>
    <div class="acoes" style="margin-top:10px"><button class="btn btn-pri" id="ao-comecar">🔴 Estamos ao vivo: avisar todos</button></div></details>`;
}

async function aoAvisar(id) {
  const { data, error } = await sb.functions.invoke('avisos-celular', { body: { transmissao_id: id } });
  return error || !data?.ok ? null : data;
}

async function aoComecar(b) {
  const titulo = $('#ao-titulo').value.trim();
  let youtube = $('#ao-youtube').value.trim();
  if (youtube && !/^https?:\/\//i.test(youtube)) youtube = 'https://' + youtube;
  youtube = youtube.replace(/^http:/i, 'https:');
  const instagram = $('#ao-instagram').checked ? AG_INSTAGRAM.url : '';
  if (titulo.length < 3) return toast('Escreva o que está ao vivo. Ex.: Culto da Virada');
  if (youtube && !/^https:\/\/((www|m)\.)?(youtube\.com|youtu\.be)\//.test(youtube)) return toast('Esse link não parece ser do YouTube. Copie o link da transmissão e cole aqui.');
  if (!youtube && !instagram) return toast('Cole o link do YouTube ou marque o Instagram.');
  if (!confirm(`Avisar todos os membros agora?\n\n🔴 ${titulo}\n${[youtube && 'YouTube', instagram && 'Instagram'].filter(Boolean).join(' e ')}`)) return;
  const rotulo = b.textContent;
  b.disabled = true; b.textContent = 'Avisando…';
  const { data: t, error } = await sb.from('transmissoes').insert({ titulo, youtube, instagram }).select('id').single();
  if (error) { b.disabled = false; b.textContent = rotulo; return toast('Erro: ' + error.message); }
  const r = await aoAvisar(t.id);
  toast(r ? `No ar! Aviso enviado para ${r.enviados} ${r.enviados === 1 ? 'celular' : 'celulares'}. 🙌` : 'O quadro AO VIVO já apareceu, mas a notificação não saiu. Tente enviar de novo.');
  return aoCarregar();
}

document.addEventListener('click', async (e) => {
  const comecar = e.target.closest('#ao-comecar');
  if (comecar) return aoComecar(comecar);
  const avisar = e.target.closest('#ao-avisar');
  if (avisar && ao.atual) {
    avisar.disabled = true;
    const r = await aoAvisar(ao.atual.id);
    toast(r ? 'Notificação enviada. 🙌' : 'Não consegui enviar agora. Tente de novo em instantes.');
    return aoCarregar();
  }
  const encerrar = e.target.closest('#ao-encerrar');
  if (encerrar && ao.atual) {
    if (!confirm('Encerrar a transmissão? O quadro AO VIVO sai da Minha Somos Um.')) return;
    encerrar.disabled = true;
    const { error } = await sb.from('transmissoes').update({ fim: new Date().toISOString() }).eq('id', ao.atual.id);
    if (error) { encerrar.disabled = false; return toast('Erro: ' + error.message); }
    toast('Transmissão encerrada.');
    return aoCarregar();
  }
});
