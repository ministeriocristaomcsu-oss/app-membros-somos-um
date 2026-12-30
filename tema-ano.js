// Tema da igreja em cada ano (28/12/2026): nome, versículo e visual das páginas dos membros.
// O visual novo entra SOZINHO em 01/01/2027 (data do aparelho). Para ver antes: minha.html?ano=2027
// Mudou o tema ou a campanha do mês? É só aqui. (A mensagem de Ano Novo tem o tema em FESTA_TEMAS, no festas-datas.js,
// porque o aviso do celular também lê de lá.)
// Carregado no <head>, antes de aparecer qualquer coisa, para a página não piscar com o visual antigo.
const ANO_TEMAS = {
  2026: { nome: 'FRUTIFICAR' },
  2027: { nome: 'Ano do Propósito', trecho: 'segundo o seu próprio propósito e graça', ref: '2 Timóteo 1:9',
    campanhas: { 1: 'Janeiro Profético' } }, // número do mês: nome
};
const anoHoje = () => { const p = /[?&]ano=(20\d\d)\b/.exec(location.search); return p ? +p[1] : new Date().getFullYear(); };
// Ano sem tema cadastrado usa o último que existe
const anoTema = (ano = anoHoje()) => ANO_TEMAS[ano] || ANO_TEMAS[Math.max(...Object.keys(ANO_TEMAS).map(Number).filter((a) => a <= ano))] || ANO_TEMAS[2026];
const anoNovoVisual = () => anoHoje() >= 2027;

if (anoNovoVisual() && document.querySelector('link[href^="tema-2027.css"]')) {
  document.documentElement.classList.add('a27');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', matchMedia('(prefers-color-scheme: dark)').matches ? '#121011' : '#F4F3F2');
  document.addEventListener('DOMContentLoaded', () => {
    const cab = document.querySelector('body > header'), t = anoTema(), ano = anoHoje();
    if (!cab || !t.ref) return;
    const mes = new Date().getFullYear() === ano ? new Date().getMonth() + 1 : 1, camp = (t.campanhas || {})[mes];
    const d = document.createElement('div');
    d.className = 'ano-tema';
    d.innerHTML = `<b>${ano}, o ${t.nome}</b>${document.getElementById('ola') ? `<span>“${t.trecho}” <em>${t.ref}</em></span>` : ''}${camp ? `<i>${camp}</i>` : ''}`;
    cab.appendChild(d);
    // A linha do ano: vem de fora da página e termina na mão da logo
    cab.querySelector('.logo-topo')?.insertAdjacentHTML('afterbegin', '<svg class="ano-linha" viewBox="0 0 1000 120" aria-hidden="true"><path d="M1000 42 C 700 42 420 52 220 44 C 90 40 16 32 6 4"/></svg>');
  });
}

// Celular guarda a página aberta de um dia para o outro: ao voltar em outro dia, abre de novo para trazer a leitura do dia
// e o visual do ano (30/12/2026). Só na Minha Somos Um e na agenda, e nunca se a pessoa deixou algo escrito sem enviar
// (a Carta do Propósito não conta: o rascunho dela já fica guardado no aparelho).
if (/\/(minha|agenda)(\.html)?$/.test(location.pathname)) {
  const dia = new Date().toDateString();
  let campo = null;
  document.addEventListener('input', (e) => { if (!e.target.closest('#bloco-carta')) campo = e.target; }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || new Date().toDateString() === dia || !navigator.onLine) return;
    if (campo && campo.isConnected && campo.value) return;
    location.reload();
  });
}
