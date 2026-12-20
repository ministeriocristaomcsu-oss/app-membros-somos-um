// 20/12/2026 · "Pôr na agenda do celular" (sem custo, sem login).
// iPhone/iPad/Mac: baixa um arquivo .ics (o celular abre no Calendário com lembrete).
// Android/PC: abre o Google Agenda já preenchido.
// Usado na Agenda pública (cultos e eventos), na Minha Somos Um (escalas e conversa com o pastor).
// ev = { titulo, ini: Date, fim?: Date, minutos?: número, local?, detalhes?, uid?, lembrarMin? }
function abrirCalendario(ev) {
  const ini = ev.ini, fim = ev.fim || new Date(ini.getTime() + (ev.minutos || 120) * 60000);
  const p = (n) => String(n).padStart(2, '0');
  const local = (t) => `${t.getFullYear()}${p(t.getMonth() + 1)}${p(t.getDate())}T${p(t.getHours())}${p(t.getMinutes())}00`;
  const limpa = (t) => String(t || '').replace(/[\r\n]+/g, ' ').replace(/([,;\\])/g, '\\$1');
  const detalhes = (ev.detalhes ? ev.detalhes + ' · ' : '') + 'Ministério Cristão Somos Um';
  if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) {
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Somos Um//Agenda//PT', 'BEGIN:VEVENT',
      `UID:${ev.uid || local(ini) + '-' + Math.random().toString(36).slice(2, 8)}@ministeriocristaosomosum.com.br`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;TZID=America/Sao_Paulo:${local(ini)}`, `DTEND;TZID=America/Sao_Paulo:${local(fim)}`,
      `SUMMARY:${limpa(ev.titulo)}`, `DESCRIPTION:${limpa(detalhes)}`, ...(ev.local ? [`LOCATION:${limpa(ev.local)}`] : []),
      'BEGIN:VALARM', `TRIGGER:-PT${ev.lembrarMin || 180}M`, 'ACTION:DISPLAY', `DESCRIPTION:${limpa(ev.titulo)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = `somos-um-${local(ini).slice(0, 8)}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    return 'ics';
  }
  const url = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.titulo) + '&dates=' + local(ini) + '/' + local(fim)
    + '&ctz=America/Sao_Paulo&details=' + encodeURIComponent(detalhes) + (ev.local ? '&location=' + encodeURIComponent(ev.local) : '');
  window.open(url, '_blank', 'noopener');
  return url;
}
