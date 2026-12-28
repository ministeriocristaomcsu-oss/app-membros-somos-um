// Resumo diário de aniversários, bodas, visitantes para contatar, pedidos de oração novos e membros sumidos (3 semanas sem presença), enviado por e-mail (Resend) às 7h.
// Chamado pelo pg_cron. Manda no máximo um e-mail por dia (tabela resumos_enviados),
// então uma chamada repetida não gera e-mails extras.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const APP_URL = "https://ministeriocristaosomosum.com.br";
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

type Membro = {
  id: string; nome: string; telefone: string; nascimento: string | null; casamento: string | null;
  estado_civil: string; conjuge_id: string | null; conjuge_nome: string; situacao: string; aceita_mensagens: boolean;
  pai_id: string | null; mae_id: string | null; responsavel_telefone: string | null;
};
type Evento = { tipo: "aniversario" | "casamento"; data: Date; membro: Membro; conjuge?: Membro; quantos: number };

const partes = (iso: string) => { const [a, m, d] = iso.split("-").map(Number); return { a, m, d }; };
const bissexto = (a: number) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
function dataNoAno(iso: string, ano: number) {
  const p = partes(iso);
  return new Date(Date.UTC(ano, p.m - 1, p.m === 2 && p.d === 29 && !bissexto(ano) ? 28 : p.d));
}
function proximaData(iso: string, base: Date) {
  let d = dataNoAno(iso, base.getUTCFullYear());
  if (d < base) d = dataNoAno(iso, base.getUTCFullYear() + 1);
  return d;
}
function hojeSaoPaulo() {
  const s = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const p = partes(s);
  return new Date(Date.UTC(p.a, p.m - 1, p.d));
}
const primeiroNome = (n: string) => (n || "").trim().split(/\s+/)[0];
function telefoneWa(tel: string) {
  let n = String(tel || "").replace(/\D/g, "");
  if (n.length === 10 || n.length === 11) n = "55" + n;
  return n.length >= 12 ? n : "";
}
const esc = (t: unknown) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Mesma regra do app: casal vinculado aparece uma vez só
function eventosEntre(membros: Membro[], inicio: Date, dias: number): Evento[] {
  const fim = new Date(inicio); fim.setUTCDate(fim.getUTCDate() + dias);
  const porId = Object.fromEntries(membros.map((m) => [m.id, m]));
  const lista: Evento[] = [];
  for (const m of membros) {
    if (m.situacao !== "ativo") continue;
    if (m.nascimento) {
      const d = proximaData(m.nascimento, inicio);
      if (d < fim) lista.push({ tipo: "aniversario", data: d, membro: m, quantos: d.getUTCFullYear() - partes(m.nascimento).a });
    }
    if (m.casamento && ["casado", "uniao_estavel"].includes(m.estado_civil)) {
      const conj = m.conjuge_id ? porId[m.conjuge_id] : undefined;
      if (conj && conj.casamento === m.casamento && conj.situacao === "ativo" && conj.id < m.id) continue;
      const d = proximaData(m.casamento, inicio);
      if (d < fim) lista.push({ tipo: "casamento", data: d, membro: m, conjuge: conj, quantos: d.getUTCFullYear() - partes(m.casamento).a });
    }
  }
  return lista.sort((a, b) => +a.data - +b.data || a.membro.nome.localeCompare(b.membro.nome));
}
// Régua de visitantes: mesmas etapas do app (dias contados da primeira visita)
const ETAPAS = [
  { id: "d0", dias: 0, nome: "Agradecimento pela visita" },
  { id: "d3", dias: 3, nome: "Convite para voltar" },
  { id: "d7", dias: 7, nome: "Oração" },
  { id: "d15", dias: 15, nome: "Palavra de ânimo" },
  { id: "d30", dias: 30, nome: "Contato pessoal (ligar ou visitar)" },
];
// Régua "Novo na fé" (quem aceitou Jesus): mesmas etapas do app, dias contados da decisão. Substitui a de visitante.
const ETAPAS_FE = [
  { id: "f0", dias: 0, nome: "Boas-vindas à família de Deus" },
  { id: "f2", dias: 2, nome: "Oração e primeiros passos" },
  { id: "f7", dias: 7, nome: "Convite para o discipulado" },
  { id: "f15", dias: 15, nome: "Como você está? (oração)" },
  { id: "f30", dias: 30, nome: "Contato do pastor e batismo" },
];
type Visitante = { id: string; nome: string; telefone: string; primeira_visita: string; situacao: string; aceita_mensagens: boolean; quer_contato_pastor: boolean; responsavel: string; aceitou_jesus: string | null };
type Pendente = { v: Visitante; etapa: typeof ETAPAS[number]; data: Date };
function visitantesPendentes(visitantes: Visitante[], contatos: { visitante_id: string; etapa: string }[], hoje: Date): Pendente[] {
  const feitas = new Set(contatos.map((c) => c.visitante_id + "|" + c.etapa));
  const lista: Pendente[] = [];
  for (const v of visitantes) {
    if (v.aceitou_jesus ? v.situacao === "arquivado" : !["novo", "acompanhando"].includes(v.situacao)) continue;
    const etapa = (v.aceitou_jesus ? ETAPAS_FE : ETAPAS).find((e) => !feitas.has(v.id + "|" + e.id));
    if (!etapa) continue;
    const p = partes(v.aceitou_jesus || v.primeira_visita);
    const data = new Date(Date.UTC(p.a, p.m - 1, p.d + etapa.dias));
    if (data <= hoje) lista.push({ v, etapa, data });
  }
  return lista.sort((a, b) => +a.data - +b.data || a.v.nome.localeCompare(b.v.nome));
}

