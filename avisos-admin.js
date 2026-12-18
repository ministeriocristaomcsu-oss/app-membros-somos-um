// "Aviso no celular" na aba Hoje (só administradores, 18/12/2026).
// Grava o aviso em push_avisos e pede para a função avisos-celular mandar para todos os celulares inscritos
// (quem tocou em "Ligar avisos" na Minha Somos Um). Grátis: não usa WhatsApp oficial.
// Usa do index.html: sb, estado, $, esc, toast.

function apHtml() {
  if (!estado.souAdmin) return '';
  setTimeout(apContar, 0);
  return `<h2>🔔 Aviso no celular</h2>
    <details class="card" id="ap-caixa"><summary style="cursor:pointer;font-weight:600">Mandar um aviso para o celular dos membros <span class="sub" id="ap-total"></span></summary>
      <p class="dica">Chega como notificação para quem ligou os avisos na Minha Somos Um. Use para avisos importantes (culto especial, mudança de horário, evento).</p>
      <label for="ap-titulo">Título (até 60 letras)</label><input id="ap-titulo" maxlength="60" placeholder="Ex.: Culto de Ano Novo">
      <label for="ap-corpo">Mensagem (até 200 letras)</label><textarea id="ap-corpo" maxlength="200" rows="3" placeholder="Ex.: Dia 31 às 22h. Traga sua família!"></textarea>
      <div class="acoes" style="margin-top:10px"><button class="btn btn-pri" id="ap-enviar">Enviar para todos</button></div>
    </details>`;
}

async function apContar() {
  const el = $('#ap-total');
  if (!el) return;
  const { data } = await sb.rpc('push_total_inscritos');
  if (data) el.textContent = `· ${data.pessoas} ${data.pessoas === 1 ? 'pessoa recebe' : 'pessoas recebem'}`;
}

document.addEventListener('click', async (e) => {
  if (!e.target.closest('#ap-enviar')) return;
  const b = $('#ap-enviar');
  const titulo = $('#ap-titulo').value.trim(), corpo = $('#ap-corpo').value.trim();
  if (titulo.length < 3 || corpo.length < 3) return toast('Escreva o título e a mensagem.');
  if (!confirm(`Mandar este aviso para o celular de todos?\n\n${titulo}\n${corpo}`)) return;
  b.disabled = true; b.textContent = 'Enviando…';
  const { data: av, error } = await sb.from('push_avisos').insert({ titulo, corpo, link: '/minha.html' }).select('id').single();
  if (error) { b.disabled = false; b.textContent = 'Enviar para todos'; return toast('Erro: ' + error.message); }
  const { data, error: e2 } = await sb.functions.invoke('avisos-celular', { body: { aviso_id: av.id } });
  b.disabled = false; b.textContent = 'Enviar para todos';
  if (e2 || !data?.ok) return toast('O aviso foi salvo, mas não consegui enviar agora. Tente de novo mais tarde.');
  $('#ap-titulo').value = ''; $('#ap-corpo').value = '';
  toast(`Aviso enviado para ${data.enviados} ${data.enviados === 1 ? 'celular' : 'celulares'}. 🙌`);
});
