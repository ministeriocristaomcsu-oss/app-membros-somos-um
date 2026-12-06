// {culto} nas mensagens: frase com o próximo culto da Agenda (ou da escala), para convidar.
// Mesmo código na edge function resumo-diario (e-mail das 7h). Sem culto nos próximos 8 dias, a linha some.
function cultoHoraMin(h) { const m = String(h || '').match(/(\d{1,2})\s*[:h]\s*(\d{2})?/i); return m ? +m[1] * 60 + +(m[2] || 0) : null; }
function cultoHoraTexto(min) { return min == null ? '' : Math.floor(min / 60) + 'h' + (min % 60 ? String(min % 60).padStart(2, '0') : ''); }
function cultoProximo(agenda, escala, hojeIso, agoraMin) {
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const base = Date.UTC(+hojeIso.slice(0, 4), +hojeIso.slice(5, 7) - 1, +hojeIso.slice(8, 10));
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  const limite = iso(base + 8 * 86400000);
  const itens = [];
  (agenda || []).filter((a) => a.ativo !== false && a.culto && a.publico !== false).forEach((a) => {
    if (a.tipo === 'evento' && a.data) itens.push({ data: a.data, min: cultoHoraMin(a.hora), nome: a.titulo });
    if (a.tipo === 'fixo') for (let i = 0; i <= 8; i++) {
      const t = base + i * 86400000, d = new Date(t);
      if (d.getUTCDay() !== a.dia_semana) continue;
      if (a.semana_do_mes && Math.ceil(d.getUTCDate() / 7) !== a.semana_do_mes) continue;
      itens.push({ data: iso(t), min: cultoHoraMin(a.hora), nome: a.titulo });
    }
  });
  (escala || []).forEach((c) => c && c.data && itens.push({ data: c.data, min: cultoHoraMin(c.hora), nome: c.nome || 'Culto' }));
  const ok = itens.filter((x) => x.data <= limite && (x.data > hojeIso || (x.data === hojeIso && (x.min == null || agoraMin == null || x.min > agoraMin))))
    .sort((a, b) => a.data.localeCompare(b.data) || (a.min ?? 0) - (b.min ?? 0));
  const c = ok[0];
  if (!c) return '';
  const t = Date.UTC(+c.data.slice(0, 4), +c.data.slice(5, 7) - 1, +c.data.slice(8, 10)), dif = Math.round((t - base) / 86400000);
  const dia = DIAS[new Date(t).getUTCDay()], ddmm = c.data.slice(8, 10) + '/' + c.data.slice(5, 7);
  const quando = dif === 0 ? `Hoje (${dia})` : dif === 1 ? `Amanhã (${dia})` : `${dia[0].toUpperCase() + dia.slice(1)} (${ddmm})`;
  const hora = cultoHoraTexto(c.min);
  return `📅 ${quando}${hora ? ', às ' + hora : ''}, tem *${c.nome}*. Vai ser uma alegria ter você com a gente!`;
}
function cultoNoTexto(texto, frase) {
  if (!String(texto).includes('{culto}')) return texto;
  return frase ? texto.replaceAll('{culto}', frase) : texto.replace(/\n*[^\n]*\{culto\}[^\n]*/g, '');
}
