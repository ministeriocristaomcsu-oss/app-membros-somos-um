// Foto da carteirinha (Minha Somos Um). As fotos ficam no bucket privado "fotos-membros";
// esta função recebe o link pessoal (token), confere se o cadastro está ativo e devolve
// um endereço temporário (1 hora) só da foto DESSA pessoa. Publicar SEM verificação de JWT
// (a página da Minha Somos Um é pública; quem protege é o token).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const p = new URL(req.url).searchParams.get("p") || "";
  if (!/^[0-9a-f-]{36}$/i.test(p)) return json({ url: null }, 400);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: m } = await sb.from("membros").select("foto").eq("token_link", p).eq("situacao", "ativo").maybeSingle();
  if (!m?.foto) return json({ url: null });
  const { data } = await sb.storage.from("fotos-membros").createSignedUrl(m.foto, 3600);
  return json({ url: data?.signedUrl ?? null });
});
