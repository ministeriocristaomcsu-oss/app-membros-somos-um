// 28/12/2026 · Leitura do Ano do Propósito na Minha Somos Um (2027 · 2 Timóteo 1:9).
// 01/01 a 07/02: uma leitura por DIA (Janeiro Profético + 21 dias do Propósito, 18/01 a 07/02).
// 08/02 a 31/12: uma leitura por SEMANA (segunda a domingo), com o tema do mês.
// É separada do plano de 365 capítulos (ideias.js), que continua igual.
// O "Já li" fica só neste aparelho (sem banco). Textos conferidos na NVI do Bible Gateway.
//
// DESLIGADA até o pastor aprovar a lista: para ligar, troque para true. Prévia: minha.html?ano=2027&leitura=1 (e &dia=2027-05-03).
const LA_LIGADA = false;

const LA_DIARIAS = [ // [tema, [leitura, para guardar]...] a partir de 01/01/2027, um por dia
  ['Deus faz coisa nova', ['Isaías 43:16-21', 'Deus abre caminho no deserto.'], ['Lamentações 3:19-26', 'Misericórdia nova a cada manhã.'], ['2 Coríntios 5:14-21', 'Em Cristo, nova criação.']],
  ['Deus fala', ['1 Samuel 3:1-10', '“Fala, pois o teu servo está ouvindo.”'], ['Jeremias 1:4-12', 'Deus vigia para cumprir a sua palavra.'], ['Isaías 6:1-8', '“Eis-me aqui. Envia-me!”'],
    ['Amós 3:1-8', 'Deus revela o seu plano aos profetas.'], ['Hebreus 1:1-4', 'Deus nos falou por meio do Filho.'], ['2 Pedro 1:16-21', 'A profecia vem do Espírito Santo.'], ['João 10:14-30', 'As ovelhas ouvem a voz do Pastor.']],
  ['O Espírito prometido', ['Joel 2:23-32', 'O Espírito derramado sobre todos.'], ['Atos 2:14-21', 'A promessa de Joel se cumpre.'], ['Ezequiel 37:1-14', 'Deus dá vida aos ossos secos.'],
    ['Isaías 61:1-4', 'Boas notícias aos pobres.'], ['Lucas 4:14-21', '“Hoje se cumpriu a Escritura.”'], ['1 Coríntios 14:1-5', 'Profecia que edifica, encoraja e consola.'], ['1 Tessalonicenses 5:16-24', 'Provar tudo e ficar com o que é bom.']],
  ['Chamados com propósito', ['2 Timóteo 1:3-14', 'O versículo do nosso ano.'], ['Efésios 1:3-14', 'Escolhidos conforme o plano de Deus.'], ['Jeremias 29:10-14', 'Esperança para um povo no exílio.'],
    ['Romanos 8:26-30', 'Chamados de acordo com o seu propósito.'], ['Efésios 2:1-10', 'Salvos pela graça para boas obras.'], ['Ester 4:10-17', '“Para um momento como este.”'], ['Salmos 138', '“O Senhor cumprirá o seu propósito para comigo!”']],
  ['Andar no propósito', ['Habacuque 2:1-4', 'A visão tem tempo certo.'], ['Isaías 55:6-11', 'A palavra de Deus não volta vazia.'], ['Josué 1:1-9', '“Seja forte e corajoso!”'],
    ['Filipenses 3:12-16', 'Prosseguir para o alvo.'], ['Hebreus 12:1-3', 'Correr com perseverança.'], ['Miquéias 6:6-8', 'Justiça, fidelidade e humildade.'], ['Mateus 28:16-20', 'Enviados a todas as nações.']],
  ['A carta do ano', ['2 Timóteo 1', 'Reavivar o dom de Deus.'], ['2 Timóteo 2:1-13', 'Fortes na graça.'], ['2 Timóteo 2:14-26', 'Úteis para o Senhor.'], ['2 Timóteo 3', 'Firmes na Escritura.'],
    ['2 Timóteo 4:1-8', 'Combater o bom combate e guardar a fé.'], ['1 Pedro 4:7-11', 'Dons para servir uns aos outros.'], ['1 Coríntios 11:23-29', 'A mesa do Senhor.']],
];
const LA_SEMANAIS = [ // a partir de segunda, 08/02/2027, um por semana
  ['Fevereiro · Salvos para boas obras', ['Tito 3:3-8', 'Salvos pela misericórdia, dedicados ao bem.'], ['Tiago 2:14-26', 'Fé que aparece nas obras.'], ['Mateus 5:13-16', 'Sal da terra e luz do mundo.']],
  ['Março · A morte foi vencida', ['2 Timóteo 1:8-14', 'Sem vergonha do evangelho.'], ['João 11:17-44', 'Jesus chama Lázaro para fora.'], ['1 Pedro 1:3-9', 'Uma esperança viva.'],
    ['Mateus 27:45-28:10', 'Da cruz ao túmulo vazio.'], ['1 Coríntios 15:1-22', 'Em Cristo todos serão vivificados.']],
  ['Abril · Chamados pelo nome', ['Isaías 43:1-7', 'Deus conhece você pelo nome.'], ['Êxodo 3:1-15', 'Deus chama Moisés na sarça.'], ['Lucas 5:1-11', 'Eles deixaram tudo e o seguiram.'], ['Lucas 19:1-10', 'Jesus chama Zaqueu pelo nome.']],
  ['Maio · A fé que passa de mãe para filho', ['2 Timóteo 1:3-7', 'A fé de Loide, Eunice e Timóteo.'], ['1 Samuel 1:9-28', 'Ana ora e entrega Samuel.'], ['Deuteronômio 6:4-9', 'A Palavra ensinada em casa.'], ['Rute 1:6-18', 'Rute escolhe o Deus de Noemi.']],
  ['Junho · Somos Um', ['João 17:20-26', 'Jesus ora pela nossa união.'], ['Atos 2:42-47', 'A igreja que partilha a vida.'], ['Salmos 133', 'Irmãos que vivem em união.'], ['Efésios 4:1-16', 'Um só corpo que cresce em amor.'], ['1 Coríntios 12:12-27', 'Cada membro faz falta.']],
  ['Julho · Fortes na graça', ['2 Timóteo 2:1-7', 'A força vem da graça.'], ['2 Coríntios 12:7-10', 'Fraco, mas forte em Cristo.'], ['Efésios 6:10-20', 'A armadura de Deus.'], ['Isaías 40:27-31', 'Deus renova as nossas forças.']],
  ['Agosto · Dons que servem', ['Romanos 12:1-8', 'Dons diferentes, um só corpo.'], ['1 Coríntios 12:1-11', 'O Espírito distribui os dons.'], ['Mateus 25:14-30', 'Fiéis com o que recebemos.'], ['João 13:1-17', 'Jesus lava os pés dos discípulos.']],
  ['Setembro · Firmes na Palavra', ['2 Timóteo 3:10-17', 'A Escritura nos prepara.'], ['Salmos 119:9-16', 'A Palavra guardada no coração.'], ['Mateus 7:24-29', 'A casa sobre a rocha.'], ['Neemias 8:1-12', 'O povo ouve e entende a Palavra.'], ['Tiago 1:19-27', 'Ouvir e praticar.']],
  ['Outubro · A próxima geração', ['Salmos 78:1-8', 'Contar aos filhos o que Deus fez.'], ['Marcos 10:13-16', 'Jesus abençoa as crianças.'], ['Josué 4:1-7', 'Pedras para os filhos perguntarem.'], ['1 Timóteo 4:11-16', 'Jovem, e exemplo para todos.']],
  ['Novembro · Enviados', ['Mateus 9:35-38', 'A colheita é grande.'], ['Lucas 10:1-11', 'Enviados de dois em dois.'], ['Atos 1:6-11', 'Testemunhas até os confins da terra.'], ['Romanos 10:8-15', 'Belos são os pés de quem anuncia.']],
  ['Dezembro · Guardei a fé', ['2 Timóteo 4:1-8', 'Terminar bem a corrida.'], ['Hebreus 11:1-16', 'Os que viveram pela fé.'], ['Isaías 9:2-7', 'Um menino nos nasceu.'], ['Lucas 2:1-20', 'O nascimento de Jesus.'], ['Salmos 90', 'Ensina-nos a contar os nossos dias.']],
];

