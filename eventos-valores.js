// Valores das inscrições por evento (usado pela página inscricao.html e pela aba Inscrições).
// faixas: [até N pessoas, valor em R$]; a última faixa vale para "acima disso".
// Para um evento sem valor, é só não colocar aqui.
const EVENTOS_VALORES = {
  'jantar-2026': {
    faixas: [[3, 30], [Infinity, 50]],
    textos: ['Família até 3 pessoas: R$ 30,00', 'Família acima de 3 pessoas: R$ 50,00'],
    publico: 'Para membros e congregados da Somos Um',
  },
};
function eventoValor(codigo, pessoas) {
  const v = EVENTOS_VALORES[codigo];
  if (!v) return null;
  const f = v.faixas.find(([ate]) => pessoas <= ate);
  return f ? f[1] : null;
}
const reais = (n) => 'R$ ' + Number(n).toFixed(2).replace('.', ',');
