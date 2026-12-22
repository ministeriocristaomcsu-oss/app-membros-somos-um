// "Frequenta a igreja desde": data que pode ser completa, só mês e ano ou só o ano (quem não lembra o dia).
// Guardada como texto em membros.frequenta_desde: '2022-03-12', '2022-03' ou '2022'.
// Usado na ficha (index.html), no link de atualização (atualizar.html) e na linha do tempo (cuidado.js).
const FREQ_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const FREQ_FUNDACAO = '2021-06-21'; // dia em que a Somos Um nasceu: ninguém frequenta desde antes disso

// Os três campos (dia, mês e ano). p = começo dos ids, para não repetir na página.
function freqCampos(p, valor) {
  const [a = '', m = '', d = ''] = String(valor || '').split('-');
  const anos = [];
  for (let n = new Date().getFullYear(); n >= +FREQ_FUNDACAO.slice(0, 4); n--) anos.push(String(n));
  if (/^\d{4}$/.test(a) && !anos.includes(a)) anos.push(a); // não perde o que já estava gravado
  return `<div style="display:grid;grid-template-columns:minmax(0,3fr) minmax(0,5fr) minmax(0,4fr);gap:0 8px">
    <input id="${p}-dia" inputmode="numeric" maxlength="2" placeholder="Dia" aria-label="Dia" value="${d ? +d : ''}">
    <select id="${p}-mes" aria-label="Mês"><option value="">Mês</option>${FREQ_MESES.map((n, i) => { const v = String(i + 1).padStart(2, '0'); return `<option value="${v}" ${v === m ? 'selected' : ''}>${n}</option>`; }).join('')}</select>
    <select id="${p}-ano" aria-label="Ano"><option value="">Ano</option>${anos.map((n) => `<option ${n === a ? 'selected' : ''}>${n}</option>`).join('')}</select>
  </div>`;
}
// Lê os campos: { valor: '2022-03' ou null, erro: '' ou a frase para mostrar }
function freqLer(p, nascimento) {
  const v = (c) => document.getElementById(`${p}-${c}`).value.trim();
  return freqMontar(v('dia'), v('mes'), v('ano'), nascimento);
}
function freqMontar(dia, mes, ano, nascimento) {
  const erro = (t) => ({ valor: null, erro: `Frequenta a igreja desde: ${t}` });
  if (!dia && !mes && !ano) return { valor: null, erro: '' };
  if (!/^\d{4}$/.test(ano)) return erro('escolha o ano.');
  if (dia && !mes) return erro('escolha o mês ou deixe o dia em branco.');
  let valor = mes ? `${ano}-${mes}` : ano;
  if (dia) {
    if (!/^\d{1,2}$/.test(dia) || +dia < 1 || +dia > new Date(+ano, +mes, 0).getDate()) return erro('esse dia não existe nesse mês.');
    valor += '-' + dia.padStart(2, '0');
  }
  if (valor > new Date().toLocaleDateString('en-CA').slice(0, valor.length)) return erro('a data está no futuro.');
  if (valor < FREQ_FUNDACAO.slice(0, valor.length)) return erro('a Somos Um nasceu em 21/06/2021, escolha uma data a partir desse dia.');
  if (nascimento && valor < nascimento.slice(0, valor.length)) return erro('a data é antes do nascimento.');
  return { valor, erro: '' };
}
// Para mostrar: 12/03/2022, março de 2022 ou 2022
function freqTexto(valor) {
  const [a, m, d] = String(valor || '').split('-');
  return d ? `${d}/${m}/${a}` : m ? `${FREQ_MESES[+m - 1]} de ${a}` : a;
}