const laTxt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Lista do ano já com as datas: { dia (começo), ref, guardar, tema, semanal }
const LA_LISTA = (() => {
  const l = []; let d = new Date(2027, 0, 1);
  const por = (grupos, passo) => grupos.forEach(([tema, ...itens]) => itens.forEach(([ref, guardar]) => { l.push({ dia: laTxt(d), ref, guardar, tema, semanal: passo === 7 }); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + passo); }));
  por(LA_DIARIAS, 1); por(LA_SEMANAIS, 7);
  return l;
})();

function leituraAno() {
  const caixa = document.getElementById('leitura-ano'), q = new URLSearchParams(location.search);
  if (!caixa || !(LA_LIGADA || q.get('leitura') === '1')) return;
  const hojeReal = laTxt(new Date());
  const hoje = /^2027-\d\d-\d\d$/.test(q.get('dia') || '') ? q.get('dia') : hojeReal < '2027-01-01' && anoHoje() === 2027 ? '2027-01-01' : hojeReal;
  if (hoje < '2027-01-01' || hoje > '2027-12-31') return;
  window.leituraAnoAtiva = true; // o plano de 365 capítulos muda de rótulo, para não haver duas "leituras de hoje"
  const atual = LA_LISTA.filter((x) => x.dia <= hoje).pop();
  const grupo = LA_LISTA.filter((x) => x.tema === atual.tema);
  const chave = `leitura_2027_${(id || 'geral').slice(0, 8)}`; // dois membros no mesmo celular não se misturam
  let lidas = [];
  try { lidas = JSON.parse(localStorage.getItem(chave) || '[]'); } catch (e) { /* sem localStorage */ }
  let ver = atual;
  const dm = (t) => `${t.slice(8)}/${t.slice(5, 7)}`;
  const nomeDia = (x) => (x.semanal ? `semana de ${dm(x.dia)}` : `dia ${dm(x.dia)}`);
  const desenhar = () => {
    const li = lidas.includes(ver.dia), rot = ver === atual ? (ver.semanal ? 'Leitura da semana' : 'Leitura de hoje') : `Leitura da ${nomeDia(ver)}`.replace('da dia', 'do dia');
    const camp = ver.dia < '2027-02-01' ? 'Janeiro Profético · ' : '';
    caixa.innerHTML = `<div class="card la">
      <div class="la-tema">${esc(camp + ver.tema)}</div>
      <div class="la-rot">${esc(rot)}</div>
      <h3>${esc(ver.ref)}</h3>
      <p class="la-guardar">${esc(ver.guardar)}</p>
      <div class="la-acoes"><a class="bt r" href="https://www.biblegateway.com/passage/?search=${encodeURIComponent(ver.ref)}&version=NVI-PT" target="_blank" rel="noopener">Ler agora</a>
        <button type="button" class="bt la-li" aria-pressed="${li}">${li ? '✓ Lida' : 'Já li'}</button></div>
      <div class="la-dias" role="group" aria-label="${ver.semanal ? 'Leituras do mês' : 'Leituras da semana'}">${grupo.map((x) => `<button type="button" data-dia="${x.dia}" class="${lidas.includes(x.dia) ? 'ok' : ''}${x === ver ? ' on' : ''}" ${x.dia > hoje ? 'disabled' : ''} aria-label="${esc(nomeDia(x))}: ${esc(x.ref)}${lidas.includes(x.dia) ? ', lida' : ''}" ${x === ver ? 'aria-current="true"' : ''}>${lidas.includes(x.dia) ? '✓' : x.dia.slice(8)}</button>`).join('')}</div>
    </div>`;
    caixa.querySelector('.la-li').onclick = () => {
      lidas = li ? lidas.filter((d) => d !== ver.dia) : [...lidas, ver.dia];
      try { localStorage.setItem(chave, JSON.stringify(lidas)); } catch (e) { /* sem localStorage */ }
      desenhar();
      caixa.querySelector('.la-li').focus({ preventScroll: true });
    };
    caixa.querySelectorAll('.la-dias button').forEach((b) => { b.onclick = () => { ver = grupo.find((x) => x.dia === b.dataset.dia); desenhar(); caixa.querySelector('.la-dias .on').focus({ preventScroll: true }); }; });
  };
  desenhar();
}
document.addEventListener('DOMContentLoaded', leituraAno);
