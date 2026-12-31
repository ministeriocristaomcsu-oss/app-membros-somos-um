// 22/12/2026 · Carta do Propósito na Minha Somos Um (2027, o Ano do Propósito · 2 Timóteo 1:9).
// Mesmo texto e visual do cartão de papel do Culto da Virada. A pessoa escreve de 31/12/2026 a 31/01/2027,
// a carta fica lacrada (nem ela lê) e abre em 31/12/2027. As datas são conferidas no banco.
// O rascunho fica só neste aparelho; o texto só vai para o banco no "Guardar minha carta".
// SQL 2026-12-22-carta-proposito.sql (minha_carta, minha_carta_guardar). Usa do minha.html: sb, $, esc, id, mnToast.

const caChave = () => 'carta_2027_' + id;
const caRascunho = (t) => {
  try {
    if (t === undefined) return localStorage.getItem(caChave()) || '';
    if (t) localStorage.setItem(caChave(), t); else localStorage.removeItem(caChave());
  } catch (e) { /* sem localStorage */ }
  return '';
};
const caData = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

const caCapa = (nome, miolo) => `<div class="ca-capa">
    <svg class="ca-linha" viewBox="0 0 320 200" preserveAspectRatio="none" aria-hidden="true"><path d="M-4 192 C 60 192 92 178 124 174 C 164 169 170 143 209 142" fill="none" stroke="#CE0A0E" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
    <img class="ca-mao" src="img/mao-somos-um.png" alt="">
    <h3>2027, o Ano<br>do Propósito</h3>
    <p class="ca-de">Esta carta é de <b>${esc(nome)}</b></p>
    ${miolo}
  </div>`;
const CA_VERSO = `<p class="ca-v">“que nos salvou e chamou com uma santa vocação; não segundo as nossas obras, mas segundo o seu próprio <b>propósito</b> e graça que nos foi dada em Cristo Jesus, antes dos tempos dos séculos”</p>
  <p class="ca-k">2 Timóteo 1:9</p>`;

async function minhaCarta() {
  if (!id || !$('#carta')) return;
  const { data: c, error } = await sb.rpc('minha_carta', { p_token: id });
  $('#bloco-carta').hidden = !!error || !c;
  if (error || !c) return;
  // Começou pela entrada rápida do Culto da Virada (/carta) e não terminou: continua daqui, no mesmo aparelho
  if (c.situacao === 'escrever' && !caRascunho()) try {
    const k = 'carta_2027_rapida_' + String(c.nome).trim().split(' ')[0], r = localStorage.getItem(k);
    if (r && !id.startsWith('rapida_')) { caRascunho(r); localStorage.removeItem(k); }
  } catch (e) { /* sem localStorage */ }
  if (c.situacao === 'aberta') {
    $('#carta').innerHTML = caCapa(c.nome, '<p class="ca-s">A sua carta voltou para você. Leia com calma e agradeça a Deus.</p>')
      + `<div class="ca-dentro"><p class="ca-k">Senhor, em 2027 eu quero viver...</p><div class="ca-texto">${esc(c.texto)}</div><p class="ca-s">Escrita em ${esc(caData(c.guardada_em))}</p></div>`;
    return;
  }
  if (c.situacao === 'lacrada') {
    $('#carta').innerHTML = caCapa(c.nome, `<p class="ca-lacre">🔒 Guardada em ${esc(caData(c.guardada_em))}</p>
      <p class="ca-s">Ela abre aqui, só para você, no próximo Culto da Virada, em 31/12/2027.</p>
      ${c.pode_refazer ? '<button type="button" class="ca-link" id="ca-refazer">Quero escrever de novo</button>' : ''}`);
    if (c.pode_refazer) $('#ca-refazer').onclick = () => {
      if (confirm('Escrever uma nova carta? A que está guardada só é trocada quando você guardar a nova.')) caEscrever(c, true);
    };
    return;
  }
  $('#carta').innerHTML = caCapa(c.nome, `<button type="button" class="ca-bt" id="ca-abrir">${caRascunho() ? 'Continuar minha carta' : 'Escrever minha carta'}</button>`);
  $('#ca-abrir').onclick = () => caEscrever(c, false);
}

function caEscrever(c, trocar) {
  $('#carta').innerHTML = caCapa(c.nome, '') + `<div class="ca-dentro">
      ${CA_VERSO}
      <h4>Para o que Deus está me chamando em 2027?</h4>
      <p class="ca-s">Não é uma lista de metas, é uma resposta a Deus. Escreva com calma e em oração.</p>
      <label class="ca-k" for="ca-txt">Senhor, em 2027 eu quero viver...</label>
      <textarea id="ca-txt" class="ca-texto" rows="9" maxlength="4000"></textarea>
      <p class="ca-s">🔒 Depois de guardada, a carta fica lacrada até 31/12/2027. O texto não aparece para a secretaria nem para o pastor, e nem você consegue ler antes.</p>
      <button type="button" class="ca-bt" id="ca-guardar">Guardar minha carta</button>
      <button type="button" class="ca-link" id="ca-depois">Terminar depois</button>
    </div>`;
  const txt = $('#ca-txt');
  txt.value = caRascunho();
  const crescer = () => { txt.style.height = 'auto'; txt.style.height = txt.scrollHeight + 'px'; };
  crescer();
  txt.oninput = () => { caRascunho(txt.value); crescer(); };
  $('#ca-depois').onclick = () => { if (txt.value.trim()) mnToast('O rascunho ficou salvo neste celular.'); minhaCarta(); };
  $('#ca-guardar').onclick = async () => {
    if (txt.value.trim().length < 3) { mnToast('Escreva a sua carta antes de guardar.'); txt.focus(); return; }
    if (!confirm('Guardar a carta? Ela fica lacrada até 31/12/2027.')) return;
    const b = $('#ca-guardar');
    b.disabled = true;
    const { data: r, error } = await sb.rpc('minha_carta_guardar', { p_token: id, p_texto: txt.value, p_trocar: trocar });
    if (r?.ok) {
      caRascunho('');
      mnToast('Carta guardada. Que Deus cumpra o propósito dele em você! 🙏');
    } else {
      b.disabled = false;
      mnToast(r?.erro === 'prazo' ? 'O prazo para guardar a carta terminou.' : r?.erro === 'ja_tem' ? 'Você já tem uma carta guardada.' : 'Não consegui guardar agora. O texto continua salvo neste celular.');
      if (error || r?.erro !== 'ja_tem') return;
    }
    await minhaCarta();
    $('#bloco-carta').scrollIntoView({ block: 'start' });
  };
  $('.ca-dentro').scrollIntoView({ block: 'start', behavior: 'smooth' });
}
