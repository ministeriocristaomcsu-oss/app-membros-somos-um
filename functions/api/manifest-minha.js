// Manifesto do app "Minha Somos Um" (Cloudflare Pages Function, grátis).
// Cada membro instala a página no celular com o PRÓPRIO link: o start_url leva o ?p=<id>,
// assim o ícone da tela inicial sempre abre a página certa (no iPhone o app instalado
// não enxerga o que o Safari guardou, por isso o id precisa ir no endereço).
// O servidor dos testes (testes/apoio/servidor.js) imita esta função: mudou aqui, mude lá.
export async function onRequestGet({ request }) {
  const p = new URL(request.url).searchParams.get('p');
  const id = /^[0-9a-f-]{36}$/i.test(p || '') ? p : '';
  const manifesto = {
    id: '/minha.html',
    name: 'Minha Somos Um',
    short_name: 'Somos Um',
    description: 'Sua página no Ministério Cristão Somos Um: escalas, agenda, Pix e pedido de oração.',
    lang: 'pt-BR',
    start_url: id ? `/minha.html?p=${id}` : '/minha.html',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#111111',
    icons: [
      { src: '/icone-192.png?v=2', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icone-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
  return new Response(JSON.stringify(manifesto), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  });
}
