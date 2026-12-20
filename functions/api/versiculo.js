// Versículo do dia (Cloudflare Pages Function, grátis): busca o "Verse of the Day" do Bible Gateway
// em português (NVI) e devolve só o texto, pelo próprio site. Assim a página não carrega script de fora.
// Se o Bible Gateway falhar, responde erro e a página usa a lista de reserva do versiculo.js.
// Com ?ref=João 15:5 devolve o texto NVI dessa passagem (usado no "Versículo da semana" da aba Agenda).
const FONTE = 'https://www.biblegateway.com/votd/get/?format=json&version=NVI-PT';
const PASSAGEM = 'https://www.biblegateway.com/passage/?version=NVI-PT&search=';

const limpar = (t) => String(t || '')
  .replace(/<[^>]*>/g, '')
  .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
  .replace(/&lsquo;|&rsquo;|&#39;/g, "'")
  .replace(/&nbsp;/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&amp;/g, '&')
  .replace(/^["“\s]+|["”\s]+$/g, '')
  .trim();

// Tira só o texto dos versículos da página do Bible Gateway (sem números, títulos e notas).
function textoDaPassagem(html) {
  const ini = html.indexOf('passage-text');
  if (ini < 0) return null;
  let bloco = html.slice(ini, html.indexOf('class="full-chap-link"', ini) > 0 ? html.indexOf('class="full-chap-link"', ini) : ini + 20000);
  bloco = bloco
    .replace(/<h[34][\s\S]*?<\/h[34]>/g, ' ')
    .replace(/<sup[\s\S]*?<\/sup>/g, '')
    .replace(/<span class="chapternum">[^<]*<\/span>/g, '')
    .replace(/<div class="(footnotes|crossrefs)[\s\S]*$/g, '');
  const partes = [];
  const re = /<span[^>]*\sclass="text [^"]*"[^>]*>([\s\S]*?)<\/span>/g;
  let m;
  while ((m = re.exec(bloco))) partes.push(m[1]);
  let t = limpar(partes.join(' ')).replace(/[“”"]/g, '').replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  t = t[0].toUpperCase() + t.slice(1);
  return t.replace(/[,:;]$/, '.');
}

async function passagem(ref) {
  const r = await fetch(PASSAGEM + encodeURIComponent(ref), { headers: { 'User-Agent': 'Mozilla/5.0 (Minha Somos Um)' }, cf: { cacheTtl: 86400, cacheEverything: true } });
  if (!r.ok) throw new Error('status ' + r.status);
  const html = await r.text();
  const texto = textoDaPassagem(html);
  const disp = /class="dropdown-display-text">([^<]+)</.exec(html);
  if (!texto || texto.length > 900) throw new Error('vazio');
  return { texto, referencia: disp ? limpar(disp[1]).replace(/^Lamentações de Jeremias/, 'Lamentações') : ref, versao: 'NVI' };
}

export async function onRequestGet({ request }) {
  const ref = (new URL(request.url).searchParams.get('ref') || '').trim().slice(0, 60);
  try {
    if (ref) {
      if (!/^[1-3]?\s?[A-Za-zÀ-ú ]+\s\d+:\d+(-\d+)?$/.test(ref)) return Response.json({ erro: 'referencia' }, { status: 400 });
      return Response.json(await passagem(ref), { headers: { 'Cache-Control': 'public, max-age=86400' } });
    }
    const r = await fetch(FONTE, { headers: { 'User-Agent': 'Mozilla/5.0 (Minha Somos Um)' }, cf: { cacheTtl: 3600, cacheEverything: true } });
    if (!r.ok) throw new Error('status ' + r.status);
    const v = (await r.json()).votd;
    const texto = limpar(v.rawtext || v.text);
    const referencia = limpar(v.display_ref || v.reference);
    if (!texto || !referencia) throw new Error('vazio');
    return Response.json(
      { texto, referencia, versao: 'NVI', fonte: 'Bible Gateway', link: limpar(v.permalink) },
      { headers: { 'Cache-Control': 'public, max-age=3600' } },
    );
  } catch (e) {
    return Response.json({ erro: 'indisponivel' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
