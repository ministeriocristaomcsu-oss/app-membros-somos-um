// "Entrar pelo celular" (/eu): recebe WhatsApp + data de nascimento e, se baterem com um cadastro
// ativo que tem e-mail, manda um código de 6 números para o e-mail do cadastro (Resend da igreja).
// A conferência do código é a função do banco minha_entrar_confirmar. Publicar SEM verificação de JWT
// (a página /eu é pública); o limite de tentativas fica no banco (minha_entrar_achar).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const esc = (t: string) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
function mascarar(email: string) {
  const [u, d] = email.split("@");
  return `${u.slice(0, Math.min(2, u.length))}•••@${d}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, motivo: "dados" }, 405);
  let corpo: { telefone?: string; nascimento?: string } = {};
  try { corpo = await req.json(); } catch { /* vazio */ }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(corpo.nascimento || "") || String(corpo.telefone || "").replace(/\D/g, "").length < 10) return json({ ok: false, motivo: "dados" });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: r, error } = await sb.rpc("minha_entrar_codigo_criar", { p_telefone: corpo.telefone, p_nascimento: corpo.nascimento });
  if (error || !r) return json({ ok: false, motivo: "erro" }, 500);
  if (!r.ok) return json({ ok: false, motivo: r.motivo });

  const chave = Deno.env.get("RESEND_API_KEY");
  if (!chave) return json({ ok: false, motivo: "erro" }, 500);
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#1b1b1b">
    <div style="text-align:center"><img src="https://ministeriocristaosomosum.com.br/icone-192.png" width="56" height="56" alt=""></div>
    <p style="font-size:16px">Paz do Senhor, ${esc(r.nome)}! 🙌</p>
    <p style="font-size:16px">Este é o seu código para entrar na <b>Minha Somos Um</b>:</p>
    <p style="font-size:36px;font-weight:700;letter-spacing:8px;text-align:center;color:#c4161c;margin:24px 0">${r.codigo}</p>
    <p style="font-size:14px;color:#555">Ele vale por 15 minutos. Se não foi você que pediu, pode ignorar este e-mail.</p>
    <p style="font-size:13px;color:#888;margin-top:28px">Ministério Cristão Somos Um · Resgatando Vidas</p></div>`;
  const mandar = () => fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: Deno.env.get("RESUMO_DE") || "Somos Um <avisos@ministeriocristaosomosum.com.br>", to: [r.email],
      subject: `Seu código da Minha Somos Um: ${r.codigo}`, html, text: `Paz do Senhor, ${r.nome}! Seu código para entrar na Minha Somos Um: ${r.codigo} (vale 15 minutos).` }),
  });
  // 429 = limite do Resend. "quota" é o limite do dia ou do mês (a página oferece pedir o link à secretaria);
  // o outro caso é muita gente no mesmo segundo: espera um pouco e tenta mais duas vezes.
  let env = await mandar(), erro = env.ok ? "" : await env.text();
  for (let i = 1; i <= 2 && env.status === 429 && !/quota/i.test(erro); i++) {
    await new Promise((ok) => setTimeout(ok, i * 1000 + Math.random() * 1000));
    env = await mandar(); erro = env.ok ? "" : await env.text();
  }
  if (!env.ok) {
    console.error("resend", env.status, erro);
    return env.status === 429 ? json({ ok: false, motivo: "limite" }) : json({ ok: false, motivo: "erro" }, 502);
  }
  return json({ ok: true, pedido: r.pedido, email: mascarar(r.email) });
});
