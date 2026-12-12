// Nas páginas abertas de dentro do app "Minha Somos Um" instalado (sem barra do navegador),
// mostra um botão para voltar à página pessoal. No navegador comum não aparece nada.
(function () {
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let token = null;
  try { token = localStorage.getItem('minha_token'); } catch (e) { /* sem localStorage */ }
  if (!app || !token) return;
  const a = document.createElement('a');
  a.href = 'minha.html';
  a.textContent = '← Minha Somos Um';
  a.style.cssText = 'display:block;background:#111;color:#fff;padding:12px 16px;padding-top:max(12px,env(safe-area-inset-top));font:600 15px system-ui,sans-serif;text-decoration:none';
  document.body.prepend(a);
})();
