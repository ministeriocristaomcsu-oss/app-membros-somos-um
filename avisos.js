// "Avisos no celular" na Minha Somos Um (18/12/2026): notificações grátis (Web Push).
// O celular gera uma inscrição e ela fica guardada pela função minha_push_salvar (link pessoal).
// Quem manda os avisos é a função avisos-celular (todo dia às 8h e quando um administrador envia um aviso).
// No iPhone só funciona com a página instalada na tela inicial (regra da Apple, iOS 16.4 ou mais novo).
// Usa do minha.html: sb, $, id. Usa do minha.js: mnToast.

const AV_CHAVE_PUBLICA = 'BIvkghcA_min6X0qyGznsSssMUsl59NLDgmmoAoIdiRQwpL2wJivkFQPuG769N7F5PjdcN5uLBQa4Izct8Schwo';

function avBytes(b64) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function minhaAvisos() {
  const caixa = $('#avisos-celular');
  if (!caixa || !id) return;
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const suporta = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pinta = (html) => { caixa.innerHTML = `<div class="card av-card">${html}</div>`; };
  // Quem ainda não ligou vê o sino antes da carteirinha; depois de ligar (ou bloquear) ele fica abaixo dela
  const lugar = (topo) => { const ref = $(topo ? '#carteirinha' : '#checkin'); if (caixa.nextElementSibling !== ref) ref.before(caixa); };

  if (!suporta) {
    if (ios && !instalado) {
      lugar(true);
      pinta('<b>🔔 Receba os avisos da igreja</b><div class="sub">No iPhone, primeiro coloque esta página na tela inicial. Depois abra pelo ícone da mão vermelha e ligue os avisos aqui.</div><button type="button" class="av-botao" id="av-como">Ver o passo a passo</button>');
      $('#av-como').onclick = () => $('#ver-instalar').click(); // abre o quadro "Instalar" mesmo se a pessoa tocou em "Agora não"
    }
    return; // navegador sem suporte: não mostra nada
  }
  let reg;
  try { reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; } catch (e) { return; }
  const atual = await reg.pushManager.getSubscription();

  if (atual && Notification.permission === 'granted') {
    lugar(false);
    pinta('<b>🔔 Avisos ligados</b><div class="sub">Você vai receber aqui: versículo da manhã, aniversário, lembrete da sua escala, o que tem na igreja no dia e quando o culto estiver ao vivo.</div><button type="button" class="av-link" id="av-desligar">Desligar avisos</button>');
    // garante que o banco tem a inscrição (por exemplo, se trocou de pessoa neste aparelho)
    avSalvar(atual);
    $('#av-desligar').onclick = async () => {
      await sb.rpc('minha_push_remover', { p_token: id, p_endpoint: atual.endpoint });
      await atual.unsubscribe().catch(() => {});
      mnToast('Avisos desligados.');
      minhaAvisos();
    };
    return;
  }
  if (Notification.permission === 'denied') {
    lugar(false);
    pinta('<b>🔕 Avisos bloqueados</b><div class="sub">Para receber os avisos da igreja, libere as notificações deste site nas configurações do navegador e volte aqui.</div>');
    return;
  }
  lugar(true);
  pinta(`<div class="av-linha"><span class="av-sino">🔔</span><div><b>Receba os avisos da igreja</b><div class="sub">Versículo da manhã, lembrete da sua escala, aniversário, o que tem no dia e quando o culto estiver ao vivo. Sem custo e sem grupo de WhatsApp.</div></div></div>
    <button type="button" class="av-botao" id="av-ligar">Ligar avisos no celular</button>`);
  $('#av-ligar').onclick = async () => {
    const b = $('#av-ligar'); b.disabled = true; b.textContent = 'Ligando…';
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { minhaAvisos(); return; }
      const ins = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: avBytes(AV_CHAVE_PUBLICA) });
      if (await avSalvar(ins)) { mnToast('Pronto! Os avisos da igreja vão chegar neste celular. 🙌'); minhaAvisos(); return; }
    } catch (e) { /* cai no aviso abaixo */ }
    mnToast('Não consegui ligar agora. Tente de novo em instantes.');
    b.disabled = false; b.textContent = 'Ligar avisos no celular';
  };
}

async function avSalvar(ins) {
  const j = ins.toJSON();
  const { data, error } = await sb.rpc('minha_push_salvar', { p_token: id, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
  return !error && data?.ok;
}
