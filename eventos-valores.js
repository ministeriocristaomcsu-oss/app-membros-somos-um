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

// Formas de pagamento (regra do Anderson, 14/12/2026: valem para TODOS os eventos: inscrições e ofertas)
const FORMAS_PAGAMENTO = [['pix', 'Pix', '📱'], ['dinheiro', 'Dinheiro', '💵'], ['debito', 'Cartão débito', '💳'], ['credito', 'Cartão crédito', '💳']];
const formaPagamentoTexto = (k) => { const f = FORMAS_PAGAMENTO.find((x) => x[0] === k); return f ? f[2] + ' ' + f[1] : ''; };
// Total recebido por forma: [{ forma, valor }] -> "📱 Pix: R$ 100,00 · 💵 Dinheiro: R$ 50,00"
function totaisPorForma(itens) {
  const t = {};
  itens.forEach(({ forma, valor }) => { const k = forma || ''; t[k] = (t[k] || 0) + Number(valor || 0); });
  return Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k ? formaPagamentoTexto(k) : '❓ Sem forma'}: <b>${reais(v)}</b>`).join(' · ');
}
// Botões "Como pagou?" (mesma tela em inscrições e ofertas)
const escolhaFormaHtml = (pergunta, attr, cancelar) => `<div style="margin-top:8px;padding:10px;border:1px solid var(--line);border-radius:10px">
  <div class="sub" style="margin-bottom:6px">${pergunta}</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${FORMAS_PAGAMENTO.map(([k, tx, ic]) => `<button type="button" class="btn btn-pri" ${attr}="${k}">${ic} ${tx}</button>`).join('')}</div>
  <div class="acoes"><button type="button" class="btn btn-sec" ${cancelar} style="width:100%">Cancelar</button></div>
</div>`;
const selectFormaHtml = (cls, atual) => `<select class="${cls}"><option value="">(não informada)</option>${FORMAS_PAGAMENTO.map(([k, tx]) => `<option value="${k}" ${atual === k ? 'selected' : ''}>${tx}</option>`).join('')}</select>`;
