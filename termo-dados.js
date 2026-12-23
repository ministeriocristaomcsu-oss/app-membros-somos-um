// Termo de doação (23/12/2026): textos, folha do documento, campo de assinatura e PDF.
// Usado na aba Termos (termos.js) e na página de assinatura (termo.html). Precisa de patrimonio-dados.js.
const TD_IGREJA = { nome: 'Ministério Cristão Somos Um', cnpj: '50.959.252/0001-10', endereco: 'Rua Jerônimo Alberti, 204, Arruda, Colombo - PR' };
const TD_TIPOS = { recebida: '📥 A igreja recebe', entregue: '📤 A igreja doa' };
const tdNumero = (n) => 'Nº ' + String(n).padStart(4, '0');
const tdEsc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tdData = (iso) => String(iso || '').slice(0, 10).split('-').reverse().join('/');
const tdDataHora = (t) => new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });

// Cláusulas do modelo. O texto é copiado para dentro de cada termo ao salvar: mudar aqui só vale para os próximos.
const TD_CLAUSULAS = {
  recebida: [
    'O(A) DOADOR(A) declara que é o(a) legítimo(a) dono(a) dos bens listados neste termo, que eles estão livres de dívidas ou de qualquer impedimento, e que os doa à igreja de livre vontade, de forma gratuita e sem impor condições.',
    'A IGREJA aceita a doação. Os bens passam a ser dela na data da entrega informada neste termo, no estado em que se encontram.',
    'A IGREJA usará os bens nas suas atividades e poderá, conforme a necessidade, emprestá-los, trocá-los, vendê-los ou doá-los.',
    'Esta doação é definitiva e não gera pagamento, devolução, cargo ou qualquer vantagem ao(à) DOADOR(A), salvo os casos previstos em lei.',
  ],
  entregue: [
    'A IGREJA declara que é a legítima dona dos bens listados neste termo, que eles estão livres de dívidas ou de qualquer impedimento, e que os doa de forma gratuita e sem impor condições.',
    'O(A) RECEBEDOR(A) aceita a doação e confirma o recebimento dos bens na data da entrega informada neste termo, no estado em que se encontram, depois de conferi-los.',
    'A partir da entrega, os bens passam a ser do(a) RECEBEDOR(A), que assume a guarda, o uso, o transporte e a manutenção.',
    'Esta doação é definitiva e não gera pagamento nem obrigação de contrapartida, salvo os casos previstos em lei.',
  ],
  comuns: [
    'Os dados pessoais deste termo são usados só para registrar esta doação e ficam guardados com a igreja, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).',
    'As partes aceitam a assinatura eletrônica deste termo como válida (art. 10, § 2º, da Medida Provisória nº 2.200-2/2001). Ficam registrados o traço da assinatura, a data, a hora, o endereço de internet (IP) e o aparelho usado por quem assina pelo link.',
  ],
};
const tdTexto = (tipo) => [...TD_CLAUSULAS[tipo], ...TD_CLAUSULAS.comuns].map((c, i) => `${i + 1}. ${c}`).join('\n');

// CPF ou CNPJ (inclusive o CNPJ novo, com letras). Devolve só os caracteres, ou '' se for inválido.
function tdDocumento(t) {
  const d = String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  const dv = (s, pesos) => { const r = pesos.reduce((x, p, i) => x + (s.charCodeAt(i) - 48) * p, 0) % 11; return r < 2 ? 0 : 11 - r; };
  if (/^(.)\1+$/.test(d)) return '';
  if (/^\d{11}$/.test(d)) { const p = [10, 9, 8, 7, 6, 5, 4, 3, 2]; return dv(d, p) === +d[9] && dv(d, [11, ...p]) === +d[10] ? d : ''; }
  if (/^[0-9A-Z]{12}\d{2}$/.test(d)) { const p = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; return dv(d, p) === +d[12] && dv(d, [6, ...p]) === +d[13] ? d : ''; }
  return '';
}
const tdFormataDoc = (d) => (d.length === 11 ? d.replace(/(...)(...)(...)(..)/, '$1.$2.$3-$4') : d.replace(/(..)(...)(...)(....)(..)/, '$1.$2.$3/$4-$5'));
// "Android · Chrome" a partir da identificação do navegador
function tdAparelho(ua) {
  const s = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  const n = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
  return [s, n].filter(Boolean).join(' · ');
}

