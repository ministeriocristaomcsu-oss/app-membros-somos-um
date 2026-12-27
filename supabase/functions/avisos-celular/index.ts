// Avisos no celular (Web Push, grátis). Três formas de chamar:
// 1) {"modo":"diario"} pelo pg_cron às 8h: versículo do dia (ou a mensagem da data festiva), feliz aniversário, "amanhã você serve" e "hoje tem culto/evento".
//    Cada aviso sai uma vez por pessoa por dia (tabela push_enviados_dia), então chamar de novo não repete.
// 2) {"aviso_id":"..."} pelo app, com o login de um administrador: manda o aviso da tabela push_avisos para todos.
// 3) {"transmissao_id":"..."} pelo app, com o login da secretaria ou da Mídia: avisa que o culto está ao vivo.
// Segredo necessário (Supabase → Edge Functions → Secrets): VAPID_PRIVATE_JWK (chave privada em JSON).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { buildPushHTTPRequest } from "npm:@pushforge/builder@2.0.5";

const CONTATO = "mailto:avisos@ministeriocristaosomosum.com.br";
const FUNCOES: Record<string, string> = { abertura: "Abertura", recepcao: "Recepção", apoio_recepcao: "Apoio Recepção", oferta: "Oferta", palco: "Apoio de Palco",
  geral: "Apoio Geral", estac: "Estacionamento", encerramento: "Encerramento", leitura: "Leitura do Texto", oracao: "Oração Elementos", distribuicao: "Distribuição" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: { ...CORS, "Content-Type": "application/json" } });

type Inscricao = { endpoint: string; membro_id: string; p256dh: string; auth: string };
type Aviso = { titulo: string; corpo: string; link: string; tag?: string; vivo?: boolean };

// Trabalha em grupos: um por vez passava do limite de 150 segundos da função quando muita gente ligasse os avisos
const GRUPO = 10;
async function emGrupos<T>(lista: T[], fn: (x: T) => Promise<number>) {
  let total = 0;
  for (let i = 0; i < lista.length; i += GRUPO) {
    const r = await Promise.allSettled(lista.slice(i, i + GRUPO).map(fn));
    for (const x of r) if (x.status === "fulfilled") total += x.value; else console.error("grupo", x.reason);
  }
  return total;
}

function diaSP(desloc = 0) {
  const d = new Date(Date.now() + desloc * 864e5);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d); // AAAA-MM-DD
}
const hora = (h?: string) => (h ? String(h).slice(0, 5).replace(":00", "h").replace(":", "h") : "");

async function enviar(sb: SupabaseClient, chave: JsonWebKey, i: Inscricao, a: Aviso) {
  try {
    const { endpoint, headers, body } = await buildPushHTTPRequest({
      privateJWK: chave,
      subscription: { endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } },
      message: { payload: { titulo: a.titulo, corpo: a.corpo, link: a.link, tag: a.tag || "" }, adminContact: CONTATO, options: a.vivo ? { ttl: 2 * 3600, urgency: "high" } : { ttl: 12 * 3600, urgency: "normal" } },
    });
    const r = await fetch(endpoint, { method: "POST", headers, body });
    if (r.status === 404 || r.status === 410) { await sb.from("push_inscricoes").delete().eq("endpoint", i.endpoint); return false; } // celular desligou os avisos
    return r.ok;
  } catch (e) { console.error("push", e); return false; }
}

// Versículo para o aviso da manhã: o "Versículo da semana" da igreja só no 1º dia dele;
// sem versículo da semana, o versículo do dia do site (mesmo da Minha Somos Um). Nos outros dias da semana, nada.
const SITE = "https://ministeriocristaosomosum.com.br";
const curto = (t: string, n = 220) => (t.length > n ? t.slice(0, t.lastIndexOf(" ", n - 1)).replace(/[,;:]$/, "") + "…" : t);
async function versiculoDoDia(sb: SupabaseClient, hoje: string, temFesta: boolean): Promise<{ titulo: string; corpo: string } | null> {
  const { data: mural } = await sb.rpc("mural_publico");
  const semana = (Array.isArray(mural) ? mural : []).find((x: { tipo: string }) => x.tipo === "versiculo");
  if (semana) return semana.inicio === hoje ? { titulo: "📖 Versículo da semana", corpo: `${curto(semana.texto)} (${semana.titulo})` } : null;
  if (temFesta) return null; // a mensagem da data festiva já leva a Palavra: não manda dois avisos parecidos
  try {
    const r = await fetch(`${SITE}/api/versiculo`, { signal: AbortSignal.timeout(8000) });
    const v = r.ok ? await r.json() : null;
    if (v?.texto && v?.referencia) return { titulo: "📖 Versículo do dia", corpo: `${curto(v.texto)} (${v.referencia})` };
  } catch (e) { console.error("versiculo", e); }
  return null;
}