// Sentimos falta: mesma regra do app (aba Presença). Quem vinha e está há 21+ dias sem presença,
// com presença registrada na igreja em 3+ semanas diferentes depois disso; contato feito esconde por 30 dias.
type Ultima = { membro_id: string; ultima: string; vezes: number };
type Ausente = { m: Membro; ultima: string; dias: number; tel: string; proprio: boolean };
function segundaDe(iso: string) {
  const p = partes(iso); const d = new Date(Date.UTC(p.a, p.m - 1, p.d));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
function ausentes(membros: Membro[], ultimas: Ultima[], datas: string[], contatos: { membro_id: string; feito_em: string }[], hoje: Date): Ausente[] {
  const porId = Object.fromEntries(membros.map((m) => [m.id, m]));
  const lista: Ausente[] = [];
  for (const u of ultimas) {
    const m = porId[u.membro_id];
    if (!m || m.situacao !== "ativo") continue;
    const idade = m.nascimento ? Math.floor((+hoje - +new Date(m.nascimento + "T00:00:00Z")) / 31557600000) : 99;
    if (idade < 12) continue;
    const dias = Math.round((+hoje - +new Date(u.ultima + "T00:00:00Z")) / 86400000);
    if (dias < 21) continue;
    if (new Set(datas.filter((d) => d > u.ultima).map(segundaDe)).size < 3) continue;
    const c = contatos.filter((x) => x.membro_id === m.id).pop();
    if (c && c.feito_em.slice(0, 10) > u.ultima && (+hoje - +new Date(c.feito_em)) / 86400000 < 30) continue;
    let tel = m.aceita_mensagens !== false ? telefoneWa(m.telefone) : "", proprio = true;
    if (!tel && idade < 18) {
      proprio = false;
      const pais = [m.pai_id, m.mae_id].map((id) => id && porId[id]).filter((x): x is Membro => !!x && x.aceita_mensagens !== false);
      tel = pais.map((x) => telefoneWa(x.telefone)).find(Boolean) || telefoneWa(m.responsavel_telefone || "");
    }
    lista.push({ m, ultima: u.ultima, dias, tel, proprio });
  }
  return lista.sort((a, b) => a.dias - b.dias || a.m.nome.localeCompare(b.m.nome));
}

function nomeEvento(ev: Evento) {
  if (ev.tipo === "casamento") {
    const outro = ev.conjuge ? ev.conjuge.nome : ev.membro.conjuge_nome;
    return outro ? `${primeiroNome(ev.membro.nome)} e ${primeiroNome(outro)}` : primeiroNome(ev.membro.nome);
  }
  return primeiroNome(ev.membro.nome);
}

// {culto} nas mensagens: frase com o próximo culto da Agenda (ou da escala), para convidar.
// Cópia de culto.js do app (manter as duas iguais). Sem culto nos próximos 8 dias, a linha some.
function cultoHoraMin(h: unknown): number | null { const m = String(h || '').match(/(\d{1,2})\s*[:h]\s*(\d{2})?/i); return m ? +m[1] * 60 + +(m[2] || 0) : null; }
function cultoHoraTexto(min: number | null) { return min == null ? '' : Math.floor(min / 60) + 'h' + (min % 60 ? String(min % 60).padStart(2, '0') : ''); }
// deno-lint-ignore no-explicit-any
function cultoProximo(agenda: any[], escala: any[], hojeIso: string, agoraMin: number | null): string {
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const base = Date.UTC(+hojeIso.slice(0, 4), +hojeIso.slice(5, 7) - 1, +hojeIso.slice(8, 10));
  const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
  const limite = iso(base + 8 * 86400000);
  const itens: { data: string; min: number | null; nome: string }[] = [];
  (agenda || []).filter((a: any) => a.ativo !== false && a.culto && a.publico !== false).forEach((a: any) => {
    if (a.tipo === 'evento' && a.data) itens.push({ data: a.data, min: cultoHoraMin(a.hora), nome: a.titulo });
    if (a.tipo === 'fixo') for (let i = 0; i <= 8; i++) {
      const t = base + i * 86400000, d = new Date(t);
      if (d.getUTCDay() !== a.dia_semana) continue;
      if (a.semana_do_mes && Math.ceil(d.getUTCDate() / 7) !== a.semana_do_mes) continue;
      itens.push({ data: iso(t), min: cultoHoraMin(a.hora), nome: a.titulo });
    }
  });
  (escala || []).forEach((c: any) => c && c.data && itens.push({ data: c.data, min: cultoHoraMin(c.hora), nome: c.nome || 'Culto' }));
  const ok = itens.filter((x) => x.data <= limite && (x.data > hojeIso || (x.data === hojeIso && (x.min == null || agoraMin == null || x.min > agoraMin))))
    .sort((a, b) => a.data.localeCompare(b.data) || (a.min ?? 0) - (b.min ?? 0));
  const c = ok[0];
  if (!c) return '';
  const t = Date.UTC(+c.data.slice(0, 4), +c.data.slice(5, 7) - 1, +c.data.slice(8, 10)), dif = Math.round((t - base) / 86400000);
  const dia = DIAS[new Date(t).getUTCDay()], ddmm = c.data.slice(8, 10) + '/' + c.data.slice(5, 7);
  const quando = dif === 0 ? `Hoje (${dia})` : dif === 1 ? `Amanhã (${dia})` : `${dia[0].toUpperCase() + dia.slice(1)} (${ddmm})`;
  const hora = cultoHoraTexto(c.min);
  return `📅 ${quando}${hora ? ', às ' + hora : ''}, tem *${c.nome}*. Vai ser uma alegria ter você com a gente!`;
}
function cultoNoTexto(texto: string, frase: string) {
  if (!String(texto).includes('{culto}')) return texto;
  return frase ? texto.replaceAll('{culto}', frase) : texto.replace(/\n*[^\n]*\{culto\}[^\n]*/g, '');
}

// Escala da Diaconia (tabela cultos do app de Escalas): lembrete dos voluntários de hoje e de amanhã
const ES_ROTULO: Record<string, string> = { abertura: "Abertura do Culto", recepcao: "Recepção", apoio_recepcao: "Apoio Recepção", oferta: "Momento da Oferta", palco: "Apoio de Palco",
  geral: "Apoio Geral", estac: "Estacionamento", encerramento: "Encerramento", leitura: "Leitura do Texto", oracao: "Oração Elementos", distribuicao: "Distribuição" };
const ES_AMOR = "Seu serviço voluntário é feito com amor e faz toda a diferença. Cada irmão é parte do conjunto, e juntos somos a família que acolhe quem chega à casa do Senhor.";
const esNorm = (s: string) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
const esSlug = (s: string) => esNorm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "x";
const ES_DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
type Culto = { id: string; date: string; nome: string; hora: string; funcoes: string[]; assign: Record<string, string[]> };
type Vol = { id: string; nome: string; telefone?: string; apelidos?: string[]; membro_id?: string };
function escalaProxima(cultos: Culto[], vols: Vol[], envios: Set<string>, membros: Membro[], dia: string, amanha: string) {
  const idx: Record<string, Vol> = {};
  vols.forEach((v) => { idx[esNorm(v.nome)] = v; (v.apelidos || []).forEach((a) => (idx[esNorm(a)] = v)); });
  const telMembro = Object.fromEntries(membros.map((m) => [m.id, m.telefone]));
  return cultos.filter((c) => c.date === dia || c.date === amanha).sort((a, b) => (a.date < b.date ? -1 : 1)).map((c) => {
    const pessoas: Record<string, { nome: string; vol?: Vol; f: string[] }> = {};
    const vazias: string[] = [];
    for (const k of c.funcoes || []) {
      const nomes = (c.assign || {})[k] || [];
      if (!nomes.length) vazias.push(ES_ROTULO[k] || k);
      for (const n of nomes) { const v = idx[esNorm(n)]; const id = v ? v.id : "x-" + esSlug(n); (pessoas[id] = pessoas[id] || { nome: v ? v.nome : n, vol: v, f: [] }).f.push(ES_ROTULO[k] || k); }
    }
    const lista = Object.entries(pessoas).map(([id, p]) => {
      const tel = telefoneWa(p.vol?.telefone || "") || telefoneWa((p.vol?.membro_id && telMembro[p.vol.membro_id]) || "");
      return { ...p, tel, enviado: envios.has(`r__${c.id}__${id}`) };
    }).sort((a, b) => a.nome.localeCompare(b.nome));
    return { c, hoje: c.date === dia, vazias, lista };
  });
}

Deno.serve(async (req) => {
  const chave = Deno.env.get("RESEND_API_KEY");
  if (!chave) return Response.json({ ok: false, motivo: "RESEND_API_KEY não configurada" });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // Só o agendamento do banco (pg_cron), que manda o segredo guardado no cofre. Um login qualquer não dispara mais.
  const { data: doCron } = await sb.rpc("cron_confere", { p: req.headers.get("x-cron-segredo") || "" });
  if (doCron !== true) return Response.json({ ok: false }, { status: 401 });
  // Quem recebe: o endereço fixo (RESUMO_PARA) + a lista de Ajustes → "E-mail das 7h" (tabela resumo_destinatarios)
  const fixos = (Deno.env.get("RESUMO_PARA") || "polako.danesi@gmail.com").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const { data: extras } = await sb.from("resumo_destinatarios").select("email").eq("ativo", true);
  const para = [...new Set([...fixos, ...(extras || []).map((x) => String(x.email).toLowerCase())])].slice(0, 45);
  const hoje = hojeSaoPaulo();
  const dia = hoje.toISOString().slice(0, 10);

  const [{ data: membros, error: e1 }, { data: modelos, error: e2 }, { data: visitantes, error: e3 }, { data: contatos, error: e4 }] = await Promise.all([
    sb.from("membros").select("id,nome,telefone,nascimento,casamento,estado_civil,conjuge_id,conjuge_nome,situacao,aceita_mensagens,pai_id,mae_id,responsavel_telefone"),
    sb.from("config_mensagens").select("tipo,texto"),
    sb.from("visitantes").select("id,nome,telefone,primeira_visita,situacao,aceita_mensagens,quer_contato_pastor,responsavel,aceitou_jesus").or("situacao.in.(novo,acompanhando),aceitou_jesus.not.is.null"),
    sb.from("visitantes_contatos").select("visitante_id,etapa").neq("etapa", "avulso"),
  ]);
  const erroBusca = e1 || e2 || e3 || e4;
  if (erroBusca) return Response.json({ ok: false, erro: erroBusca.message }, { status: 500 });

  const deHoje = eventosEntre(membros as Membro[], hoje, 1);
  const visitas = visitantesPendentes(visitantes as Visitante[], contatos || [], hoje);

  // Presença: se as tabelas ainda não existem, o resumo segue sem esta parte
  const desde = new Date(hoje); desde.setUTCDate(desde.getUTCDate() - 180);
  const [u, rp, c] = await Promise.all([
    sb.from("ultima_presenca").select("membro_id,ultima,vezes"),
    sb.from("presencas_resumo").select("data").gte("data", desde.toISOString().slice(0, 10)),
    sb.from("ausencias_contatos").select("membro_id,feito_em").gte("feito_em", new Date(+hoje - 60 * 86400000).toISOString()).order("feito_em"),
  ]);
  const sumidos = u.error || rp.error || c.error ? [] : ausentes(membros as Membro[], u.data as Ultima[], (rp.data || []).map((x) => x.data), c.data || [], hoje);
  // Pedidos de oração que chegaram nas últimas 24h (sem a tabela, o resumo segue sem esta parte)
  const po = await sb.from("pedidos_oracao").select("nome,pedido,sigilo,quer_contato,telefone").eq("situacao", "novo").gte("criado_em", new Date(Date.now() - 86400000).toISOString()).order("criado_em");
  const oracoes = po.error ? [] : po.data || [];
  // Todos os recados da Minha Somos Um ainda não resolvidos (sem a tabela, o resumo segue sem esta parte).
  // Só os dos últimos 3 dias (ou a segunda-feira) disparam o e-mail sozinhos, para não repetir todo dia.
  const rq = await sb.from("minha_recados").select("membro_id,tipo,texto,criado_em").eq("situacao", "novo").order("criado_em");
  const recados = rq.error ? [] : (rq.data || []) as { membro_id: string; tipo: string; texto: string; criado_em: string }[];
  const diasRecado = (r: { criado_em: string }) => Math.floor((Date.now() - +new Date(r.criado_em)) / 86400000);
  const recadosNovos = recados.filter((r) => diasRecado(r) < 3);
  // Escala de hoje e amanhã (sem as tabelas, o resumo segue sem esta parte)
  const amanhaIso = new Date(+hoje + 86400000).toISOString().slice(0, 10);
  const [ec, ev, ee] = await Promise.all([
    sb.from("cultos").select("id,data").in("id", [dia, amanhaIso]),
    sb.from("voluntarios").select("id,data"),
    sb.from("envios").select("id").like("id", "r\\_\\_%"),
  ]);
  const escala = ec.error || ev.error || ee.error ? [] : escalaProxima(
    (ec.data || []).map((x) => ({ ...x.data, id: x.id })), (ev.data || []).map((x) => ({ ...x.data, id: x.id })),
    new Set((ee.data || []).map((x) => x.id)), membros as Membro[], dia, amanhaIso).filter((e) => e.lista.length || e.vazias.length);
  // Sumidos sozinhos só disparam o e-mail na segunda-feira (depois do culto de domingo), para não repetir todo dia
  const segunda = hoje.getUTCDay() === 1;
  if (!deHoje.length && !visitas.length && !oracoes.length && !escala.length && !recadosNovos.length && !(segunda && (sumidos.length || recados.length))) return Response.json({ ok: true, enviado: false, motivo: "nada para hoje" });

  // Trava de um e-mail por dia
  const { error: trava } = await sb.from("resumos_enviados").insert({ dia, quantidade: deHoje.length + visitas.length + sumidos.length + oracoes.length + escala.length + recados.length });
  if (trava) return Response.json({ ok: true, enviado: false, motivo: "resumo de hoje já enviado" });

  const textos = Object.fromEntries((modelos || []).map((x) => [x.tipo, x.texto]));
  const amanha = new Date(hoje); amanha.setUTCDate(amanha.getUTCDate() + 1);
  const semana = eventosEntre(membros as Membro[], amanha, 6);

  const linhaHoje = (ev: Evento) => {
    const texto = (textos[ev.tipo] || "").replaceAll("{nome}", nomeEvento(ev)).replaceAll("{idade}", String(ev.quantos)).replaceAll("{anos}", String(ev.quantos));
    const pessoas = [ev.membro, ev.conjuge].filter((p): p is Membro => !!p && p.aceita_mensagens !== false && !!telefoneWa(p.telefone));
    const botoes = pessoas.map((p) =>
      `<a href="https://api.whatsapp.com/send?phone=${telefoneWa(p.telefone)}&text=${encodeURIComponent(texto)}" style="display:inline-block;background:#1fa855;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:600;margin:4px 6px 0 0">WhatsApp ${pessoas.length > 1 ? esc(primeiroNome(p.nome)) : ""}</a>`).join("");
    const titulo = ev.tipo === "casamento" ? `💍 ${esc(nomeEvento(ev))} · ${ev.quantos} anos de casados` : `🎂 ${esc(ev.membro.nome)} · ${ev.quantos} anos`;
    return `<tr><td style="padding:12px 0;border-bottom:1px solid #eee"><div style="font-weight:600">${titulo}</div>${botoes || '<div style="color:#888;font-size:13px">sem WhatsApp cadastrado</div>'}</td></tr>`;
  };
  const linhaSemana = (ev: Evento) =>
    `<li>${ev.data.getUTCDate()}/${ev.data.getUTCMonth() + 1} · ${ev.tipo === "casamento" ? "💍 " + esc(nomeEvento(ev)) + ` (${ev.quantos} anos de casados)` : "🎂 " + esc(ev.membro.nome)}</li>`;

  // {culto}: próximo culto da Agenda (às 7h, o culto de hoje ainda conta)
  const ag = await sb.rpc("agenda_publica");
  const fraseCulto = ag.error ? "" : cultoProximo(ag.data?.itens || [], ag.data?.cultos || [], dia, 7 * 60);
  const linhaVisitante = ({ v, etapa, data }: Pendente) => {
    const texto = cultoNoTexto((textos[(v.aceitou_jesus ? "decisao_" : "visitante_") + etapa.id] || "").replaceAll("{nome}", primeiroNome(v.nome)), fraseCulto);
    const atraso = Math.round((+hoje - +data) / 86400000);
    const botao = v.aceita_mensagens !== false && telefoneWa(v.telefone)
      ? `<a href="https://api.whatsapp.com/send?phone=${telefoneWa(v.telefone)}&text=${encodeURIComponent(texto)}" style="display:inline-block;background:#1fa855;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:600;margin:4px 6px 0 0">WhatsApp</a>`
      : `<div style="color:#888;font-size:13px">${v.aceita_mensagens === false ? "não quer mensagens: falar pessoalmente" : "sem WhatsApp cadastrado"}</div>`;
    const extras = [atraso > 0 ? `${atraso} ${atraso === 1 ? "dia" : "dias"} de atraso` : "", v.quer_contato_pastor ? "quer conversar com o pastor" : "", v.responsavel ? "responsável: " + esc(v.responsavel) : ""].filter(Boolean).join(" · ");
    return `<tr><td style="padding:12px 0;border-bottom:1px solid #eee"><div style="font-weight:600">${v.aceitou_jesus ? "✝️" : "🙋"} ${esc(v.nome)} · ${esc(etapa.nome)}</div>${extras ? `<div style="color:#666;font-size:13px">${extras}</div>` : ""}${botao}</td></tr>`;
  };

  const linhaSumido = ({ m, ultima, dias, tel, proprio }: Ausente) => {
    const texto = (textos["ausente"] || "").replaceAll("{nome}", primeiroNome(m.nome));
    const p = partes(ultima);
    const botao = tel
      ? `<a href="https://api.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(texto)}" style="display:inline-block;background:#1fa855;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:600;margin:4px 6px 0 0">WhatsApp${proprio ? "" : " do responsável"}</a>`
      : `<div style="color:#888;font-size:13px">${m.aceita_mensagens === false ? "não quer mensagens: falar pessoalmente" : "sem WhatsApp cadastrado"}</div>`;
    return `<tr><td style="padding:12px 0;border-bottom:1px solid #eee"><div style="font-weight:600">🙏 ${esc(m.nome)} · ${Math.floor(dias / 7)} semanas sem vir</div><div style="color:#666;font-size:13px">última presença em ${p.d}/${p.m}</div>${botao}</td></tr>`;
  };

  // Pedido particular: no e-mail só aparece que chegou; o texto fica no app
  const linhaOracao = (o: { nome: string; pedido: string; sigilo: boolean; quer_contato: boolean; telefone: string }) =>
    `<tr><td style="padding:12px 0;border-bottom:1px solid #eee"><div style="font-weight:600">🙏 ${esc(o.nome || "Sem nome")}${o.quer_contato ? " · quer conversar" : ""}</div>
    <div style="color:#444;font-size:14px;white-space:pre-wrap">${o.sigilo ? "🔒 Pedido particular: leia no app." : esc(o.pedido.length > 300 ? o.pedido.slice(0, 300) + "…" : o.pedido)}</div>
    ${o.quer_contato && telefoneWa(o.telefone) ? `<a href="https://wa.me/${telefoneWa(o.telefone)}" style="display:inline-block;background:#1fa855;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:600;margin:4px 6px 0 0">WhatsApp</a>` : ""}</td></tr>`;

  const RC_TIPOS: Record<string, string> = { batismo: "💧 Batismo", discipulado: "📖 Discipulado", membro: "🏠 Ser membro", servir: "🙌 Quer servir",
    celula: "🏡 Quer uma célula", apresentacao: "👶 Apresentar filho", conversa: "🙏 Conversar com o pastor", visita: "🏠 Pedir visita", testemunho: "✨ Testemunho", acesso: "🔑 Pediu acesso à Minha Somos Um", escala_falta: "🙋 Não vai poder servir", oracao_respondida: "🙌 Deus respondeu a oração" };
  const linhaRecado = (r: { membro_id: string; tipo: string; texto: string; criado_em: string }) => {
    const m = (membros as Membro[]).find((x) => x.id === r.membro_id);
    const tel = m && telefoneWa(m.telefone);
    return `<tr><td style="padding:12px 0;border-bottom:1px solid #eee"><div style="font-weight:600">${esc(m ? m.nome : "Membro")} · ${esc(RC_TIPOS[r.tipo] || r.tipo)}</div>
    ${diasRecado(r) >= 3 ? `<div style="color:#781414;font-size:13px">⏳ esperando resposta há ${diasRecado(r)} dias</div>` : ""}
    ${r.texto ? `<div style="color:#444;font-size:14px;white-space:pre-wrap">${esc(r.texto.length > 300 ? r.texto.slice(0, 300) + "…" : r.texto)}</div>` : ""}
    ${tel ? `<a href="https://wa.me/${tel}" style="display:inline-block;background:#1fa855;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:600;margin:4px 6px 0 0">WhatsApp</a>` : ""}</td></tr>`;
  };

  const lembreteEscala = (c: Culto, p: { nome: string; f: string[] }, hojeC: boolean) => {
    const t = Date.UTC(+c.date.slice(0, 4), +c.date.slice(5, 7) - 1, +c.date.slice(8, 10)), d = ES_DIAS[new Date(t).getUTCDay()];
    return `Paz, ${p.nome}!\n\nPassando com este lembrete para o culto de ${hojeC ? "hoje" : "amanhã"}, ${d} (${c.date.slice(8, 10)}/${c.date.slice(5, 7)}), às ${c.hora}.\n\nVocê serve em: ${[...new Set(p.f)].join(" e ")}.\n\n${ES_AMOR}\n\nChegue pelo menos 30 minutos antes, para nos prepararmos juntos com calma.${new Date(t).getUTCDay() === 2 ? "\n\nImportante: ao final do culto, vamos empilhar as cadeiras para a aula de jiu-jitsu de quinta-feira." : ""}\n\nDeus abençoe!\n\nDiaconia — Ministério Cristão Somos Um`;
  };
  const blocoEscala = (e: ReturnType<typeof escalaProxima>[number]) => {
    const faltam = e.lista.filter((p) => !p.enviado);
    return `<h2 style="margin:20px 0 4px">⛪ Escala ${e.hoje ? "de hoje" : "de amanhã"}: ${esc(e.c.nome)} · ${esc(e.c.hora)}</h2>
    ${e.vazias.length ? `<div style="background:#faecec;color:#781414;padding:8px 12px;border-radius:8px;margin:6px 0">Sem responsável: ${esc(e.vazias.join(", "))}</div>` : ""}
    <div style="color:#666;font-size:13px">${e.lista.length - faltam.length} de ${e.lista.length} voluntários já avisados${faltam.length ? ". Toque para mandar o lembrete:" : "."}</div>
    <table style="width:100%;border-collapse:collapse">${e.lista.map((p) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eee"><div style="font-weight:600">${esc(p.nome)}${p.enviado ? ' <span style="color:#1f7a4d;font-weight:400">✓ avisado</span>' : ""}</div><div style="color:#666;font-size:13px">${esc([...new Set(p.f)].join(", "))}</div>
      ${!p.enviado && p.tel ? `<a href="https://api.whatsapp.com/send?phone=${p.tel}&text=${encodeURIComponent(lembreteEscala(e.c, p, e.hoje))}" style="display:inline-block;background:#1fa855;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:600;margin:4px 6px 0 0">WhatsApp</a>` : !p.enviado ? '<div style="color:#888;font-size:13px">sem WhatsApp cadastrado</div>' : ""}</td></tr>`).join("")}</table>`;
  };

  const html = `<div style="font-family:system-ui,Arial,sans-serif;max-width:560px;color:#1b1b1b">
    <div style="color:#666;margin-bottom:12px">${hoje.getUTCDate()} de ${MESES[hoje.getUTCMonth()]} · Ministério Cristão Somos Um</div>
    ${deHoje.length ? `<h2 style="margin:0 0 4px">Aniversariantes de hoje</h2>
    <table style="width:100%;border-collapse:collapse">${deHoje.map(linhaHoje).join("")}</table>` : ""}
    ${visitas.length ? `<h2 style="margin:${deHoje.length ? "20px" : "0"} 0 4px">Visitantes para contatar</h2>
    <table style="width:100%;border-collapse:collapse">${visitas.map(linhaVisitante).join("")}</table>` : ""}
    ${sumidos.length ? `<h2 style="margin:${deHoje.length || visitas.length ? "20px" : "0"} 0 4px">Sentimos falta (3 semanas sem vir)</h2>
    <table style="width:100%;border-collapse:collapse">${sumidos.map(linhaSumido).join("")}</table>` : ""}
    ${oracoes.length ? `<h2 style="margin:${deHoje.length || visitas.length || sumidos.length ? "20px" : "0"} 0 4px">Pedidos de oração novos</h2>
    <table style="width:100%;border-collapse:collapse">${oracoes.map(linhaOracao).join("")}</table>` : ""}
    ${recados.length ? `<h2 style="margin:20px 0 4px">📬 Recados da Minha Somos Um</h2><div style="color:#666;font-size:13px">A mensagem pronta e o botão "Resolvido" ficam na aba Hoje do app.</div>
    <table style="width:100%;border-collapse:collapse">${recados.map(linhaRecado).join("")}</table>` : ""}
    ${escala.map(blocoEscala).join("")}
    <p style="font-size:13px;color:#666">Toque no botão verde: o WhatsApp abre com a mensagem pronta. Depois marque como feito no <a href="${APP_URL}">app</a>.</p>
    ${semana.length ? `<h3 style="margin:20px 0 6px">Próximos dias</h3><ul style="padding-left:18px;margin:0">${semana.map(linhaSemana).join("")}</ul>` : ""}
  </div>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: Deno.env.get("RESUMO_DE") || "Somos Um <avisos@ministeriocristaosomosum.com.br>",
      to: para,
      subject: [
        deHoje.length ? `🎉 ${deHoje.length} ${deHoje.length === 1 ? "aniversário" : "aniversários"} hoje: ${deHoje.map(nomeEvento).join(", ")}` : "",
        visitas.length ? `🙋 ${visitas.length} ${visitas.length === 1 ? "visitante" : "visitantes"} para contatar` : "",
        sumidos.length ? `🙏 ${sumidos.length} sem vir há 3 semanas` : "",
        oracoes.length ? `🙏 ${oracoes.length} ${oracoes.length === 1 ? "pedido" : "pedidos"} de oração` : "",
        recados.length ? `📬 ${recados.length} ${recados.length === 1 ? "recado" : "recados"} da Minha Somos Um` : "",
        escala.length ? `⛪ escala ${escala.map((e) => (e.hoje ? "de hoje" : "de amanhã")).join(" e ")}` : "",
      ].filter(Boolean).join(" · "),
      html,
    }),
  });
  if (!r.ok) {
    await sb.from("resumos_enviados").delete().eq("dia", dia); // libera para tentar de novo
    console.error("resend", r.status, await r.text()); // o detalhe fica só no log do Supabase
    return Response.json({ ok: false }, { status: 502 });
  }
  return Response.json({ ok: true, enviado: true, aniversarios: deHoje.length, visitantes: visitas.length, sumidos: sumidos.length, oracoes: oracoes.length, escala: escala.length, recados: recados.length, destinatarios: para.length });
});
