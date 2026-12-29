// Verificação em duas etapas: além da senha, um código que o celular gera (Google Autenticador, Senhas do iPhone...).
// Quem manda é o banco (supabase/sql/2026-12-27-duas-etapas.sql): sem a segunda etapa ele não entrega nada.
// Aqui ficam só as telas. lider.html, listagem.html, patrimonio.html e certificado.html usam só o etapaPendente().

// '' = nada a fazer; 'codigo' = digitar o código; 'ligar' = administrador que ainda não ligou a proteção
async function etapaPendente() {
  const { data, error } = await sb.rpc('duas_etapas_situacao');
  if (error?.code === 'PGRST202') return ''; // o SQL ainda não foi rodado
  if (error) throw error;
  return data.ok ? '' : data.ligada ? 'codigo' : 'ligar';
}

const deTela = () => $('#duas-etapas');
function deMostrar(html) {
  ['#login', '#sem-acesso', '#sem-conexao', '#app'].forEach((s) => $(s).classList.add('oculto'));
  $('#sair').classList.remove('oculto');
  deTela().innerHTML = html + '<div id="de-erro" class="aviso oculto" role="alert"></div>';
  deTela().classList.remove('oculto'); window.scrollTo(0, 0);
}
function deErro(t) { const e = $('#de-erro'); e.textContent = t; e.classList.toggle('oculto', !t); }
function deMotivo(error) {
  if (/fetch|network|load failed/i.test(error.message)) return 'Sem conexão agora. Veja a internet e tente de novo.';
  if (error.status === 429 || error.code === 'PT429') return 'Muitas tentativas. Espere alguns minutos e tente de novo.';
  if (error.code === 'mfa_verification_failed' || error.code === 'mfa_challenge_expired') return 'Esse código não deu certo. Espere aparecer o próximo número no celular e digite de novo. Se continuar, confira se a hora do celular está no automático.';
  return 'Não deu certo agora: ' + error.message;
}
const deCampo = (rotulo) => `<label for="de-codigo">${rotulo}</label>
  <input id="de-codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000000" class="de-codigo">`;
// Confere o código de 6 números; devolve true se passou
async function deConferir(factorId) {
  const code = $('#de-codigo').value.replace(/\D/g, '');
  if (code.length !== 6) { deErro('Digite os 6 números que aparecem no celular.'); return false; }
  deErro('');
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) { deErro(deMotivo(error)); $('#de-codigo').value = ''; $('#de-codigo').focus(); return false; }
  return true;
}
// Botão + Enter, sem deixar tocar duas vezes
function deAcao(botao, fazer, campo) {
  const b = $(botao);
  b.onclick = async () => { if (b.disabled) return; b.disabled = true; try { await fazer(); } catch (e) { deErro(deMotivo(e)); } finally { b.disabled = false; } };
  if (campo) $(campo).onkeydown = (e) => { if (e.key === 'Enter') b.click(); };
}

// Cada vez que entra com a senha
async function dePedirCodigo(depois) {
  deMostrar(`<h2>Digite o código do celular</h2>
    <p class="dica">Abra o aplicativo autenticador no seu celular e digite os 6 números que aparecem em <b>Somos Um</b>.</p>
    ${deCampo('Código de 6 números')}
    <div class="acoes"><button class="btn btn-pri" id="de-ok">Entrar</button></div>
    <div class="acoes"><button class="btn btn-sec" id="de-perdi">Perdi o celular</button></div>`);
  deAcao('#de-ok', async () => {
    const { data, error } = await sb.auth.mfa.listFactors();
    if (error) return deErro(deMotivo(error));
    if (!data.totp.length) return location.reload(); // a proteção foi zerada enquanto a tela estava aberta
    // Com mais de um celular ligado, o código pode ser de qualquer um deles
    const digitado = $('#de-codigo').value;
    for (const f of data.totp) {
      $('#de-codigo').value = digitado;
      if (await deConferir(f.id)) return depois();
    }
  }, '#de-codigo');
  $('#de-perdi').onclick = () => deEmergencia(depois);
  $('#de-codigo').focus();
}

function deEmergencia(depois) {
  deMostrar(`<h2>Perdi o celular</h2>
    <p class="dica">Digite o <b>código de emergência</b> que você guardou quando ligou a proteção. Ele vale uma vez só. Depois, você liga a proteção no celular novo.</p>
    <label for="de-emerg">Código de emergência</label>
    <input id="de-emerg" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX">
    <div class="acoes"><button class="btn btn-pri" id="de-ok">Usar o código</button><button class="btn btn-sec" id="de-voltar">Voltar</button></div>
    <p class="dica" style="margin-top:14px">Não achou o código? Peça para outro administrador abrir <b>Ajustes → Acessos</b> e tocar em <b>Perdeu o celular</b> ao lado do seu nome.</p>`);
  deAcao('#de-ok', async () => {
    if ($('#de-emerg').value.replace(/[^a-z0-9]/gi, '').length !== 16) return deErro('O código de emergência tem 16 letras e números.');
    const { data, error } = await sb.rpc('duas_etapas_usar_codigo', { p_codigo: $('#de-emerg').value });
    if (error) return deErro(deMotivo(error));
    if (!data) return deErro('Esse código não confere. Veja se é o mais recente que você guardou.');
    deLigar(depois);
  }, '#de-emerg');
  $('#de-voltar').onclick = () => dePedirCodigo(depois);
}