const TD_CSS = `
  .td-folha { background: #fff; color: #1b1b1b; border: 1px solid #e4e1dc; border-radius: 12px; padding: 22px; font-size: 14px; line-height: 1.5; text-align: left; }
  .td-cab { display: flex; align-items: center; gap: 14px; border-bottom: 2px solid #c4161c; padding-bottom: 12px; }
  .td-cab img { height: 54px; width: auto; }
  .td-cab h2 { margin: 0; font-size: 18px; color: #1b1b1b; } .td-cab div div { color: #6b6b6b; font-size: 12.5px; }
  .td-partes { padding: 12px 0 4px; } .td-partes p { margin: 0 0 8px; } .td-partes small { display: block; color: #6b6b6b; font-size: 11px; letter-spacing: .05em; text-transform: uppercase; }
  .td-folha table { width: 100%; border-collapse: collapse; font-size: 13px; margin: 6px 0; }
  .td-folha th { text-align: left; font-size: 11px; color: #6b6b6b; border-bottom: 1px solid #aaa; padding: 5px 4px; } .td-folha td { border-bottom: 1px solid #e4e1dc; padding: 6px 4px; vertical-align: top; overflow-wrap: anywhere; }
  .td-folha .n { text-align: right; white-space: nowrap; } .td-folha tr.t td { font-weight: 700; border: 0; }
  .td-cl { padding: 5px 0; } .td-obs { white-space: pre-line; padding: 6px 0; }
  .td-ass { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding-top: 22px; text-align: center; font-size: 12.5px; break-inside: avoid; }
  .td-ass svg, .td-ass .falta { display: block; width: 100%; height: 84px; } .td-ass .falta { color: #8a8a8a; padding-top: 48px; font-style: italic; }
  .td-ass .l { border-top: 1px solid #111; padding-top: 5px; } .td-ass .l div { color: #6b6b6b; font-size: 11.5px; overflow-wrap: anywhere; }
  .td-reg { margin-top: 16px; padding: 10px 12px; background: #f6f5f3; border-radius: 8px; font-size: 11.5px; color: #555; overflow-wrap: anywhere; break-inside: avoid; }
  .td-pad { background: #fff; border: 2px dashed #b9b4ac; border-radius: 12px; position: relative; } .td-pad svg { display: block; width: 100%; aspect-ratio: 5 / 2; touch-action: none; cursor: crosshair; }
  .td-pad span { position: absolute; left: 0; right: 0; bottom: 10px; text-align: center; color: #8a8a8a; font-size: 13px; pointer-events: none; }
  @media (max-width: 480px) { .td-folha { padding: 16px; } .td-ass { gap: 12px; } .td-cab img { height: 42px; } .td-cab h2 { font-size: 16px; } }`;
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: TD_CSS }));

// Só desenha o que for caminho simples (letras M/L e números), nunca código
const tdTraco = (d) => (/^M[ML0-9 ]+$/.test(d || '') ? `<svg viewBox="0 0 500 200" width="250" height="84" role="img" aria-label="Assinatura"><path d="${d}" fill="none" stroke="#14213d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>` : '<div class="falta">aguardando assinatura</div>');

// A folha do documento. docCompleto: CPF/CNPJ sem máscara, quando quem abriu pode ver.
function tdFolhaHtml(t, docCompleto) {
  const recebe = t.tipo === 'recebida', papel = recebe ? 'Doador(a)' : 'Recebedor(a)', itens = t.itens || [];
  const total = itens.reduce((s, i) => s + Number(i.valor || 0) * i.quantidade, 0), comValor = itens.some((i) => i.valor != null);
  const doc = docCompleto || t.pessoa_documento, outro = t.pessoa_assinante && ptNorm(t.pessoa_assinante) !== ptNorm(t.pessoa_nome);
  const igreja = `<p><small>${recebe ? 'Quem recebe' : 'Quem doa'} (Igreja)</small><b>${TD_IGREJA.nome}</b>, CNPJ ${TD_IGREJA.cnpj}, ${TD_IGREJA.endereco}</p>`;
  const pessoa = `<p><small>${recebe ? 'Quem doa' : 'Quem recebe'} (${papel})</small><b>${tdEsc(t.pessoa_nome)}</b>${doc ? `, ${doc.length > 14 ? 'CNPJ' : 'CPF'} ${tdEsc(doc)}` : ''}</p>`;
  return `<div class="td-folha">
    <div class="td-cab"><img src="img/logo-somos-um.png" alt=""><div><h2>Termo de doação</h2><div>${tdNumero(t.numero)} · Entrega em ${tdData(t.data_entrega)}</div></div></div>
    <div class="td-partes">${recebe ? pessoa + igreja : igreja + pessoa}</div>
    <table><thead><tr><th>Bem doado</th><th class="n">Qtd.</th><th>Estado</th>${comValor ? '<th class="n">Valor aprox.</th>' : ''}</tr></thead><tbody>
      ${itens.map((i) => `<tr><td>${tdEsc(i.nome)}</td><td class="n">${Number(i.quantidade)}</td><td>${tdEsc((PT_ESTADOS[i.estado] || '').split(' ')[0])}</td>${comValor ? `<td class="n">${i.valor != null ? ptReais(i.valor * i.quantidade) : '-'}</td>` : ''}</tr>`).join('')}
      ${comValor ? `<tr class="t"><td colspan="3">Total aproximado</td><td class="n">${ptReais(total)}</td></tr>` : ''}</tbody></table>
    ${t.observacoes ? `<div class="td-obs"><b>Observações:</b> ${tdEsc(t.observacoes)}</div>` : ''}
    ${String(t.texto).split('\n').map((c) => `<div class="td-cl">${tdEsc(c)}</div>`).join('')}
    <div class="td-ass">
      <div>${tdTraco(t.pessoa_assinatura)}<div class="l"><b>${tdEsc(t.pessoa_assinante || t.pessoa_nome)}</b><div>${papel}${outro ? `, por ${tdEsc(t.pessoa_nome)}` : ''}</div>${t.pessoa_assinou_em ? `<div>${tdDataHora(t.pessoa_assinou_em)}</div>` : ''}</div></div>
      <div>${tdTraco(t.igreja_assinatura)}<div class="l"><b>${tdEsc(t.igreja_assinante || TD_IGREJA.nome)}</b><div>${t.igreja_cargo ? `${tdEsc(t.igreja_cargo)}, pela igreja` : 'Pela igreja'}</div>${t.igreja_assinou_em ? `<div>${tdDataHora(t.igreja_assinou_em)}</div>` : ''}</div></div>
    </div>
    ${t.pessoa_assinou_em ? `<div class="td-reg"><b>Registro da assinatura eletrônica</b><br>${tdEsc(t.pessoa_assinante)} assinou em ${tdDataHora(t.pessoa_assinou_em)} (horário de Brasília)${t.pessoa_ip ? `, IP ${tdEsc(t.pessoa_ip)}` : ''}${tdAparelho(t.pessoa_aparelho) ? `, ${tdAparelho(t.pessoa_aparelho)}` : ''}.<br>Código do documento (SHA-256): ${tdEsc(t.codigo)}</div>` : ''}
  </div>`;
}

