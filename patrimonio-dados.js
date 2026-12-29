// Listas e contas do inventário patrimonial, usadas na aba Patrimônio (patrimonio.js) e na página de impressão (patrimonio.html).
const PT_CATEGORIAS = { som: '🔊 Som', instrumentos: '🎸 Instrumentos', video: '📽️ Vídeo e luz', moveis: '🪑 Móveis', cozinha: '🍳 Cozinha e cantina', kids: '🧸 Kids', climatizacao: '❄️ Ventilação e ar', informatica: '💻 Informática', ferramentas: '🧰 Ferramentas e limpeza', veiculos: '🚗 Veículos', imoveis: '🏠 Imóveis', outros: '📦 Outros' };
const PT_ESTADOS = { novo: 'Novo', bom: 'Bom', regular: 'Regular', ruim: 'Ruim (precisa de conserto)' };
const PT_SITUACOES = { em_uso: 'Em uso', guardado: 'Guardado', emprestado: 'Emprestado', manutencao: 'No conserto', baixado: 'Baixado' };
const ptSemEmoji = (t) => String(t || '').replace(/^\S+\s/, '');
const ptNumero = (n) => 'SU-' + String(n).padStart(4, '0');
const ptReais = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const ptHoje = () => new Date().toLocaleDateString('en-CA');
const ptNorm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const ptTotal = (lista) => lista.reduce((s, b) => s + Number(b.valor || 0) * b.quantidade, 0);
const ptPessoa = (id, nome, membros) => (id && membros.find((m) => m.id === id)?.nome) || nome || '';

// "1.234,56", "1234.56", "R$ 1.500" -> número; vazio -> null; texto inválido -> NaN
function ptValor(t) {
  let s = String(t ?? '').replace(/R\$|\s/gi, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d{1,9}(\.\d{1,2})?$/.test(s) ? Number(s) : NaN;
}

// Sugere a categoria pelo nome (só na lista colada; dá para trocar depois em cada item)
const PT_PALAVRAS = [
  ['kids', /infantil|kids|brinquedo|pula.?pula/], ['som', /caixa de som|mesa de som|microfone|amplificador|subwoofer|retorno|pedestal|\bcabos?\b/],
  ['instrumentos', /violao|violoes|guitarra|baixo|bateria|teclado(?! (usb|de computador))|piano|cajon|pandeiro|saxofone|violino/],
  ['video', /projetor|datashow|\btvs?\b|televis|camera|telao|refletor|iluminac|tripe/], ['informatica', /computador|notebook|impressora|monitor|roteador|tablet/],
  ['climatizacao', /ventilador|ar.condicionado|climatizador|aquecedor/], ['cozinha', /fogao|geladeira|freezer|panela|cafeteira|micro.?ondas|forno|garrafa termica|bebedouro|prato|talher/],
  ['moveis', /cadeira|mesa|pulpito|banco|armario|estante|sofa|prateleira|balcao/], ['ferramentas', /escada|furadeira|martelo|extensao|vassoura|lavadora|aspirador|cortador/],
  ['veiculos', /\bcarro\b|\bvan\b|\bmoto\b|carretinha|onibus/],
];
const ptAdivinhar = (nome) => (PT_PALAVRAS.find(([, r]) => r.test(ptNorm(nome))) || ['outros'])[0];

// Uma linha por item: "50 cadeiras plásticas", "2x caixa de som R$ 1.200" (o valor é o de cada unidade)
function ptLerLista(txt) {
  const itens = [], ignoradas = [];
  String(txt || '').split('\n').map((l) => l.replace(/^[\s•*-]+/, '').trim()).filter(Boolean).forEach((l) => {
    const v = l.match(/\s*[-–:]?\s*R\$\s*([\d.,]+)\s*$/i);
    const valor = v ? ptValor(v[1]) : null;
    let nome = v ? l.slice(0, v.index) : l, quantidade = 1;
    const q = nome.match(/^(\d{1,5})\s*(?:x\s+|un\.?\s+|unidades?\s+(?:de\s+)?|\s)(?=\S)/i);
    if (q) { quantidade = Number(q[1]); nome = nome.slice(q[0].length); }
    nome = nome.replace(/\s+/g, ' ').trim();
    if (nome.length < 2 || nome.length > 120 || !/\p{L}/u.test(nome) || quantidade < 1 || quantidade > 10000 || Number.isNaN(valor)) return ignoradas.push(l);
    nome = nome[0].toUpperCase() + nome.slice(1);
    itens.push({ nome, quantidade, valor, categoria: ptAdivinhar(nome) });
  });
  return { itens, ignoradas };
}
