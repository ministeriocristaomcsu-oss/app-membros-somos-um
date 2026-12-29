// Data festiva de hoje (Cloudflare Pages Function, grátis). Quem chama é a função avisos-celular do Supabase, às 8h,
// para o aviso no celular dizer o mesmo que o quadro da Minha Somos Um. As datas e os textos ficam em festas-datas.js.
// /api/festa?dia=2027-03-28 → { festa: { titulo, frase, ref, ... } } ou { festa: null }
import datas from '../../festas-datas.js';

export function onRequestGet({ request }) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(new URL(request.url).searchParams.get('dia') || '');
  if (!m) return Response.json({ erro: 'dia' }, { status: 400 });
  return Response.json({ festa: datas.festaDoDia(new Date(+m[1], +m[2] - 1, +m[3])) }, { headers: { 'Cache-Control': 'no-store' } });
}
