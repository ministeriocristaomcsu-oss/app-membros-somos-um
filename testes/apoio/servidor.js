// Servidor local só para os testes: entrega os arquivos do site como o Cloudflare Pages
// (/aceitei abre aceitei.html) e imita as funções /api/versiculo e /api/manifest-minha (sem sair para a internet).
const http = require('http');
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..', '..');
const PORTA = Number(process.env.PORTA || 4173);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.mp4': 'video/mp4' };

// Mesmos cabeçalhos de segurança do site (bloco /* do _headers)
const SEGURANCA = Object.fromEntries(fs.readFileSync(path.join(RAIZ, '_headers'), 'utf8').split('/*\n')[1].split('\n\n')[0].split('\n').filter((l) => /^  \S+: /.test(l)).map((l) => { const i = l.indexOf(':'); return [l.slice(2, i), l.slice(i + 2)]; }));
delete SEGURANCA['Strict-Transport-Security'];

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/versiculo') {
    if (url.searchParams.get('ref')) { // "Buscar texto" do Versículo da semana
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ texto: 'Eu sou a videira; vocês são os ramos. Se alguém permanecer em mim e eu nele, esse dará muito fruto.', referencia: 'João 15:5', versao: 'NVI' }));
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ texto: 'Eu sou a videira; vocês são os ramos.', referencia: 'João 15:5', versao: 'NVI', fonte: 'Teste', link: '' }));
  }
  if (url.pathname === '/api/manifest-minha') {
    // Mesmo conteúdo da função functions/api/manifest-minha.js
    const id = /^[0-9a-f-]{36}$/i.test(url.searchParams.get('p') || '') ? url.searchParams.get('p') : '';
    res.writeHead(200, { 'Content-Type': 'application/manifest+json' });
    return res.end(JSON.stringify({ id: '/minha.html', name: 'Minha Somos Um', short_name: 'Somos Um', start_url: id ? `/minha.html?p=${id}` : '/minha.html',
      scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#111111',
      icons: [{ src: '/icone-192.png?v=2', sizes: '192x192', type: 'image/png' }, { src: '/icone-512.png?v=2', sizes: '512x512', type: 'image/png' }] }));
  }
  let arq = path.normalize(path.join(RAIZ, decodeURIComponent(url.pathname)));
  if (!arq.startsWith(RAIZ) || arq.includes(`${path.sep}testes${path.sep}`) || arq.includes('node_modules')) { res.writeHead(404); return res.end(); }
  if (fs.existsSync(arq) && fs.statSync(arq).isDirectory()) arq = path.join(arq, 'index.html');
  if (!fs.existsSync(arq) && fs.existsSync(arq + '.html')) arq += '.html';
  if (!fs.existsSync(arq)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('404'); }
  const faixa = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); // vídeo: entrega em pedaços, como o site
  if (faixa) {
    const total = fs.statSync(arq).size, ini = +faixa[1], fim = Math.min(faixa[2] ? +faixa[2] : total - 1, total - 1);
    if (ini > fim) { res.writeHead(416, { 'Content-Range': `bytes */${total}` }); return res.end(); }
    res.writeHead(206, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream', 'Content-Range': `bytes ${ini}-${fim}/${total}`, 'Content-Length': fim - ini + 1, 'Accept-Ranges': 'bytes', ...SEGURANCA });
    return fs.createReadStream(arq, { start: ini, end: fim }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream', 'Cache-Control': 'no-store', ...SEGURANCA });
  fs.createReadStream(arq).pipe(res);
}).listen(PORTA, () => console.log(`Site de teste em http://localhost:${PORTA}`));