// Campo para assinar com o dedo ou o mouse. Guarda só o traço, leve e nítido na impressão.
function tdCampoAssinatura(caixa) {
  caixa.innerHTML = '<div class="td-pad"><svg viewBox="0 0 500 200" role="img" aria-label="Assine aqui com o dedo"><path fill="none" stroke="#14213d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Assine aqui com o dedo</span></div>';
  const svg = caixa.querySelector('svg'), path = caixa.querySelector('path'), dica = caixa.querySelector('span');
  let d = '', ultimo = null, comprimento = 0;
  const ponto = (e) => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 500, (e.clientY - r.top) / r.height * 200].map((v, i) => Math.round(Math.max(0, Math.min(i ? 200 : 500, v)))); };
  svg.onpointerdown = (e) => { if (d.length > 19000) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); ultimo = ponto(e); d += `M${ultimo.join(' ')}L${ultimo.join(' ')}`; path.setAttribute('d', d); dica.hidden = true; };
  svg.onpointermove = (e) => {
    if (!ultimo || d.length > 19900) return;
    const p = ponto(e), dist = Math.hypot(p[0] - ultimo[0], p[1] - ultimo[1]);
    if (dist < 2) return;
    comprimento += dist; ultimo = p; d += `L${p.join(' ')}`; path.setAttribute('d', d);
  };
  svg.onpointerup = svg.onpointercancel = () => { ultimo = null; };
  return { valor: () => (comprimento >= 80 && d.length >= 40 ? d : ''), limpar: () => { d = ''; comprimento = 0; ultimo = null; path.removeAttribute('d'); dica.hidden = false; } };
}

// PDF A4 montado no próprio aparelho. Cada parte da folha entra inteira: nenhuma linha é cortada entre páginas.
const tdScript = (src) => new Promise((ok, erro) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); erro(new Error('sem internet')); }; document.head.appendChild(s); });
async function tdPdf(t, docCompleto) {
  await tdScript('lib/html2canvas-1.4.1.min.js'); await tdScript('lib/jspdf-2.5.1.umd.min.js');
  const cx = document.createElement('div');
  cx.style.cssText = 'position:fixed;left:-9999px;top:0;width:700px;background:#fff';
  cx.innerHTML = tdFolhaHtml(t, docCompleto);
  document.body.appendChild(cx);
  try {
    const folha = cx.firstElementChild; folha.style.cssText = 'border:0;border-radius:0;padding:0';
    await Promise.all([...cx.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), L = 180, FIM = 282;
    let y = 15;
    for (const parte of [...folha.children]) {
      const cv = await window.html2canvas(parte, { scale: 2, backgroundColor: '#ffffff', logging: false });
      const h = cv.height * L / cv.width, margem = parseFloat(getComputedStyle(parte).marginTop) * L / 700;
      if (y + margem + h > FIM && y > 15) { doc.addPage(); y = 15; }
      const alt = Math.min(h, FIM - 15); // tabela maior que a página: encolhe para caber
      doc.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 15, y + margem, L * alt / h, alt); y += margem + alt;
    }
    doc.save(`termo-de-doacao-${String(t.numero).padStart(4, '0')}.pdf`);
  } finally { cx.remove(); }
}
