// Necessário para o celular oferecer "Instalar app". Não guarda cache:
// o app sempre carrega a versão publicada mais recente.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});

// Avisos no celular (18/12/2026): a função avisos-celular manda { titulo, corpo, link, tag }
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { corpo: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Somos Um', {
    body: d.corpo || '', icon: '/icone-192.png?v=2', badge: '/icone-192.png?v=2', tag: d.tag || undefined, data: { link: d.link || '/minha.html' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const alvo = new URL((e.notification.data && e.notification.data.link) || '/minha.html', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abertas) => {
    for (const c of abertas) if (c.url === alvo && 'focus' in c) return c.focus();
    return self.clients.openWindow(alvo);
  }));
});