// Ligar a proteção (ou trocar de celular). "voltar" só existe quando a pessoa pode deixar para depois
async function deLigar(depois, voltar) {
  deMostrar('<p class="dica">Preparando...</p>');
  const falhou = (error) => {
    deMostrar(`<h2>Proteger o seu acesso</h2><p class="dica">Não consegui preparar agora.</p><div class="acoes"><button class="btn btn-pri" id="de-denovo">Tentar de novo</button>${voltar ? '<button class="btn btn-sec" id="de-voltar">Voltar</button>' : ''}</div>`);
    deErro(deMotivo(error)); $('#de-denovo').onclick = () => deLigar(depois, voltar); if (voltar) $('#de-voltar').onclick = voltar;
  };
  const lista = await sb.auth.mfa.listFactors();
  if (lista.error) return falhou(lista.error);
  // Tentativas que ficaram pela metade atrapalham a nova
  for (const f of lista.data.all.filter((x) => x.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', issuer: 'Somos Um', friendlyName: 'Celular ' + new Date().toISOString() });
  if (error) return falhou(error);
  const celular = matchMedia('(pointer: coarse)').matches, iphone = /iPhone|iPad/.test(navigator.userAgent);
  const svg = data.totp.qr_code.slice(data.totp.qr_code.indexOf(',') + 1);
  const qr = `<img alt="QR code para ler com o aplicativo autenticador" src="data:image/svg+xml,${encodeURIComponent(svg)}" class="de-qr">`;
  const chave = `<p class="dica">Se pedir uma <b>chave</b>, use esta:</p><div class="de-chave" id="de-chave">${esc(data.totp.secret)}</div>
    <div class="acoes"><button class="btn btn-sec" id="de-copiar">Copiar a chave</button></div>`;
  const loja = iphone ? 'https://apps.apple.com/br/app/google-authenticator/id388497605' : 'https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2';
  deMostrar(`<h2>Proteger o seu acesso</h2>
    <p class="dica">Além da senha, o app vai pedir um código que só o seu celular mostra. Assim, ninguém entra só por descobrir a sua senha. Leva uns 3 minutos e é grátis.</p>
    <h3>1. Instale o aplicativo no celular</h3>
    <p class="dica">Procure <b>Google Authenticator</b> na loja do celular${celular ? ` ou <a href="${loja}" target="_blank" rel="noopener">toque aqui</a>` : ''}. Se já tem um autenticador, pode usar o mesmo.</p>
    <h3>2. Adicione o Somos Um nele</h3>
    ${celular ? `<p class="dica">Toque no botão abaixo. Se o autenticador não abrir sozinho, copie a chave, abra o aplicativo, toque em <b>+</b> e em <b>Inserir chave de configuração</b>.</p>
      <div class="acoes"><a class="btn btn-pri" id="de-abrir" href="${esc(data.totp.uri)}">Abrir no autenticador</a></div>${chave}
      <details><summary>Quero ler o QR code com outro celular</summary>${qr}</details>`
    : `<p class="dica">No aplicativo, toque em <b>+</b>, depois em <b>Ler código QR</b>, e aponte a câmera para cá:</p>${qr}<details><summary>Não consigo ler o QR code</summary>${chave}</details>`}
    <h3>3. Digite o código que apareceu</h3>
    ${deCampo('Código de 6 números')}
    <div class="acoes"><button class="btn btn-pri" id="de-ok">Ligar a proteção</button>${voltar ? '<button class="btn btn-sec" id="de-voltar">Agora não</button>' : ''}</div>`);
  $('#de-copiar').onclick = () => deCopiar(data.totp.secret, 'Chave copiada.');
  if (voltar) $('#de-voltar').onclick = async () => { await sb.auth.mfa.unenroll({ factorId: data.id }); voltar(); };
  deAcao('#de-ok', async () => {
    if (!await deConferir(data.id)) return;
    for (const f of lista.data.totp) await sb.auth.mfa.unenroll({ factorId: f.id }); // trocou de celular: o antigo deixa de valer
    deCodigoNovo(depois);
  }, '#de-codigo');
}
async function deCopiar(texto, aviso) {
  try { await navigator.clipboard.writeText(texto); toast(aviso); } catch (e) { toast('Não consegui copiar. Anote no papel.'); }
}

async function deCodigoNovo(depois) {
  const { data, error } = await sb.rpc('duas_etapas_codigo_novo');
  if (error) {
    deMostrar('<h2>Proteção ligada ✅</h2><p class="dica">Só faltou criar o seu código de emergência.</p><div class="acoes"><button class="btn btn-pri" id="de-denovo">Tentar de novo</button><button class="btn btn-sec" id="de-seguir">Deixar para depois</button></div>');
    deErro(deMotivo(error)); $('#de-denovo').onclick = () => deCodigoNovo(depois); $('#de-seguir').onclick = depois; return;
  }
  deMostrar(`<h2>Guarde o seu código de emergência</h2>
    <p class="dica">Se você perder o celular, é com este código que você entra. <b>Ele não aparece de novo.</b> Anote num papel e guarde em casa, longe do celular.</p>
    <div class="de-chave" id="de-emergencia">${esc(data)}</div>
    <div class="acoes"><button class="btn btn-sec" id="de-copiar">Copiar</button></div>
    <label class="check"><input type="checkbox" id="de-guardei"> Já anotei e guardei</label>
    <div class="acoes"><button class="btn btn-pri" id="de-seguir" disabled>Continuar</button></div>`);
  $('#de-copiar').onclick = () => deCopiar(data, 'Código copiado.');
  $('#de-guardei').onchange = (e) => { $('#de-seguir').disabled = !e.target.checked; };
  $('#de-seguir').onclick = depois;
}

// ---------- Ajustes → Acessos ----------
async function renderDuasEtapas() {
  const el = $('#de-cartao'); if (!el) return;
  const { data, error } = await sb.rpc('duas_etapas_situacao');
  if (error) return; // sem o SQL, o quadro não aparece
  const voltar = () => { deTela().classList.add('oculto'); $('#app').classList.remove('oculto'); renderAcessos(); renderDuasEtapas(); };
  el.innerHTML = `<h2>Proteção em duas etapas</h2><div class="card">${data.ligada
    ? `<p style="margin:0"><b>✅ Ligada no seu acesso.</b></p><p class="dica">Ao entrar com a senha, o app pede o código do seu celular.${data.codigo_emergencia ? '' : ' <b>Você ainda não tem um código de emergência: crie agora.</b>'}</p>
      <div class="acoes"><button class="btn btn-sec" id="de-trocar">Trocar de celular</button><button class="btn btn-sec" id="de-novo-codigo">Novo código de emergência</button></div>`
    : `<p style="margin:0"><b>⚠ Ainda desligada no seu acesso.</b></p><p class="dica">Com ela, quem descobrir a sua senha não consegue entrar sem o seu celular.</p>
      <div class="acoes"><button class="btn btn-pri" id="de-ligar">Ligar agora</button></div>`}</div>`;
  if ($('#de-ligar')) $('#de-ligar').onclick = () => deLigar(voltar, voltar);
  if ($('#de-trocar')) $('#de-trocar').onclick = () => deLigar(voltar, voltar);
  if ($('#de-novo-codigo')) $('#de-novo-codigo').onclick = () => { if (confirm('Criar um código de emergência novo? O antigo deixa de valer.')) deCodigoNovo(voltar); };
}
// Na lista de acessos: quem já ligou, e o socorro para quem perdeu o celular
async function deMarcarAcessos(usuarios) {
  if (!estado.souAdmin) return;
  const { data, error } = await sb.rpc('duas_etapas_lista');
  if (error) return;
  const ligada = new Set(data.filter((x) => x.ligada).map((x) => x.email));
  document.querySelectorAll('#acessos [data-de-email]').forEach((el) => {
    const u = usuarios.find((x) => x.email === el.dataset.deEmail);
    if (!u || (!u.administrador && !ligada.has(u.email))) return;
    el.textContent = ligada.has(u.email) ? '🔐 Duas etapas ligada' : '⚠ Falta ligar as duas etapas';
    if (!ligada.has(u.email) || u.email === estado.email) return;
    if (el.dataset.deBotao) return; // duas atualizações ao mesmo tempo não duplicam o botão
    el.dataset.deBotao = '1';
    const b = document.createElement('button'); b.className = 'btn btn-sec'; b.textContent = 'Perdeu o celular';
    b.onclick = async () => {
      if (!confirm(`Só confirme se você falou com ${u.nome || u.email} e tem certeza de que é a pessoa.\n\nO celular antigo deixa de valer, ela sai de todos os aparelhos e liga a proteção de novo quando entrar.`)) return;
      const r = await sb.rpc('duas_etapas_zerar', { p_email: u.email });
      if (r.error) return toast(r.error.code === '42501' ? 'Para ajudar outra pessoa, ligue primeiro a proteção no seu acesso.' : 'Erro: ' + r.error.message);
      toast(r.data ? 'Pronto. Peça para a pessoa entrar de novo com a senha.' : 'Não achei o login dessa pessoa.'); renderAcessos();
    };
    el.closest('.linha').querySelector('.info').after(b);
  });
}