// Data festiva de hoje (Natal, Páscoa, Dia das Mães...): o texto vem do site (festas-datas.js), igual ao da Minha Somos Um
type Festa = { emoji: string; titulo: string; frase: string; ref: string; comNome: boolean; avisar: boolean };
async function festaDeHoje(hoje: string): Promise<Festa | null> {
  try {
    const r = await fetch(`${SITE}/api/festa?dia=${hoje}`, { signal: AbortSignal.timeout(8000) });
    const f = r.ok ? (await r.json()).festa : null;
    return f?.avisar ? f : null;
  } catch (e) { console.error("festa", e); return null; }
}

async function diario(sb: SupabaseClient, chave: JsonWebKey) {
  const hoje = diaSP(0), amanha = diaSP(1), ddmm = `${hoje.slice(8, 10)}/${hoje.slice(5, 7)}`;
  const { data: insc } = await sb.from("push_inscricoes").select("endpoint, membro_id, p256dh, auth");
  if (!insc?.length) return { enviados: 0 };
  const membrosIds = [...new Set(insc.map((i) => i.membro_id))];
  const { data: membros } = await sb.from("membros").select("id, token_link").in("id", membrosIds).eq("situacao", "ativo");

  // O que acontece hoje na igreja (escala de cultos + eventos da Agenda)
  const { data: ag } = await sb.rpc("agenda_publica");
  const hojeItens: { titulo: string; hora: string }[] = [];
  for (const c of ag?.cultos || []) if (c.data === hoje) hojeItens.push({ titulo: c.nome || "Culto", hora: c.hora });
  const dow = new Date(hoje + "T12:00:00Z").getUTCDay();
  for (const it of ag?.itens || []) {
    const ehHoje = (it.tipo !== "fixo" && it.data <= hoje && (it.data_fim || it.data) >= hoje) ||
      (it.tipo === "fixo" && it.dia_semana === dow && (it.semana_do_mes == null || Math.ceil(Number(hoje.slice(8, 10)) / 7) === it.semana_do_mes));
    if (ehHoje && !hojeItens.some((x) => hora(x.hora) === hora(it.hora))) hojeItens.push({ titulo: it.titulo, hora: it.hora });
  }
  hojeItens.sort((a, b) => String(a.hora).localeCompare(String(b.hora)));
  const festa = await festaDeHoje(hoje);
  const vers = await versiculoDoDia(sb, hoje, !!festa);

  const enviados = await emGrupos(membros || [], async (m) => {
    let n = 0;
    const { data: d } = await sb.rpc("minha_somos_um", { p_token: m.token_link });
    if (!d) return 0;
    const primeiro = String(d.nome).split(" ")[0];
    const link = `/minha.html?p=${m.token_link}`;
    const avisos: (Aviso & { chave: string })[] = [];
    if (festa) avisos.push({ chave: "festa", titulo: `${festa.emoji} ${festa.titulo}${festa.comNome ? ", " + primeiro : ""}!`, corpo: `${festa.frase} 📖 ${festa.ref.split(" · ")[0]}`, link });
    if (vers) avisos.push({ chave: "versiculo", titulo: vers.titulo, corpo: vers.corpo, link });
    if (d.aniversario === ddmm) avisos.push({ chave: "aniver", titulo: `🎉 Feliz aniversário, ${primeiro}!`, corpo: "Toda a família Somos Um celebra a sua vida hoje. Deus te abençoe!", link });
    const serve = (d.escalas || []).filter((e: { data: string }) => e.data === amanha);
    if (serve.length) {
      const f = serve.map((e: { funcao: string }) => FUNCOES[e.funcao] || e.funcao).join(" e ");
      avisos.push({ chave: "escala", titulo: "🙌 Amanhã você serve", corpo: `${f} · ${serve[0].culto || "Culto"} ${hora(serve[0].hora)}. Obrigado por servir!`, link });
    }
    if (hojeItens.length) {
      const t = hojeItens.slice(0, 2).map((x) => `${x.titulo} ${hora(x.hora)}`.trim()).join(" · ");
      avisos.push({ chave: "hoje", titulo: "⛪ Hoje na Somos Um", corpo: `${t}. Te esperamos, ${primeiro}!`, link: "/agenda.html" });
    }
    for (const a of avisos) {
      const { error } = await sb.from("push_enviados_dia").insert({ chave: `${m.id}:${a.chave}:${hoje}` });
      if (error) continue; // já mandado hoje
      for (const i of insc.filter((x) => x.membro_id === m.id)) if (await enviar(sb, chave, i, { ...a, tag: a.chave })) n++;
    }
    return n;
  });
  await sb.from("push_enviados_dia").delete().lt("criado_em", new Date(Date.now() - 7 * 864e5).toISOString());
  return { enviados };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const chaveTxt = Deno.env.get("VAPID_PRIVATE_JWK");
  if (!chaveTxt) return json({ erro: "falta o segredo VAPID_PRIVATE_JWK" }, 500);
  const chave = JSON.parse(chaveTxt) as JsonWebKey;
  const url = Deno.env.get("SUPABASE_URL")!;
  const sb = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let corpo: { modo?: string; aviso_id?: string; transmissao_id?: string } = {};
  try { corpo = await req.json(); } catch { /* sem corpo = diário */ }

  if (corpo.aviso_id) {
    // Confere com o login de quem chamou: só administrador enxerga a tabela push_avisos
    const quem = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
    const { data: av } = await quem.from("push_avisos").select("id, titulo, corpo, link, enviado_em").eq("id", corpo.aviso_id).maybeSingle();
    if (!av) return json({ erro: "aviso não encontrado ou sem permissão" }, 403);
    if (av.enviado_em) return json({ erro: "este aviso já foi enviado" }, 409);
    await sb.from("push_avisos").update({ enviado_em: new Date().toISOString() }).eq("id", av.id);
    const { data: insc } = await sb.from("push_inscricoes").select("endpoint, membro_id, p256dh, auth");
    const enviados = await emGrupos((insc || []) as Inscricao[], async (i) => (await enviar(sb, chave, i, { titulo: av.titulo, corpo: av.corpo, link: av.link, tag: av.id })) ? 1 : 0);
    await sb.from("push_avisos").update({ enviados }).eq("id", av.id);
    return json({ ok: true, enviados });
  }
  if (corpo.transmissao_id) {
    // Mesma conferência: só a secretaria e a Mídia enxergam a tabela transmissoes
    const quem = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
    const { data: t } = await quem.from("transmissoes").select("id, titulo, fim").eq("id", corpo.transmissao_id).maybeSingle();
    if (!t) return json({ erro: "transmissão não encontrada ou sem permissão" }, 403);
    if (t.fim) return json({ erro: "esta transmissão já foi encerrada" }, 409);
    // Marca antes de mandar, só se ninguém marcou: dois toques no botão não mandam duas vezes
    const { data: marcou } = await sb.from("transmissoes").update({ avisado_em: new Date().toISOString() }).eq("id", t.id).is("avisado_em", null).select("id");
    if (!marcou?.length) return json({ erro: "este aviso já foi enviado" }, 409);
    const { data: insc } = await sb.from("push_inscricoes").select("endpoint, membro_id, p256dh, auth");
    const enviados = await emGrupos((insc || []) as Inscricao[], async (i) => (await enviar(sb, chave, i, { titulo: "🔴 Estamos ao vivo!", corpo: `${t.titulo}. Toque para assistir com a gente.`, link: "/minha.html", tag: "aovivo", vivo: true })) ? 1 : 0);
    await sb.from("transmissoes").update({ avisados: enviados }).eq("id", t.id);
    return json({ ok: true, enviados });
  }
  // Envio diário: só o agendamento do banco (pg_cron), que manda o segredo. Um login qualquer não dispara mais.
  const { data: doCron } = await sb.rpc("cron_confere", { p: req.headers.get("x-cron-segredo") || "" });
  if (doCron !== true) return json({ erro: "não autorizado" }, 401);
  return json({ ok: true, ...(await diario(sb, chave)) });
});
