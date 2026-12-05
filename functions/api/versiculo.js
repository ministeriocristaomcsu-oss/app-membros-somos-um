// Versículo do dia (Cloudflare Pages Function, grátis): busca o "Verse of the Day" do Bible Gateway
// em português (NVI) e devolve só o texto, pelo próprio site. Assim a página não carrega script de fora.
// Se o Bible Gateway falhar, responde erro e a página usa a lista de reserva do versiculo.js.
const FONTE = 'https://www.biblegateway.com/votd/get/?format=json&version=NVI-PT';

const limpar = (t) => String(t || '')
  .replace(/<[^>]*>/g, '')
  .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
  .replace(/&lsquo;|&rsquo;|&#39;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&amp;/g, '&')
  .replace(/^["“\s]+|["”\s]+$/g, '')
  .trim();

export async function onRequestGet() {
  try {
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
