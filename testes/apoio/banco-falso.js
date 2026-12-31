// Banco SIMULADO para os testes (nunca toca no Supabase de verdade).
//
// O navegador do teste roda o supabase-js de verdade; só que todo pedido para
// https://kucctooazibqfzlmqsws.supabase.co é desviado para cá. Aqui imitamos:
//   - a API REST (PostgREST): select / insert / update / upsert / delete com filtros e ordem
//   - as funções (RPC) usadas pelas páginas públicas
//   - login (Auth), fotos/comprovantes (Storage) e Edge Functions
//   - as REGRAS DE PERMISSÃO (RLS) do banco real, por perfil (as mesmas de testes/banco-real/permissoes.sql)
const crypto = require('crypto');
const { dadosIniciais, PESSOAS } = require('./dados');

const SUPABASE = 'https://kucctooazibqfzlmqsws.supabase.co';
const uuid = () => crypto.randomUUID();
const agoraIso = () => new Date().toISOString();
const hojeIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const digitos = (t) => String(t || '').replace(/\D/g, '');
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

// Chave primária de cada tabela (o padrão é "id")
const CHAVES = {
  config_mensagens: ['tipo'], usuarios_autorizados: ['email'], eventos_inscricao: ['codigo'], membros_documentos: ['membro_id'],
  atualizacoes_documentos: ['pedido_id'], resumo_destinatarios: ['email'], celula_membros: ['atividade_id', 'membro_id'],
  resumos_enviados: ['dia'], celula_relatorios: ['id'], tesouraria_config: ['chave'], membros_dons: ['membro_id'],
};
let proximoNumero = 100; // número da etiqueta do patrimônio (no banco real é automático)
// Valores padrão das colunas (iguais aos do banco real)
const PADROES = {
  conversa_horarios: () => ({ duracao_min: 30, local: '', com_quem: 'Pastor', membro_id: null, reservado_em: null, criado_por: '', criado_em: new Date().toISOString() }),
  enquetes: () => ({ so_membros: true, mostrar_resultado: true, fim: null, ativo: true, criado_por: '', criado_em: new Date().toISOString() }),
  ajudas: () => ({ membro_id: null, telefone: '', tipo: 'cesta', quantidade: 1, valor: null, forma_pagamento: null, descricao: '', entregue_em: hojeIso(), entregue_por: '', criado_em: new Date().toISOString() }),
  cuidados: () => ({ tipo: 'conversa', nota: '', feito_em: hojeIso(), feito_por: '', criado_em: new Date().toISOString() }),
  transmissoes: () => ({ youtube: '', instagram: '', inicio: agoraIso(), fim: null, criado_por: '', avisado_em: null, avisados: null }),
  mural: () => ({ tipo: 'aviso', texto: '', versiculos: '', topicos: [], imagem: '', link: '', membro_id: null, inicio: hojeIso(), fim: null, ativo: true, criado_por: '' }),
  membros: () => ({ telefone: '', email: '', estado_civil: 'solteiro', categoria: 'membro', situacao: 'ativo', batizado: false, foto: '', observacoes: '', token_link: uuid(), aceita_mensagens: true }),
  visitantes: () => ({ telefone: '', email: '', bairro: '', como_conheceu: '', convidado_por: '', primeira_vez: true, pedido_oracao: '', quer_contato_pastor: false, aceita_mensagens: true, lgpd_consentimento: false, primeira_visita: hojeIso(), ultima_visita: hojeIso(), visitas: 1, situacao: 'novo', responsavel: '', observacoes: '', origem: 'qrcode', membro_id: null, aceitou_jesus: null }),
  pedidos_oracao: () => ({ nome: '', telefone: '', sigilo: false, quer_contato: false, situacao: 'novo', observacoes: '' }),
  atualizacoes_cadastrais: () => ({ email: '', situacao: 'pendente', membro_id: null, resolvido_em: null, foto: '', tipo: 'adulto', campos: '', pedido_para: null }),
  inscricoes_evento: () => ({ telefone: '', acompanhantes: [], observacoes: '', pago: false, pago_em: null, forma_pagamento: null }),
  comprovantes_evento: () => ({ telefone: '', situacao: 'novo', conferido_em: null }),
  ofertas_evento: () => ({ telefone: '', pago: false, pago_em: null, observacoes: '', forma_pagamento: null }),
  agenda: () => ({ hora: '', local: '', descricao: '', culto: false, publico: true, ativo: true, criado_por: '' }),
  atividades: () => ({ tipo: 'culto', horario: '', lider: '', local: '', codigo: crypto.randomBytes(4).toString('hex'), ativa: true, lider_email: '' }),
  usuarios_autorizados: () => ({ nome: '', administrador: false, tesoureiro: false, midia: false }),
  presencas: () => ({ nome_informado: '', telefone_informado: '', origem: 'chamada', registrado_por: '', membro_id: null }),
  celula_relatorios: () => ({ visitantes: 0, decisoes: 0, oferta: 0, observacoes: '', pedidos_oracao: '', enviado_por: '' }),
  visitantes_contatos: () => ({ etapa: 'avulso', canal: 'whatsapp', nota: '' }),
  patrimonio: () => ({ numero: proximoNumero++, categoria: 'outros', quantidade: 1, local: '', estado: 'bom', situacao: 'em_uso', marca: '', serie: '', valor: null, origem: '', origem_nome: '', forma_pagamento: null, adquirido_em: null,
    responsavel_id: null, responsavel_nome: '', emprestado_id: null, emprestado_nome: '', devolver_em: null, baixa_em: null, baixa_motivo: '', foto: '', observacoes: '', conferido_em: null, conferido_por: '', criado_por: '' }),
  termos_doacao: () => ({ numero: proximoTermo++, token: uuid(), pessoa_id: null, pessoa_telefone: '', observacoes: '', codigo: '', pessoa_assinante: '', pessoa_documento: '', pessoa_assinatura: '', pessoa_assinou_em: null, pessoa_ip: '', pessoa_aparelho: '',
    igreja_assinante: '', igreja_cargo: '', igreja_assinatura: '', igreja_assinou_em: null, igreja_email: '', patrimonio_em: null, cancelado_em: null, cancelado_por: '', criado_por: '' }),
};
let proximoTermo = 1;
// Só estas colunas a equipe grava direto (GRANT por coluna no banco real); assinatura, só pelas funções
const COLUNAS_TERMO = ['tipo', 'pessoa_id', 'pessoa_nome', 'pessoa_telefone', 'itens', 'data_entrega', 'observacoes', 'texto'];
const codigoTermo = (t) => crypto.createHash('sha256').update(JSON.stringify([t.numero, t.tipo, t.pessoa_nome, t.itens, t.data_entrega, t.observacoes, t.texto])).digest('hex');
const tracoOk = (d) => typeof d === 'string' && d.length >= 40 && d.length <= 20000 && /^M[ML0-9 ]+$/.test(d);

// Regras (CHECK) do banco real nas tabelas que o público preenche: se o app deixar passar
// um dado que o banco recusa, a pessoa veria só "Não foi possível enviar" (o teste pega isso).
const hojeStr = () => hojeIso();
const CHECKS = {
  transmissoes: (l) => l.titulo?.length >= 3 && l.titulo.length <= 60 && !!(l.youtube || l.instagram) && (!l.youtube || /^https:\/\/((www|m)\.)?(youtube\.com|youtu\.be)\//.test(l.youtube)) && (!l.instagram || /^https:\/\/(www\.)?instagram\.com\//.test(l.instagram)),
  termos_doacao: (l) => ['recebida', 'entregue'].includes(l.tipo) && l.pessoa_nome?.trim().length >= 3 && Array.isArray(l.itens) && l.itens.length >= 1 && l.itens.length <= 40 && !!l.data_entrega && l.texto?.length >= 100 && l.texto.length <= 8000,
  patrimonio: (l) => l.nome?.trim().length >= 2 && l.nome.length <= 120 && l.quantidade >= 1 && l.quantidade <= 10000 && (l.valor == null || l.valor >= 0)
    && ['novo', 'bom', 'regular', 'ruim'].includes(l.estado) && ['em_uso', 'guardado', 'emprestado', 'manutencao', 'baixado'].includes(l.situacao)
    && (l.situacao !== 'baixado' || !!l.baixa_em) && (l.situacao !== 'emprestado' || l.emprestado_nome.trim().length >= 2) && (!l.foto || /^patrimonio\/[0-9a-f-]{36}-\d+\.jpg$/.test(l.foto)),
  visitantes: (l) => l.nome?.length >= 2 && l.nome.length <= 120 && String(l.telefone).length <= 30 && String(l.bairro || '').length <= 80 && String(l.pedido_oracao || '').length <= 1000,
  pedidos_oracao: (l) => String(l.nome).length <= 120 && String(l.telefone).length <= 20 && l.pedido?.length >= 3 && l.pedido.length <= 2000,
  inscricoes_evento: (l) => l.nome?.length >= 2 && l.nome.length <= 120 && String(l.telefone).length <= 20 && Array.isArray(l.acompanhantes) && l.acompanhantes.length <= 20 && JSON.stringify(l.acompanhantes).length <= 4000,
  ofertas_evento: (l) => l.nome?.length >= 2 && l.nome.length <= 120 && String(l.telefone).length <= 20 && Number(l.valor) > 0 && Number(l.valor) <= 100000 && [null, undefined, 'pix', 'dinheiro', 'debito', 'credito'].includes(l.forma_pagamento),
  comprovantes_evento: (l) => l.nome?.length >= 2 && l.nome.length <= 120 && String(l.telefone).length <= 20 && /^[a-z0-9-]{3,40}\/[0-9a-f-]{36}\.(jpg|pdf)$/.test(l.arquivo),
  atualizacoes_cadastrais: (l) => l.nome?.length >= 3 && l.nome.length <= 120 && l.lgpd_consentimento === true
    && ((l.pedido_para && l.telefone === '') || (String(l.telefone).length >= 10 && String(l.telefone).length <= 20))
    && (!l.nascimento || (l.nascimento >= '1900-01-01' && l.nascimento <= hojeStr()))
    && (!l.casamento || (l.casamento >= '1930-01-01' && l.casamento <= hojeStr()))
    && (!l.frequenta_desde || /^(19[5-9]\d|20\d\d)(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/.test(l.frequenta_desde))
    && (!l.foto || /^pedidos\/[0-9a-f-]{36}\.jpg$/.test(l.foto)) && (!l.sexo || ['masculino', 'feminino'].includes(l.sexo))
    && (!l.estado_civil || ['solteiro', 'casado', 'divorciado', 'viuvo', 'uniao_estavel'].includes(l.estado_civil)) && String(l.uf || '').length <= 2,
};

class ErroBanco extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
const negado = (tabela) => new ErroBanco(403, '42501', `new row violates row-level security policy for table "${tabela}"`);

class BancoFalso {
  constructor() {
    this.t = dadosIniciais();
    this.arquivos = {}; // storage: "bucket/caminho" -> true
    this.chamadas = []; // registro de tudo o que o app pediu (para conferir nos testes)
    this.falhas = []; // falhas forçadas: { quando: (req) => bool, status, corpo }
    this.emailsEnviados = [];
    this.fatores = {}; // duas etapas: email -> [{ id, status }]
    this.emergencia = {}; // email -> código de emergência
    this.exigirEtapas = false; // chave geral (duas_etapas_config)
    this.aal2 = new Set(); // sessões que já passaram pelo código do celular
  }

  // ---------- quem está usando ----------
  ctx(token) {
    const email = token ? (this.sessoes?.[token] || null) : null;
    const cadastro = email ? this.t.usuarios_autorizados.find((x) => x.email === email) : null;
    const aal2 = this.aal2.has(token), ligada = !!email && this.temEtapas(email);
    const etapaOk = aal2 || !(ligada || (this.exigirEtapas && !!cadastro?.administrador && !cadastro.midia));
    const u = etapaOk ? cadastro : null; // sem a segunda etapa, o banco não libera nada
    const lider = (atividadeId) => !!email && etapaOk && this.t.atividades.some((a) => a.id === atividadeId && a.tipo === 'celula' && a.lider_email && a.lider_email.toLowerCase() === email);
    return { email, aal2, ligada, etapaOk, anon: !email, autorizado: !!u && !u.midia, admin: !!u && u.administrador && !u.midia, tesoureiro: !!u && u.tesoureiro && !u.midia, midia: !!u && u.midia, lider };
  }

  temEtapas(email) { return (this.fatores[email] || []).some((f) => f.status === 'verified'); }

  // ---------- regras de permissão (espelho do RLS do banco real) ----------
  pode(tabela, op, linha, c) {
    const aut = c.autorizado;
    switch (tabela) {
      case 'membros':
        if (aut) return true;
        return false; // o líder só recebe nome, WhatsApp e nascimento, pela função celula_pessoas
      case 'membros_documentos': case 'atualizacoes_documentos':
        if (tabela === 'atualizacoes_documentos' && op === 'insert') return true;
        return c.admin;
      case 'atualizacoes_cadastrais':
        if (op === 'insert' && linha.situacao === 'pendente' && linha.membro_id == null && linha.resolvido_em == null) return true;
        return aut;
      case 'visitantes':
        if (op === 'insert' && linha.situacao === 'novo' && linha.membro_id == null && linha.responsavel === '' && linha.observacoes === '' && linha.visitas === 1 && linha.origem === 'qrcode') return true;
        return aut;
      case 'pedidos_oracao':
        if (op === 'insert' && linha.situacao === 'novo' && linha.observacoes === '') return true;
        return aut;
      case 'inscricoes_evento':
        if (op === 'insert' && this.inscricaoAberta(linha.evento) && linha.observacoes === '' && !linha.pago && linha.pago_em == null && linha.forma_pagamento == null) return true;
        return aut;
      case 'comprovantes_evento':
        if (op === 'insert' && linha.situacao === 'novo' && linha.conferido_em == null && String(linha.arquivo).split('/')[0] === linha.evento && this.t.eventos_inscricao.some((e) => e.codigo === linha.evento)) return true;
        return aut;
      case 'eventos_inscricao': return op === 'select' || aut;
      case 'tesouraria_lancamentos': case 'tesouraria_contas_fixas': return c.tesoureiro;
      case 'resumo_destinatarios': return c.admin;
      case 'patrimonio': return op === 'delete' ? c.admin : aut; // excluir de vez: só administrador
      case 'termos_doacao': { const livre = !linha.pessoa_assinou_em && !linha.igreja_assinou_em; return op === 'delete' ? c.admin && livre : op === 'update' ? aut && livre && !linha.cancelado_em : aut; }
      case 'termos_doacao_documentos': return op === 'select' && c.admin;
      case 'push_avisos': return c.admin && (op === 'select' || (op === 'insert' && linha.enviado_em == null));
      case 'minha_semeaduras': case 'tesouraria_config': return c.tesoureiro; // avisos de Pix: só tesoureiros
      case 'minha_recados': return aut; // o público só manda pela função minha_recado
      case 'resumos_enviados': return op === 'select' && aut;
      case 'agenda': case 'mural': case 'transmissoes': return aut || c.midia;
      case 'biblia_marcas': return false; // só a própria pessoa, pela função
      case 'propositos': return false; // só a própria pessoa, pelas funções
      case 'cartas_proposito': return false; // carta lacrada: só pelas funções
      case 'enquete_votos': return false; // voto secreto: só pelas funções
      case 'atividades': return aut || (op === 'select' && linha.tipo === 'celula' && !!linha.lider_email && linha.lider_email.toLowerCase() === c.email);
      case 'presencas': case 'celula_membros': case 'celula_relatorios': return aut || c.lider(linha.atividade_id);
      case 'usuarios_autorizados':
        if (op === 'select') return aut || linha.email === c.email;
        if (op === 'delete') return c.admin && linha.email !== c.email;
        return c.admin;
      default: return aut; // demais tabelas: só quem tem acesso liberado (e não é mídia)
    }
  }

  eqConta(e) {
    const vs = this.t.enquete_votos.filter((v) => v.enquete_id === e.id);
    return { total: vs.length, votos: e.opcoes.map((_, i) => vs.filter((v) => v.opcao === i).length) };
  }

  // Igual à função minha_entrar_achar do banco real (limite de 5 erros por número em 1 hora)
  entrarAchar(telefone, nascimento) {
    const tel = digitos(telefone).slice(-8);
    if (tel.length < 8 || !nascimento) return { ok: false, motivo: 'dados' };
    this.errosEntrar = (this.errosEntrar || []).filter((e) => Date.now() - e.em < 36e5);
    if (this.errosEntrar.filter((e) => e.tel === tel).length >= 5) return { ok: false, motivo: 'espera' };
    const m = this.t.membros.find((x) => x.situacao === 'ativo' && x.nascimento === nascimento && digitos(x.telefone).slice(-8) === tel);
    if (!m) { this.errosEntrar.push({ tel, em: Date.now() }); return { ok: false, motivo: 'nao_achou' }; }
    return { ok: true, membro_id: m.id };
  }

  // Imita a função entrar-codigo: em vez de mandar e-mail, guarda o código em this.emails
  entrarCodigo(corpo) {
    if (this.semCotaEmail) return { ok: false, motivo: 'limite' };
    const r = this.entrarAchar(corpo.telefone, corpo.nascimento);
    if (!r.ok) return r;
    const m = this.t.membros.find((x) => x.id === r.membro_id);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.email || '')) return { ok: false, motivo: 'sem_email' };
    const c = { id: uuid(), membro_id: m.id, codigo: String(Math.floor(Math.random() * 1e6)).padStart(6, '0'), em: Date.now(), tentativas: 0 };
    (this.codigosEntrar = this.codigosEntrar || []).push(c);
    (this.emails = this.emails || []).push({ para: m.email, codigo: c.codigo });
    const [u, d] = m.email.split('@');
    return { ok: true, pedido: c.id, email: `${u.slice(0, 2)}•••@${d}` };
  }

  inscricaoAberta(codigo) { return this.t.eventos_inscricao.some((e) => e.codigo === codigo && e.ativo && new Date(e.prazo) > new Date()); }

  linhas(tabela) {
    if (tabela === 'presencas_resumo') {
      const g = {};
      for (const p of this.t.presencas) { const k = p.atividade_id + '|' + p.data; g[k] = g[k] || { atividade_id: p.atividade_id, data: p.data, total: 0, pelo_qr: 0, sem_cadastro: 0 }; g[k].total++; if (p.origem === 'qrcode') g[k].pelo_qr++; if (!p.membro_id) g[k].sem_cadastro++; }
      return Object.values(g);
    }
    if (tabela === 'ultima_presenca') {
      const g = {};
      for (const p of this.t.presencas.filter((x) => x.membro_id)) { const x = g[p.membro_id] = g[p.membro_id] || { membro_id: p.membro_id, ultima: p.data, primeira: p.data, vezes: 0 }; x.vezes++; if (p.data > x.ultima) x.ultima = p.data; if (p.data < x.primeira) x.primeira = p.data; }
      return Object.values(g);
    }
    if (!this.t[tabela]) throw new ErroBanco(404, '42P01', `relation "public.${tabela}" does not exist`);
    return this.t[tabela];
  }

  // ---------- filtros do PostgREST ----------
  static valor(v) { if (v === 'null') return null; if (v === 'true') return true; if (v === 'false') return false; return v; }
  static lista(v) { return v.replace(/^\(|\)$/g, '').match(/("([^"\\]|\\.)*"|[^,]+)/g)?.map((x) => x.replace(/^"|"$/g, '')) || []; }
  static compara(a, b) { if (a == null && b == null) return 0; if (a == null) return 1; if (b == null) return -1; if (typeof a === 'number' || typeof b === 'number') return Number(a) - Number(b); return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0; }
  static testa(linha, col, expr) {
    let neg = false;
    if (expr.startsWith('not.')) { neg = true; expr = expr.slice(4); }
    const i = expr.indexOf('.'); const op = expr.slice(0, i); const v = expr.slice(i + 1);
    const a = linha[col];
    let r;
    switch (op) {
      case 'eq': r = v === 'true' || v === 'false' ? a === (v === 'true') : String(a) === v && a != null; break;
      case 'neq': r = String(a) !== v; break;
      case 'gt': r = a != null && BancoFalso.compara(a, isNaN(v) ? v : Number(v)) > 0; break;
      case 'gte': r = a != null && BancoFalso.compara(a, isNaN(v) ? v : Number(v)) >= 0; break;
      case 'lt': r = a != null && BancoFalso.compara(a, isNaN(v) ? v : Number(v)) < 0; break;
      case 'lte': r = a != null && BancoFalso.compara(a, isNaN(v) ? v : Number(v)) <= 0; break;
      case 'is': r = v === 'null' ? a == null : a === BancoFalso.valor(v); break;
      case 'in': r = BancoFalso.lista(v).includes(String(a)); break;
      case 'like': case 'ilike': {
        // Como no Postgres: % e * = qualquer coisa, _ = um caractere, \_ e \% = o próprio caractere
        let padrao = '';
        for (let i = 0; i < v.length; i++) {
          const ch = v[i];
          if (ch === '\\' && i + 1 < v.length) { padrao += v[++i].replace(/[.+?^${}()|[\]\\*]/g, '\\$&'); continue; }
          padrao += ch === '%' || ch === '*' ? '.*' : ch === '_' ? '.' : ch.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
        }
        const re = new RegExp('^' + padrao + '$', op === 'ilike' ? 'i' : '');
        r = a != null && re.test(String(a)); break;
      }
      case 'cs': {
        const alvo = v.startsWith('{') && !v.startsWith('{"') && !v.includes(':') ? BancoFalso.lista(v.replace(/^\{|\}$/g, '')) : JSON.parse(v);
        if (Array.isArray(alvo)) r = Array.isArray(a) && alvo.every((x) => a.includes(x));
        else r = a && Object.entries(alvo).every(([k, x]) => JSON.stringify(a[k]) === JSON.stringify(x));
        break;
      }
      default: throw new ErroBanco(400, 'PGRST100', `operador não suportado no banco simulado: ${op}`);
    }
    return neg ? !r : r;
  }
  static filtra(linhas, params) {
    let out = linhas;
    for (const [k, v] of params) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue;
      if (k === 'or') {
        const partes = v.replace(/^\(|\)$/g, '').split(',');
        out = out.filter((l) => partes.some((p) => { const [c, ...resto] = p.split('.'); return BancoFalso.testa(l, c, resto.join('.')); }));
        continue;
      }
      out = out.filter((l) => BancoFalso.testa(l, k, v));
    }
    return out;
  }
  static ordena(linhas, ordem) {
    if (!ordem) return linhas;
    const regras = ordem.split(',').map((o) => { const [c, dir = 'asc', nulos] = o.split('.'); return { c, dir, nulos }; });
    return [...linhas].sort((a, b) => {
      for (const { c, dir } of regras) { const x = BancoFalso.compara(a[c], b[c]) * (dir === 'desc' ? -1 : 1); if (x) return x; }
      return 0;
    });
  }
  static colunas(linhas, select) {
    if (!select || select === '*') return linhas.map((l) => ({ ...l }));
    const cols = select.split(',').map((s) => s.trim());
    return linhas.map((l) => Object.fromEntries(cols.map((c) => [c, l[c] ?? null])));
  }

  // ---------- REST ----------
  rest(metodo, tabela, params, corpo, cab, c) {
    const prefer = cab['prefer'] || '';
    const umSo = (cab['accept'] || '').includes('vnd.pgrst.object');
    const devolve = prefer.includes('return=representation');
    let resultado;
    if (tabela === 'termos_doacao' && ['POST', 'PATCH'].includes(metodo) && [corpo].flat().some((l) => Object.keys(l).some((k) => !COLUNAS_TERMO.includes(k)))) throw new ErroBanco(403, '42501', 'permission denied for table termos_doacao');
    if (metodo === 'GET' || metodo === 'HEAD') {
      const todas = this.linhas(tabela).filter((l) => this.pode(tabela, 'select', l, c));
      let r = BancoFalso.ordena(BancoFalso.filtra(todas, params), params.get('order'));
      const total = r.length;
      const off = Number(params.get('offset') || 0); if (params.get('limit')) r = r.slice(off, off + Number(params.get('limit')));
      resultado = { linhas: BancoFalso.colunas(r, params.get('select')), total };
    } else if (metodo === 'POST') {
      const lista = Array.isArray(corpo) ? corpo : [corpo];
      const upsert = prefer.includes('resolution=merge-duplicates');
      const chave = params.get('on_conflict') ? params.get('on_conflict').split(',') : (CHAVES[tabela] || ['id']);
      const novas = [];
      for (const bruto of lista) {
        const linha = { ...(PADROES[tabela] ? PADROES[tabela]() : {}), ...(chave.length === 1 && chave[0] === 'id' && !bruto.id ? { id: uuid() } : {}), criado_em: agoraIso(), ...bruto };
        if (tabela === 'membros' && !linha.foto) throw new ErroBanco(400, 'P0001', 'FOTO_OBRIGATORIA: todo cadastro precisa de foto');
        const tabelaArr = this.linhas(tabela);
        const existente = tabelaArr.find((l) => chave.every((k) => String(l[k]) === String(linha[k])));
        if (existente && !upsert) throw new ErroBanco(409, '23505', `duplicate key value violates unique constraint "${tabela}_pkey"`);
        if (existente) {
          if (!this.pode(tabela, 'update', existente, c)) throw negado(tabela);
          Object.assign(existente, bruto); novas.push(existente);
        } else {
          if (!this.pode(tabela, 'insert', linha, c)) throw negado(tabela);
          if (CHECKS[tabela] && !CHECKS[tabela](linha)) throw new ErroBanco(400, '23514', `new row for relation "${tabela}" violates check constraint`);
          // gatilho do banco real: visitante repetido (mesmo WhatsApp) não duplica, só soma a visita
          if (tabela === 'visitantes' && digitos(linha.telefone).length >= 10) {
            const ja = tabelaArr.find((v) => digitos(v.telefone).slice(-10) === digitos(linha.telefone).slice(-10));
            if (ja) { ja.visitas += ja.ultima_visita < linha.ultima_visita ? 1 : 0; ja.ultima_visita = linha.ultima_visita; if (linha.pedido_oracao) ja.pedido_oracao = (ja.pedido_oracao + '\n' + linha.pedido_oracao).trim(); continue; }
          }
          tabelaArr.push(linha); novas.push(linha);
        }
      }
      resultado = { linhas: devolve ? novas.map((l) => ({ ...l })) : [], total: novas.length, status: 201 };
    } else if (metodo === 'PATCH') {
      const alvo = BancoFalso.filtra(this.linhas(tabela), params).filter((l) => this.pode(tabela, 'select', l, c) && this.pode(tabela, 'update', l, c));
      for (const l of alvo) {
        if (tabela === 'membros' && l.foto && corpo.foto === '') throw new ErroBanco(400, 'P0001', 'FOTO_OBRIGATORIA: não é possível remover a foto sem colocar outra');
        const depois = { ...l, ...corpo };
        if (!this.pode(tabela, 'update', depois, c)) throw negado(tabela);
        Object.assign(l, corpo);
      }
      resultado = { linhas: devolve ? alvo.map((l) => ({ ...l })) : [], total: alvo.length };
    } else if (metodo === 'DELETE') {
      const arr = this.linhas(tabela);
      const alvo = BancoFalso.filtra(arr, params).filter((l) => this.pode(tabela, 'select', l, c) && this.pode(tabela, 'delete', l, c));
      this.t[tabela] = arr.filter((l) => !alvo.includes(l));
      resultado = { linhas: devolve ? alvo : [], total: alvo.length };
    }
    if (devolve || metodo === 'GET') {
      if (umSo) {
        if (resultado.linhas.length !== 1) throw new ErroBanco(406, 'PGRST116', 'JSON object requested, multiple (or no) rows returned');
        return { status: 200, corpo: resultado.linhas[0], total: resultado.total };
      }
      return { status: resultado.status || 200, corpo: resultado.linhas, total: resultado.total };
    }
    return { status: resultado.status || 204, corpo: null, total: resultado.total };
  }

  // ---------- funções (RPC), iguais às do banco real ----------
  rpc(nome, a, c) {
    const hoje = hojeIso();
    const atividadeHoje = (cod) => this.t.atividades.find((x) => x.codigo === cod && x.ativa && (x.dia_semana == null || new Date().getDay() === x.dia_semana));
    switch (nome) {
      case 'duas_etapas_situacao': return { ok: c.etapaOk, ligada: c.ligada, exigir: this.exigirEtapas, codigo_emergencia: !!this.emergencia[c.email] };
      case 'duas_etapas_codigo_novo':
        if (!c.aal2) throw new ErroBanco(403, '42501', 'falta a segunda etapa');
        this.codigosEmitidos = (this.codigosEmitidos || 0) + 1;
        return (this.emergencia[c.email] = 'ABCD-EFGH-JKLM-NPQ' + (this.codigosEmitidos + 1));
      case 'duas_etapas_usar_codigo': {
        const limpo = (x) => String(x || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
        if (!this.emergencia[c.email] || limpo(this.emergencia[c.email]) !== limpo(a.p_codigo)) return false;
        delete this.emergencia[c.email]; delete this.fatores[c.email]; return true;
      }
      case 'duas_etapas_lista': return c.admin ? this.t.usuarios_autorizados.map((u) => ({ email: u.email, ligada: this.temEtapas(u.email) })) : [];
      case 'duas_etapas_zerar':
        if (!c.admin || !c.aal2) throw new ErroBanco(403, '42501', 'sem acesso');
        if (a.p_email === c.email) return false;
        delete this.emergencia[a.p_email]; delete this.fatores[a.p_email]; return true;
      case 'agenda_publica': {
        const ontem = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
        const itens = this.t.agenda.filter((x) => x.ativo && x.publico && (x.tipo === 'fixo' || (x.data_fim || x.data) >= ontem))
          .map(({ id, tipo, titulo, data, data_fim, dia_semana, semana_do_mes, hora, local, descricao, culto }) => ({ id, tipo, titulo, data, data_fim: data_fim ?? null, dia_semana: dia_semana ?? null, semana_do_mes: semana_do_mes ?? null, hora, local, descricao, culto }));
        const cultos = this.t.cultos.filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.data.date || '') && x.data.date >= ontem).map((x) => ({ data: x.data.date, hora: x.data.hora, nome: x.data.nome }));
        return { itens, cultos };
      }
      case 'tesouraria_saldo_antes': {
        const s = { dinheiro: 0, banco: 0 };
        if (c.tesoureiro) for (const x of this.t.tesouraria_lancamentos) if (x.data < a.p_data) s[x.forma_pagamento === 'Dinheiro' ? 'dinheiro' : 'banco'] += (x.tipo === 'entrada' ? 1 : -1) * x.valor;
        return s;
      }
      case 'inscricao_aberta': return this.inscricaoAberta(a.p_evento);
      case 'presenca_atividade': {
        const x = this.t.atividades.find((y) => y.codigo === a.p_codigo && y.ativa);
        return x ? [{ nome: x.nome, tipo: x.tipo, dia_semana: x.dia_semana ?? null, horario: x.horario, hoje_ok: x.dia_semana == null || new Date().getDay() === x.dia_semana }] : [];
      }
      case 'presenca_familia': return this.familia(a.p_codigo, a.p_telefone).map(({ pos, nome: n, titular }) => ({ pos, nome: n, titular }));
      case 'presenca_registrar': {
        const at = this.t.atividades.find((y) => y.codigo === a.p_codigo && y.ativa);
        if (!at) return { ok: false, motivo: 'codigo' };
        if (at.dia_semana != null && new Date().getDay() !== at.dia_semana) return { ok: false, motivo: 'dia' };
        const tel = digitos(a.p_telefone).slice(0, 15);
        if ((a.p_pos || []).length) {
          const fam = this.familia(a.p_codigo, a.p_telefone).filter((f) => a.p_pos.includes(f.pos));
          if (!fam.length) return { ok: false, motivo: 'pessoa' };
          for (const f of fam) if (!this.t.presencas.some((p) => p.atividade_id === at.id && p.data === hoje && p.membro_id === f.id)) this.t.presencas.push({ ...PADROES.presencas(), id: uuid(), atividade_id: at.id, data: hoje, membro_id: f.id, telefone_informado: tel, origem: 'qrcode', criado_em: agoraIso() });
          return { ok: true, atividade: at.nome, nomes: fam.map((f) => f.nome) };
        }
        if (String(a.p_nome || '').trim().length < 3 || tel.length < 10) return { ok: false, motivo: 'nome' };
        if (!this.t.presencas.some((p) => p.atividade_id === at.id && p.data === hoje && !p.membro_id && p.telefone_informado === tel)) this.t.presencas.push({ ...PADROES.presencas(), id: uuid(), atividade_id: at.id, data: hoje, nome_informado: a.p_nome.trim().slice(0, 80), telefone_informado: tel, origem: 'qrcode', criado_em: agoraIso() });
        return { ok: true, atividade: at.nome, nomes: [a.p_nome.trim().split(' ')[0]], sem_cadastro: true };
      }
      case 'minha_entrar_confirmar': {
        const c = (this.codigosEntrar || []).find((x) => x.id === a.p_pedido);
        if (!c || c.usado || Date.now() - c.em > 15 * 6e4 || c.tentativas >= 5) return { ok: false, motivo: 'expirou' };
        c.tentativas++;
        if (digitos(a.p_codigo) !== c.codigo) return { ok: false, motivo: 'codigo', restam: 5 - c.tentativas };
        c.usado = true;
        return { ok: true, token: this.t.membros.find((m) => m.id === c.membro_id).token_link };
      }
      case 'minha_entrar_pedir_acesso': {
        const r = this.entrarAchar(a.p_telefone, a.p_nascimento);
        if (['espera', 'dados'].includes(r.motivo)) return r;
        if (r.ok && !this.t.minha_recados.some((x) => x.membro_id === r.membro_id && x.tipo === 'acesso' && x.situacao === 'novo'))
          this.t.minha_recados.push({ id: uuid(), membro_id: r.membro_id, tipo: 'acesso', texto: 'Pediu acesso à Minha Somos Um pelo celular', criado_em: agoraIso(), situacao: 'novo', resolvido_em: null, resolvido_por: '' });
        return { ok: true };
      }
      case 'ao_vivo_agora': {
        const t = this.t.transmissoes.filter((x) => !x.fim && Date.now() - new Date(x.inicio) < 4 * 36e5).sort((x, y) => (x.inicio < y.inicio ? 1 : -1))[0];
        return t ? { id: t.id, titulo: t.titulo, youtube: t.youtube, instagram: t.instagram, inicio: t.inicio } : null;
      }
      case 'mural_publico': {
        const hj = hoje;
        const vale = this.t.mural.filter((x) => x.ativo && x.inicio <= hj && (!x.fim || x.fim >= hj)).sort((x, y) => (x.inicio < y.inicio ? 1 : -1));
        const pal = vale.find((x) => x.tipo === 'palavra');
        return vale.filter((x) => x.tipo !== 'palavra' || x === pal).sort((x, y) => (y.tipo === 'palavra') - (x.tipo === 'palavra'))
          .map((x) => ({ id: x.id, tipo: x.tipo, titulo: x.titulo, texto: x.texto, versiculos: x.versiculos, topicos: x.topicos, imagem: x.imagem, link: x.link, inicio: x.inicio, fim: x.fim,
            autor: x.tipo === 'testemunho' ? (this.t.membros.find((m) => m.id === x.membro_id)?.nome || '').trim().split(' ')[0] || null : null }));
      }
      case 'minha_leitura': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return null;
        const minhas = () => this.t.leitura_marcas.filter((x) => x.membro_id === m.id);
        const n = Math.max(0, ...minhas().map((x) => x.n));
        if (a.p_acao === 'li' && n < 365) this.t.leitura_marcas.push({ membro_id: m.id, n: n + 1, lido_em: hoje });
        if (a.p_acao === 'desfazer' && n > 0) this.t.leitura_marcas = this.t.leitura_marcas.filter((x) => !(x.membro_id === m.id && x.n === n && x.lido_em === hoje));
        const l = minhas();
        return { lidos: l.length, hoje: l.filter((x) => x.lido_em === hoje).length, dias: [...new Set(l.map((x) => x.lido_em))] };
      }
      case 'minha_biblia': {
        if (this.semBiblia) throw new Error('função não existe');
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return null;
        const meu = (x) => x.membro_id === m.id && x.dia === a.p_dia;
        if (a.p_dia >= 1 && a.p_dia <= 365) {
          if (a.p_lido === false) this.t.biblia_marcas = this.t.biblia_marcas.filter((x) => !meu(x));
          else if (!this.t.biblia_marcas.some(meu)) this.t.biblia_marcas.push({ membro_id: m.id, ano: 2027, dia: a.p_dia, lido_em: hoje });
        }
        const l = this.t.biblia_marcas.filter((x) => x.membro_id === m.id);
        return { dias: l.map((x) => x.dia).sort((x, y) => x - y), datas: [...new Set(l.map((x) => x.lido_em))] };
      }
      case 'minha_kids_checkin': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return { ok: false, motivo: 'link' };
        const filhos = this.t.membros.filter((f) => f.situacao === 'ativo' && (f.pai_id === m.id || f.mae_id === m.id) && f.nascimento && (Date.now() - new Date(f.nascimento)) / 31557600000 < 12);
        const aberto = () => this.t.kids_checkin.find((k) => k.responsavel_id === m.id && k.data === hoje && !k.saida_em);
        if (Array.isArray(a.p_filhos) && a.p_filhos.length) {
          const cod = aberto()?.codigo || String(Math.floor(Math.random() * 10000)).padStart(4, '0');
          for (const f of filhos) if (a.p_filhos.includes(f.token_link) && !this.t.kids_checkin.some((k) => k.crianca_id === f.id && k.data === hoje))
            this.t.kids_checkin.push({ id: uuid(), crianca_id: f.id, responsavel_id: m.id, data: hoje, codigo: cod, entrada_em: agoraIso(), saida_em: null, saida_por: '' });
        }
        return { ok: true, codigo: aberto()?.codigo || null, criancas: filhos.map((f) => { const k = this.t.kids_checkin.find((x) => x.crianca_id === f.id && x.data === hoje);
          return { token: f.token_link, nome: f.nome.trim().split(' ')[0], entrou: !!k && !k.saida_em, saiu: !!k?.saida_em }; }) };
      }
      case 'minha_carteirinha': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return null;
        return { nome: m.nome.trim(), categoria: m.categoria, batizado: !!m.batizado, data_batismo: m.data_batismo || null, desde: Number((m.frequenta_desde || (m.data_batismo >= '2021-06-21' && m.data_batismo) || '').slice(0, 4)) || null,
          frequenta_desde: m.frequenta_desde || null, nascimento: m.nascimento || null, codigo: m.cartao_codigo, tem_foto: !!m.foto };
      }
      case 'carteirinha_conferir': {
        const cod = String(a.p_codigo || '').trim().toUpperCase();
        const m = cod.length === 10 && this.t.membros.find((x) => x.cartao_codigo === cod);
        if (!m) return null;
        const p = m.nome.trim().split(/\s+/);
        return { nome: p.length > 1 ? `${p[0]} ${p.at(-1)[0]}.` : p[0], categoria: m.categoria, ativo: m.situacao === 'ativo', desde: Number((m.frequenta_desde || (m.data_batismo >= '2021-06-21' && m.data_batismo) || '').slice(0, 4)) || null };
      }
      case 'minha_push_salvar': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return { ok: false, motivo: 'link' };
        this.t.push_inscricoes = (this.t.push_inscricoes || []).filter((i) => i.endpoint !== a.p_endpoint);
        this.t.push_inscricoes.push({ endpoint: a.p_endpoint, membro_id: m.id, p256dh: a.p_p256dh, auth: a.p_auth });
        return { ok: true };
      }
      case 'minha_push_remover': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token);
        this.t.push_inscricoes = (this.t.push_inscricoes || []).filter((i) => !(m && i.endpoint === a.p_endpoint && i.membro_id === m.id));
        return { ok: true };
      }
      case 'minha_uso_marcar': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m || !['abriu', 'instalado', 'versiculo', 'versiculo_texto', 'convite'].includes(a.p_tipo)) return null;
        const u = this.t.minha_uso.find((x) => x.membro_id === m.id && x.dia === hojeIso() && x.tipo === a.p_tipo);
        if (!u) this.t.minha_uso.push({ membro_id: m.id, dia: hojeIso(), tipo: a.p_tipo, vezes: 1 }); else if (u.vezes < 50) u.vezes++;
        return null;
      }
      case 'minha_uso_relatorio': { // números simplificados: no simulado tudo conta como deste mês
        if (!(c.autorizado && !c.midia)) return null;
        const t = this.t.minha_uso, pessoas = [...new Set(t.map((u) => u.membro_id))], soma = (l) => l.reduce((s, u) => s + u.vezes, 0);
        return { desde: t.map((u) => u.dia).sort()[0] || null,
          pessoas: pessoas.map((p) => ({ membro_id: p, instalou: t.find((u) => u.membro_id === p && u.tipo === 'instalado')?.dia || null, dias: t.filter((u) => u.membro_id === p && u.tipo === 'abriu').length })),
          compartilhou: ['versiculo', 'versiculo_texto', 'convite'].map((tipo) => { const l = t.filter((u) => u.tipo === tipo); return { tipo, total: soma(l), mes: soma(l), pessoas: l.length }; }).filter((x) => x.total),
          versiculo_pessoas: new Set(t.filter((u) => u.tipo.startsWith('versiculo')).map((u) => u.membro_id)).size,
          semanas: [{ ini: hojeIso(), pessoas: new Set(t.filter((u) => u.tipo === 'abriu').map((u) => u.membro_id)).size }] };
      }
      case 'minha_visto': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token);
        if (m && (!m.minha_visto_em || Date.now() - Date.parse(m.minha_visto_em) > 36e5)) m.minha_visto_em = agoraIso();
        return null;
      }
      case 'retrospectiva_igreja': { // números simplificados (o banco real conta escalas, presença etc.)
        if (!(c.autorizado && !c.midia)) return null;
        const ano = String(a.p_ano), noAno = (d) => String(d || '').startsWith(ano);
        const insc = (this.t.inscricoes_evento || []).filter((i) => noAno(i.criado_em));
        return { ano: a.p_ano, cultos_escala: 0, servicos: 0, servidores: 0, ...(this.retro || {}),
          presencas: this.t.presencas.filter((p) => noAno(p.data)).length, pessoas_presentes: new Set(this.t.presencas.filter((p) => noAno(p.data)).map((p) => p.membro_id || p.nome_informado)).size,
          encontros: new Set(this.t.presencas.filter((p) => noAno(p.data)).map((p) => p.atividade_id + p.data)).size,
          apresentacoes: (this.t.certificados || []).filter((x) => x.tipo === 'apresentacao' && noAno(x.data)).length,
          eventos: new Set(insc.map((i) => i.evento)).size, inscritos: insc.reduce((t, i) => t + 1 + (i.acompanhantes || []).length, 0),
          oracoes: 0, oracoes_respondidas: 0, capitulos: this.t.leitura_marcas.filter((l) => noAno(l.lido_em)).length, leitores: 0, testemunhos: 0 };
      }
      case 'enquete_resultados': {
        if (!(c.autorizado && !c.midia)) return null;
        return Object.fromEntries(this.t.enquetes.map((e) => [e.id, this.eqConta(e)]));
      }
      case 'minha_enquetes': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return null;
        const pode = (e) => !e.so_membros || ['membro', 'obreiro', 'lider', 'pastor'].includes(m.categoria);
        return this.t.enquetes.filter((e) => e.ativo && (!e.fim || e.fim >= hoje) && pode(e)).map((e) => {
          const v = this.t.enquete_votos.find((x) => x.enquete_id === e.id && x.membro_id === m.id);
          return { id: e.id, pergunta: e.pergunta, opcoes: e.opcoes, fim: e.fim, meu_voto: v ? v.opcao : null, resultado: e.mostrar_resultado && v ? this.eqConta(e) : null };
        });
      }
      case 'minha_votar': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return { erro: 'link' };
        const e = this.t.enquetes.find((x) => x.id === a.p_enquete && x.ativo && (!x.fim || x.fim >= hoje));
        if (!e) return { erro: 'encerrada' };
        if (e.so_membros && !['membro', 'obreiro', 'lider', 'pastor'].includes(m.categoria)) return { erro: 'so_membros' };
        if (!(a.p_opcao >= 0 && a.p_opcao < e.opcoes.length)) return { erro: 'opcao' };
        const v = this.t.enquete_votos.find((x) => x.enquete_id === e.id && x.membro_id === m.id);
        if (v) v.opcao = a.p_opcao; else this.t.enquete_votos.push({ enquete_id: e.id, membro_id: m.id, opcao: a.p_opcao });
        return { ok: true, resultado: e.mostrar_resultado ? this.eqConta(e) : null };
      }
      case 'minha_horarios': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return null;
        const agora = Date.now(), fut = this.t.conversa_horarios.filter((h) => new Date(h.inicio) > agora).sort((x, y) => (x.inicio < y.inicio ? -1 : 1));
        const pub = (h) => ({ id: h.id, inicio: h.inicio, local: h.local, com_quem: h.com_quem });
        const meu = fut.find((h) => h.membro_id === m.id);
        return { meu: meu ? pub(meu) : null, livres: fut.filter((h) => !h.membro_id && new Date(h.inicio) > agora + 3600e3).map(pub) };
      }
      case 'meu_proposito': case 'meu_proposito_salvar': case 'meu_proposito_mes': case 'meu_proposito_alcancado': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        const dia = this.diaProposito || hoje, aberto = dia.startsWith('2027'); // os testes escolhem o dia
        const p = m && this.t.propositos.find((x) => x.membro_id === m.id && x.ano === 2027);
        if (nome === 'meu_proposito') {
          if (!m || dia < '2027-01-01' || dia > '2028-01-31') return null;
          return { aberto, mes: aberto ? Number(dia.slice(5, 7)) : 12, proposito: p ? { area: p.area, alvo: p.alvo, passo: p.passo, meses: p.meses, alcancado_em: p.alcancado_em } : null };
        }
        if (!m) return { erro: 'link' };
        if (!aberto) return { erro: 'prazo' };
        if (nome === 'meu_proposito_salvar') {
          const alvo = String(a.p_alvo || '').trim(), passo = String(a.p_passo || '').trim();
          if (!['deus', 'familia', 'caminhada', 'servir', 'alcancar', 'outro'].includes(a.p_area) || alvo.length < 3 || alvo.length > 300 || passo.length > 200) return { erro: 'texto' };
          if (p) Object.assign(p, { area: a.p_area, passo, alcancado_em: p.alvo === alvo ? p.alcancado_em : null, alvo });
          else this.t.propositos.push({ membro_id: m.id, ano: 2027, area: a.p_area, alvo, passo, meses: {}, alcancado_em: null });
          return { ok: true };
        }
        if (nome === 'meu_proposito_mes' && !['avancei', 'firme', 'recomecar'].includes(a.p_como)) return { erro: 'como' };
        if (!p) return { erro: 'nada' };
        if (nome === 'meu_proposito_mes') p.meses[Number(dia.slice(5, 7))] = { como: a.p_como, nota: String(a.p_nota || '').trim().slice(0, 500) };
        else p.alcancado_em = a.p_sim ? dia : null;
        return { ok: true };
      }
      case 'carta_rapida_abrir': case 'carta_rapida_guardar': { // só no Culto da Virada (31/12/2026)
        const abrir = nome === 'carta_rapida_abrir', texto = String(a.p_texto || '').trim();
        if (this.cartaRapidaFim) return abrir ? { ok: false, motivo: 'fim' } : { erro: 'prazo' };
        if (!abrir && (texto.length < 3 || texto.length > 4000)) return { erro: 'texto' };
        const r = this.entrarAchar(a.p_telefone, a.p_nascimento);
        if (!r.ok) return abrir ? r : { erro: r.motivo };
        const m = this.t.membros.find((x) => x.id === r.membro_id), carta = this.t.cartas_proposito.find((x) => x.membro_id === m.id && x.ano === 2027);
        if (abrir) return { ok: true, nome: m.nome.trim().split(' ')[0], guardada_em: carta?.guardada_em || null };
        if (carta) return { erro: 'ja_tem' };
        this.t.cartas_proposito.push({ membro_id: m.id, ano: 2027, texto, guardada_em: '2026-12-31T23:30:00-03:00' });
        return { ok: true };
      }
      case 'minha_carta': case 'minha_carta_guardar': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        const dia = this.diaCarta || hoje, noPrazo = dia >= '2026-12-31' && dia <= '2027-01-31'; // os testes escolhem o dia
        const carta = m && this.t.cartas_proposito.find((x) => x.membro_id === m.id && x.ano === 2027);
        if (nome === 'minha_carta') {
          if (!m || (!carta && !noPrazo)) return null;
          if (!carta) return { situacao: 'escrever', nome: m.nome };
          if (dia >= '2027-12-31') return { situacao: 'aberta', nome: m.nome, guardada_em: carta.guardada_em, texto: carta.texto };
          return { situacao: 'lacrada', nome: m.nome, guardada_em: carta.guardada_em, pode_refazer: noPrazo };
        }
        if (!m) return { erro: 'link' };
        if (!noPrazo) return { erro: 'prazo' };
        const texto = String(a.p_texto || '').trim();
        if (texto.length < 3 || texto.length > 4000) return { erro: 'texto' };
        if (carta && !a.p_trocar) return { erro: 'ja_tem' };
        const guardada_em = dia + 'T23:30:00-03:00';
        if (carta) Object.assign(carta, { texto, guardada_em }); else this.t.cartas_proposito.push({ membro_id: m.id, ano: 2027, texto, guardada_em });
        return { ok: true };
      }
      case 'minha_reservar': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return { erro: 'link' };
        if (this.t.conversa_horarios.some((h) => h.membro_id === m.id && new Date(h.inicio) > Date.now())) return { erro: 'ja_tem' };
        const h = this.t.conversa_horarios.find((x) => x.id === a.p_horario && !x.membro_id && new Date(x.inicio) > Date.now() + 3600e3);
        if (!h) return { erro: 'ocupado' };
        Object.assign(h, { membro_id: m.id, reservado_em: agoraIso() });
        this.t.minha_recados.push({ id: uuid(), membro_id: m.id, tipo: 'conversa', texto: 'Marcou conversa com ' + h.com_quem, criado_em: agoraIso(), situacao: 'novo', resolvido_em: null, resolvido_por: '' });
        return { ok: true };
      }
      case 'minha_desmarcar': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        const h = m && this.t.conversa_horarios.find((x) => x.membro_id === m.id && new Date(x.inicio) > Date.now());
        if (!h) return { erro: 'nada' };
        Object.assign(h, { membro_id: null, reservado_em: null });
        return { ok: true };
      }
      case 'minha_dons': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return null;
        if (a.p_dons != null) {
          const dons = [...new Set(a.p_dons.slice(0, 40).map((d) => String(d).trim().slice(0, 40)).filter(Boolean))];
          const atual = this.t.membros_dons.find((x) => x.membro_id === m.id);
          const reg = { membro_id: m.id, dons, outro: String(a.p_outro || '').trim().slice(0, 200), atualizado_em: agoraIso() };
          if (atual) Object.assign(atual, reg); else this.t.membros_dons.push(reg);
        }
        const r = this.t.membros_dons.find((x) => x.membro_id === m.id);
        return { dons: r?.dons || [], outro: r?.outro || '', atualizado_em: r?.atualizado_em || null };
      }
      case 'minha_retrospectiva': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return null;
        const ano = String(a.p_ano), noAno = (d) => String(d || '').startsWith(ano);
        return { ano: a.p_ano, nome: m.nome.trim().split(' ')[0], servicos: 0, funcoes: [], ...((this.retroPessoa || {})[m.id] || {}),
          presencas: this.t.presencas.filter((p) => p.membro_id === m.id && noAno(p.data)).length,
          capitulos: this.t.leitura_marcas.filter((l) => l.membro_id === m.id && noAno(l.lido_em)).length,
          eventos: 0, batismo: noAno(m.data_batismo), aceitou: noAno(m.aceitou_jesus), testemunhos: 0 };
      }
      case 'adesao_sinais': {
        if (!(c.autorizado && !c.midia)) return [];
        return [...new Set((this.t.push_inscricoes || []).map((i) => i.membro_id))].map((membro_id) => ({ membro_id, avisos: true }));
      }
      case 'push_total_inscritos': {
        if (!c.admin) return null;
        const l = this.t.push_inscricoes || [];
        return { celulares: l.length, pessoas: new Set(l.map((i) => i.membro_id)).size };
      }
      case 'minha_somos_um': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return null;
        const v = this.t.voluntarios.find((x) => x.data.membro_id === m.id && x.data.ativo !== false);
        const nomes = v ? [v.data.nome, ...(v.data.apelidos || [])].map(norm) : [];
        const escalas = [];
        if (v) for (const cu of this.t.cultos) for (const [f, ns] of Object.entries(cu.data.assign || {})) for (const n of ns) if (nomes.includes(norm(n)) && cu.data.date >= hoje) escalas.push({ data: cu.data.date, culto: cu.data.nome, hora: cu.data.hora, funcao: f });
        const falta = [];
        if (!m.nascimento) falta.push('nascimento');
        if (['casado', 'uniao_estavel'].includes(m.estado_civil) && !m.casamento) falta.push('casamento');
        if (!m.endereco || !m.numero) falta.push('endereco');
        if (!m.foto) falta.push('foto');
        if (m.autoriza_imagem_publica == null) falta.push('imagem');
        if (!m.email) falta.push('email');
        if (!m.frequenta_desde && (!m.nascimento || m.nascimento <= hojeIso().replace(/^\d+/, (a) => a - 12))) falta.push('frequenta');
        // Novidades de 13/12/2026 (mesma lógica da função do banco real)
        for (const e of escalas) {
          const cu = this.t.cultos.find((x) => x.data.date === e.data);
          e.colegas = [...new Set(Object.values(cu.data.assign || {}).flat().filter((n) => n.trim() && !nomes.includes(norm(n))).map((n) => n.trim().replace(/^(dc|dca|di[aá]c|pr|pra|pb|presb|ev|miss|ir|irm[aã]o?)\.?\s+/i, '').split(' ')[0]))];
        }
        const tel8 = digitos(m.telefone).slice(-8), mesmoTel = (t) => tel8.length === 8 && digitos(t).slice(-8) === tel8;
        const cm = this.t.celula_membros.find((x) => x.membro_id === m.id && this.t.atividades.some((a) => a.id === x.atividade_id && a.ativa && a.tipo === 'celula'));
        const cel = cm && this.t.atividades.find((a) => a.id === cm.atividade_id);
        const ev = (cod) => this.t.eventos_inscricao.find((e) => e.codigo === cod);
        const inscricoes = this.t.inscricoes_evento.filter((i) => mesmoTel(i.telefone) && ev(i.evento) && (ev(i.evento).data_evento ? ev(i.evento).data_evento >= hoje : (ev(i.evento).ativo || new Date(ev(i.evento).prazo) > Date.now() - 30 * 864e5)))
          .map((i) => ({ evento: i.evento, titulo: ev(i.evento).titulo, quando: ev(i.evento).quando, local: ev(i.evento).local, pessoas: 1 + i.acompanhantes.length, nome: i.nome, pago: i.pago,
            comprovante: this.t.comprovantes_evento.some((c2) => c2.inscricao_id === i.id || (c2.evento === i.evento && mesmoTel(c2.telefone))) }));
        const abertos = this.t.eventos_inscricao.filter((e) => e.ativo && (!e.prazo || new Date(e.prazo) > new Date()) && (!e.data_evento || e.data_evento >= hoje) && !this.t.inscricoes_evento.some((i) => i.evento === e.codigo && mesmoTel(i.telefone)))
          .map((e) => ({ evento: e.codigo, titulo: e.titulo, quando: e.quando, prazo: e.prazo }));
        const familia = this.t.membros.filter((f) => f.situacao === 'ativo' && f.id !== m.id && (f.pai_id === m.id || f.mae_id === m.id))
          .map((f) => ({ nome: f.nome.trim().split(' ')[0], nascimento: f.nascimento || null, token: f.token_link, falta: [!f.nascimento && 'nascimento', !f.foto && 'foto'].filter(Boolean) }));
        const oracoes = this.t.pedidos_oracao.filter((o) => mesmoTel(o.telefone) && o.situacao !== 'arquivado').sort((x, y) => (x.criado_em < y.criado_em ? 1 : -1)).slice(0, 3)
          .map((o) => ({ id: o.id, criado_em: o.criado_em, situacao: o.situacao }));
        const ini = new Date(hoje + 'T00:00:00'); ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7) - 49);
        const semanas = Array.from({ length: 8 }, (_, k) => { const a = new Date(ini); a.setDate(a.getDate() + 7 * k); const b = new Date(a); b.setDate(b.getDate() + 6);
          const f = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          return this.t.presencas.some((p) => p.membro_id === m.id && p.data >= f(a) && p.data <= f(b)); });
        const mes = new Set(this.t.presencas.filter((p) => p.membro_id === m.id && p.data.slice(0, 7) === hoje.slice(0, 7)).map((p) => p.atividade_id + p.data)).size;
        const ch = this.checkinAtividade();
        return { nome: m.nome.trim(), aniversario: m.nascimento ? m.nascimento.slice(8, 10) + '/' + m.nascimento.slice(5, 7) : null, voluntario: !!v, escalas, falta,
          jornada: { aceitou_jesus: m.aceitou_jesus || null, discipulado_inicio: m.discipulado_inicio || null, discipulado_fim: m.discipulado_fim || null, batizado: !!m.batizado, data_batismo: m.data_batismo || null,
            membro: ['membro', 'obreiro', 'lider', 'pastor'].includes(m.categoria), lideranca: ['obreiro', 'lider', 'pastor'].includes(m.categoria), menor: !!m.nascimento && (Date.now() - new Date(m.nascimento)) / 31557600000 < 12 },
          celula: cel ? { nome: cel.nome, dia_semana: cel.dia_semana ?? null, horario: cel.horario, local: cel.local, lider: cel.lider } : null,
          tem_celulas: this.t.atividades.some((a) => a.ativa && a.tipo === 'celula'),
          inscricoes, eventos_abertos: abertos, familia, oracoes,
          recados: this.t.minha_recados.filter((r) => r.membro_id === m.id).map(({ tipo, texto, situacao, criado_em }) => ({ tipo, texto, situacao, criado_em })),
          presenca: { mes, semanas, hoje: ch ? { atividade: ch.nome, marcado: this.t.presencas.some((p) => p.membro_id === m.id && p.atividade_id === ch.id && p.data === hoje) } : null } };
      }
      case 'minha_recado': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return { ok: false, motivo: 'link' };
        if (!['batismo', 'discipulado', 'membro', 'servir', 'celula', 'escala_falta', 'oracao_respondida', 'apresentacao', 'conversa', 'visita', 'testemunho'].includes(a.p_tipo)) return { ok: false, motivo: 'tipo' };
        const texto = String(a.p_texto || '').trim().slice(0, 1000);
        if (this.t.minha_recados.some((r) => r.membro_id === m.id && r.tipo === a.p_tipo && r.texto === texto)) return { ok: true, repetido: true };
        this.t.minha_recados.push({ id: uuid(), membro_id: m.id, tipo: a.p_tipo, texto, criado_em: agoraIso(), situacao: 'novo', resolvido_em: null, resolvido_por: '' });
        const o = a.p_tipo === 'oracao_respondida' && this.t.pedidos_oracao.find((x) => x.id === a.p_oracao && digitos(x.telefone).slice(-8) === digitos(m.telefone).slice(-8));
        if (o) { o.situacao = 'respondido'; o.observacoes = (o.observacoes + '\npela Minha Somos Um: ' + (texto || 'Deus respondeu!')).trim(); }
        return { ok: true };
      }
      case 'minha_semear': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return null;
        const ini = hoje.slice(0, 7) + '-01';
        const d0 = new Date(ini + 'T00:00:00'), mesAnt = (n) => { const d = new Date(d0); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 7); };
        const L = this.t.tesouraria_lancamentos;
        const gastos = [1, 2, 3].map((n) => L.filter((l) => l.tipo === 'saida' && l.data.slice(0, 7) === mesAnt(n)).reduce((s, l) => s + Number(l.valor), 0)).filter((v) => v > 0);
        let meta = gastos.length ? gastos.reduce((s, v) => s + v, 0) / gastos.length : 0;
        if (!meta) meta = this.t.tesouraria_contas_fixas.filter((f) => f.ativa && f.tipo === 'saida').reduce((s, f) => s + Number(f.valor), 0);
        const entrou = L.filter((l) => l.tipo === 'entrada' && ['Dízimos', 'Ofertas', 'Doações'].includes(l.categoria) && l.data >= ini && l.data <= hoje).reduce((s, l) => s + Number(l.valor), 0);
        const ult = L.filter((l) => l.tipo === 'saida' && l.data.slice(0, 7) === mesAnt(1)), tot = ult.reduce((s, l) => s + Number(l.valor), 0);
        const grupo = (c2) => (['Aluguel', 'Água', 'Luz', 'Telefone/Internet', 'Manutenção'].includes(c2) ? 'casa' : c2 === 'Ação Social' ? 'social' : ['Materiais/Suprimentos', 'Oferta Pregadores/Cantores/Teatro'].includes(c2) ? 'cultos' : 'outros');
        const g = {}; for (const l of ult) g[grupo(l.categoria)] = (g[grupo(l.categoria)] || 0) + Number(l.valor);
        const ligado = this.t.tesouraria_config.some((x) => x.chave === 'minha_mostrar_pct' && x.valor);
        return { mes: hoje.slice(0, 7), pct: meta > 0 && ligado ? Math.round(100 * entrou / meta) : null, mes_destinos: mesAnt(1),
          destinos: tot ? Object.entries(g).sort((x, y) => y[1] - x[1]).map(([grupo2, v]) => ({ grupo: grupo2, pct: Math.round(100 * v / tot) })) : [],
          recebido: L.some((l) => l.membro_id === m.id && l.tipo === 'entrada' && l.data >= ini),
          avisos: this.t.minha_semeaduras.filter((s) => s.membro_id === m.id && s.criado_em >= ini && s.situacao !== 'dispensado').map(({ tipo, criado_em }) => ({ tipo, criado_em })) };
      }
      case 'minha_semear_aviso': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return { ok: false, motivo: 'link' };
        if (!['dizimo', 'oferta', 'missoes', 'social'].includes(a.p_tipo)) return { ok: false, motivo: 'tipo' };
        const forma = a.p_forma || 'pix';
        if (!['pix', 'dinheiro', 'debito', 'credito', 'alimento'].includes(forma) || (forma === 'alimento' && a.p_tipo !== 'social')) return { ok: false, motivo: 'forma' };
        if (a.p_valor != null && !(a.p_valor > 0 && a.p_valor < 1e6)) return { ok: false, motivo: 'valor' };
        if (a.p_comprovante != null && !/^[0-9a-f-]{36}\.(jpg|pdf)$/.test(a.p_comprovante)) return { ok: false, motivo: 'comprovante' };
        if (this.t.minha_semeaduras.filter((s) => s.membro_id === m.id && Date.now() - new Date(s.criado_em) < 864e5).length >= 5) return { ok: false, motivo: 'limite' };
        this.t.minha_semeaduras.push({ id: uuid(), membro_id: m.id, tipo: a.p_tipo, valor: forma === 'alimento' ? null : a.p_valor ?? null, forma_pagamento: forma, itens: String(a.p_itens || '').trim().slice(0, 300), comprovante: forma === 'alimento' ? null : a.p_comprovante ?? null, criado_em: agoraIso(), situacao: 'novo', lancamento_id: null, resolvido_por: '' });
        return { ok: true };
      }
      case 'minha_checkin': {
        const m = this.t.membros.find((x) => x.token_link === a.p_token && x.situacao === 'ativo');
        if (!m) return { ok: false, motivo: 'link' };
        const at = this.checkinAtividade();
        if (!at) return { ok: false, motivo: 'horario' };
        if (!this.t.presencas.some((p) => p.membro_id === m.id && p.atividade_id === at.id && p.data === hoje)) this.t.presencas.push({ ...PADROES.presencas(), id: uuid(), atividade_id: at.id, data: hoje, membro_id: m.id, origem: 'qrcode', registrado_por: 'Minha Somos Um', criado_em: agoraIso() });
        return { ok: true, atividade: at.nome };
      }
      case 'celula_pessoas': {
        if (!(c.lider(a.p_atividade) || c.autorizado)) return [];
        return this.t.membros.filter((m) => m.situacao === 'ativo' && this.t.celula_membros.some((x) => x.atividade_id === a.p_atividade && x.membro_id === m.id))
          .sort((x, y) => x.nome.localeCompare(y.nome)).map(({ id, nome, telefone, nascimento }) => ({ id, nome, telefone, nascimento }));
      }
      case 'membro_trocar_link': {
        if (!c.autorizado) throw new ErroBanco(403, '42501', 'sem acesso');
        const l = this.t.membros.filter((m) => m.id === a.p_id || m.pai_id === a.p_id || m.mae_id === a.p_id);
        l.forEach((m) => (m.token_link = uuid())); return l.map(({ id, token_link }) => ({ id, token_link }));
      }
      case 'celula_buscar_membro': {
        if (c.anon) throw new ErroBanco(401, '42501', 'permission denied for function celula_buscar_membro');
        if (!(c.lider(a.p_atividade) || c.autorizado) || String(a.p_nome || '').trim().length < 3) return [];
        return this.t.membros.filter((m) => m.situacao === 'ativo' && norm(m.nome).includes(norm(a.p_nome))).sort((x, y) => x.nome.localeCompare(y.nome)).slice(0, 15).map((m) => ({ id: m.id, nome: m.nome }));
      }
      case 'termo_publico': {
        const t = this.t.termos_doacao.find((x) => x.token === a.p_token);
        if (!t) return null;
        if (t.cancelado_em) return { numero: t.numero, cancelado: true };
        const { id, token, pessoa_id, pessoa_telefone, igreja_email, criado_por, criado_em, patrimonio_em, cancelado_em, cancelado_por, ...ve } = t;
        return { ...ve, codigo: codigoTermo(t) };
      }
      case 'termo_assinar': {
        const t = this.t.termos_doacao.find((x) => x.token === a.p_token);
        if (!t || t.cancelado_em) return { ok: false, motivo: 'link' };
        if (t.pessoa_assinou_em) return { ok: false, motivo: 'ja_assinado' };
        if (a.p_codigo !== codigoTermo(t)) return { ok: false, motivo: 'mudou' };
        if (!/^\S+ .+/.test(a.p_nome)) return { ok: false, motivo: 'nome' };
        if (!/^(\d{11}|[0-9A-Z]{12}\d{2})$/.test(a.p_documento)) return { ok: false, motivo: 'documento' };
        if (!tracoOk(a.p_assinatura)) return { ok: false, motivo: 'assinatura' };
        const d = a.p_documento;
        Object.assign(t, { codigo: a.p_codigo, pessoa_assinante: a.p_nome, pessoa_assinatura: a.p_assinatura, pessoa_assinou_em: agoraIso(), pessoa_ip: '203.0.113.7', pessoa_aparelho: 'Mozilla/5.0 (Linux; Android 14) Chrome/120',
          pessoa_documento: d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : d.replace(/(..)(...)(...)(....)(..)/, '$1.$2.$3/$4-$5') });
        this.t.termos_doacao_documentos.push({ termo_id: t.id, documento: d });
        return { ok: true };
      }
      case 'termo_assinar_igreja': case 'termo_cancelar': case 'termo_patrimonio': {
        if (!c.autorizado) throw new ErroBanco(403, '42501', 'sem acesso');
        const t = this.t.termos_doacao.find((x) => x.id === a.p_id);
        if (nome === 'termo_cancelar') {
          if (t.pessoa_assinou_em && !c.admin) return { ok: false, motivo: 'admin' };
          if (t.cancelado_em || t.patrimonio_em) return { ok: false, motivo: 'patrimonio' };
          Object.assign(t, { cancelado_em: agoraIso(), cancelado_por: c.email }); return { ok: true };
        }
        if (t.cancelado_em) return { ok: false, motivo: 'link' };
        if (nome === 'termo_assinar_igreja') {
          if (t.igreja_assinou_em) return { ok: false, motivo: 'ja_assinado' };
          if (!tracoOk(a.p_assinatura)) return { ok: false, motivo: 'assinatura' };
          Object.assign(t, { codigo: codigoTermo(t), igreja_assinante: a.p_nome, igreja_cargo: a.p_cargo, igreja_assinatura: a.p_assinatura, igreja_assinou_em: agoraIso(), igreja_email: c.email }); return { ok: true };
        }
        if (!t.pessoa_assinou_em || t.patrimonio_em) return { ok: false, motivo: 'situacao' };
        const doBem = (i) => this.t.patrimonio.find((b) => b.id === i.bem_id);
        if (t.tipo === 'recebida') for (const e of a.p_itens) {
          const i = t.itens[e.i], origem = { origem: 'doacao', origem_nome: t.pessoa_nome, adquirido_em: t.data_entrega, termo_id: t.id };
          if (i.bem_id) Object.assign(doBem(i), origem);
          else this.t.patrimonio.push({ ...PADROES.patrimonio(), id: uuid(), nome: i.nome, categoria: e.categoria, quantidade: i.quantidade, local: a.p_local, estado: i.estado, valor: i.valor, ...origem });
        } else for (const i of t.itens.filter((x) => x.bem_id)) {
          const b = doBem(i);
          if (b.quantidade > i.quantidade) b.quantidade -= i.quantidade; else Object.assign(b, { situacao: 'baixado', baixa_em: t.data_entrega, baixa_motivo: 'Doado para ' + t.pessoa_nome, termo_id: t.id });
        }
        t.patrimonio_em = agoraIso(); return { ok: true };
      }
      case 'usuario_autorizado': case 'usuario_administrador': case 'usuario_lider_celula':
        if (c.anon) throw new ErroBanco(401, '42501', `permission denied for function ${nome}`);
        return nome === 'usuario_autorizado' ? c.autorizado : nome === 'usuario_administrador' ? c.admin : c.lider(a.p_atividade);
      default: throw new ErroBanco(404, 'PGRST202', `Could not find the function public.${nome}`);
    }
  }
  // Culto com "Cheguei" liberado agora: do dia da semana de hoje, de 1h antes até 3h depois do horário
  checkinAtividade() {
    const d = new Date(), agora = d.getHours() * 60 + d.getMinutes();
    return this.t.atividades.find((x) => { const h = String(x.horario).match(/^(\d{1,2}):(\d{2})/); if (!h || !x.ativa || x.tipo !== 'culto' || x.dia_semana !== d.getDay()) return false;
      const ini = +h[1] * 60 + +h[2]; return agora >= ini - 60 && agora <= ini + 180; });
  }
  familia(codigo, telefone) {
    const tel = digitos(telefone).slice(-8);
    const at = this.t.atividades.find((x) => x.codigo === codigo && x.ativa && (x.dia_semana == null || new Date().getDay() === x.dia_semana));
    if (tel.length < 8 || !at) return [];
    const ativos = this.t.membros.filter((m) => m.situacao === 'ativo');
    const tit = ativos.filter((m) => digitos(m.telefone).slice(-8) === tel).map((m) => m.id);
    const menor = (m) => !m.telefone || (m.nascimento && (Date.now() - new Date(m.nascimento)) / 31557600000 < 18);
    const fam = ativos.filter((m) => tit.includes(m.id) || ((tit.includes(m.pai_id) || tit.includes(m.mae_id) || digitos(m.responsavel_telefone).slice(-8) === tel) && menor(m)));
    fam.sort((x, y) => (tit.includes(y.id) - tit.includes(x.id)) || String(x.nascimento || '').localeCompare(String(y.nascimento || '')));
    return fam.map((m, i) => ({ pos: i + 1, id: m.id, nome: m.nome.trim().split(' ')[0], titular: tit.includes(m.id) }));
  }

  // ---------- Auth ----------
  sessao(email, aal2 = false) {
    this.sessoes = this.sessoes || {};
    const p = PESSOAS[email];
    const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: p.id, email, role: 'authenticated', aal: aal2 ? 'aal2' : 'aal1', exp: Math.floor(Date.now() / 1000) + 3600 })}.assinatura-de-teste`;
    this.sessoes[token] = email; if (aal2) this.aal2.add(token);
    return { access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: (aal2 ? 'refresh2-' : 'refresh-') + email, user: this.usuario(email) };
  }
  usuario(email) { return { id: PESSOAS[email].id, aud: 'authenticated', role: 'authenticated', email, email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z', factors: this.fatores[email] || [] }; }
  auth(metodo, caminho, params, corpo, token) {
    if (caminho === 'token') {
      const tipo = params.get('grant_type');
      if (tipo === 'password') {
        const p = PESSOAS[String(corpo.email || '').toLowerCase()];
        if (!p || p.senha !== corpo.password) return { status: 400, corpo: { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' } };
        if (p.naoConfirmado) return { status: 400, corpo: { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' } };
        return { status: 200, corpo: this.sessao(corpo.email.toLowerCase()) };
      }
      if (tipo === 'refresh_token') {
        const email = String(corpo.refresh_token || '').replace(/^refresh2?-/, '');
        if (!PESSOAS[email] || this.sessaoExpirada) return { status: 400, corpo: { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' } };
        return { status: 200, corpo: this.sessao(email, String(corpo.refresh_token).startsWith('refresh2-')) };
      }
    }
    if (caminho === 'user' && metodo === 'GET') {
      const email = this.sessoes?.[token];
      return email && !this.sessaoExpirada ? { status: 200, corpo: this.usuario(email) } : { status: 401, corpo: { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' } };
    }
    if (caminho.startsWith('factors')) { // duas etapas: o código certo nos testes é sempre 123456
      const email = this.sessoes?.[token], aal2 = this.aal2.has(token), [, id, acao] = caminho.split('/');
      if (!email) return { status: 401, corpo: { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' } };
      const meus = (this.fatores[email] = this.fatores[email] || []), f = meus.find((x) => x.id === id);
      const falta = { status: 403, corpo: { code: 403, error_code: 'insufficient_aal', msg: 'AAL2 required' } };
      if (!id) {
        if (this.temEtapas(email) && !aal2) return falta;
        const novo = { id: uuid(), factor_type: 'totp', status: 'unverified', friendly_name: corpo.friendly_name, created_at: agoraIso(), updated_at: agoraIso() }; meus.push(novo);
        return { status: 200, corpo: { id: novo.id, type: 'totp', friendly_name: novo.friendly_name, totp: { secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', uri: `otpauth://totp/Somos%20Um:${email}?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Somos%20Um`,
          qr_code: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21"><path fill="#000" d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0zM9 9h3v3H9zM14 14h2v2h-2zM18 17h3v2h-3zM9 2h2v4H9z"/></svg>' } } };
      }
      if (!f) return { status: 404, corpo: { code: 404, error_code: 'mfa_factor_not_found', msg: 'Factor not found' } };
      if (metodo === 'DELETE') { if (f.status === 'verified' && !aal2) return falta; this.fatores[email] = meus.filter((x) => x !== f); return { status: 200, corpo: { id } }; }
      if (acao === 'challenge') return { status: 200, corpo: { id: uuid(), type: 'totp', expires_at: Math.floor(Date.now() / 1000) + 300 } };
      if (corpo.code !== '123456') return { status: 422, corpo: { code: 422, error_code: 'mfa_verification_failed', msg: 'Invalid TOTP code entered' } };
      f.status = 'verified'; return { status: 200, corpo: this.sessao(email, true) };
    }
    if (caminho === 'user' && metodo === 'PUT' && this.temEtapas(this.sessoes?.[token]) && !this.aal2.has(token)) return { status: 401, corpo: { code: 401, error_code: 'insufficient_aal', msg: 'AAL2 session is required to update email or password when MFA is enabled.' } };
    if (caminho === 'user' && metodo === 'PUT') { const email = this.sessoes?.[token]; return { status: 200, corpo: this.usuario(email) }; }
    if (caminho === 'logout') { if (this.sessoes) delete this.sessoes[token]; return { status: 204, corpo: null }; }
    if (caminho === 'signup') {
      if (PESSOAS[String(corpo.email).toLowerCase()]) return { status: 422, corpo: { code: 422, error_code: 'user_already_exists', msg: 'User already registered' } };
      this.emailsEnviados.push({ tipo: 'confirmacao', para: corpo.email });
      return { status: 200, corpo: { id: uuid(), email: corpo.email, aud: 'authenticated', role: '', confirmation_sent_at: agoraIso(), identities: [{}] } };
    }
    if (caminho === 'otp') { this.emailsEnviados.push({ tipo: 'primeiro-acesso', para: corpo.email }); return { status: 200, corpo: {} }; }
    if (caminho === 'recover') { this.emailsEnviados.push({ tipo: 'senha', para: corpo.email }); return { status: 200, corpo: {} }; }
    return { status: 404, corpo: { msg: 'não simulado: ' + caminho } };
  }

  // ---------- Storage ----------
  storage(metodo, caminho, corpo, c) {
    const partes = caminho.split('/');
    if (partes[0] === 'object' && partes[1] === 'sign') {
      const bucket = partes[2];
      const ok = (p) => (c.autorizado && (bucket === 'fotos-membros' || bucket === 'comprovantes')) || (c.tesoureiro && bucket === 'comprovantes-semear' && !!this.arquivos[bucket + '/' + p]);
      if (partes.length === 3) return { status: 200, corpo: (corpo.paths || []).map((p) => ({ path: p, signedURL: ok(p) ? `/object/sign/${bucket}/${p}?token=t` : null, error: ok(p) ? null : 'not found' })) };
      const p = partes.slice(3).join('/');
      return ok(p) ? { status: 200, corpo: { signedURL: `/object/sign/${bucket}/${p}?token=t` } } : { status: 400, corpo: { statusCode: '404', error: 'not_found', message: 'Object not found' } };
    }
    if (partes[0] === 'object' && metodo === 'GET') return { status: 200, imagem: true };
    if (partes[0] === 'object' && metodo === 'POST') {
      const bucket = partes[1]; const p = partes.slice(2).join('/');
      const permitido = c.autorizado || (bucket === 'mural' && c.midia) || (bucket === 'fotos-membros' && /^pedidos\/[0-9a-f-]{36}\.jpg$/.test(p)) || (bucket === 'comprovantes' && /^[a-z0-9-]{3,40}\/[0-9a-f-]{36}\.(jpg|pdf)$/.test(p)) || (bucket === 'comprovantes-semear' && /^[0-9a-f-]{36}\.(jpg|pdf)$/.test(p));
      if (!permitido) return { status: 400, corpo: { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' } };
      this.arquivos[bucket + '/' + p] = true;
      return { status: 200, corpo: { Key: `${bucket}/${p}`, Id: uuid() } };
    }
    if (partes[0] === 'object' && metodo === 'DELETE') {
      const bucket = partes[1];
      (corpo?.prefixes || []).forEach((p) => { if (c.autorizado) delete this.arquivos[bucket + '/' + p]; });
      return { status: 200, corpo: [] };
    }
    return { status: 404, corpo: { message: 'não simulado' } };
  }

  // ---------- ligação com o navegador (Playwright) ----------
  async ligar(page) {
    // Nada sai para a internet: CEP, fontes e mapas são respondidos aqui
    await page.route(/viacep\.com\.br/, (r) => r.fulfill({ json: { cep: '82000-000', logradouro: 'Rua das Oliveiras', bairro: 'Bacacheri', localidade: 'Curitiba', uf: 'PR' } }));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await page.route(SUPABASE + '/**', (route) => this.atender(route));
  }

  async atender(route) {
    const req = route.request();
    const url = new URL(req.url());
    const cab = req.headers();
    const token = (cab['authorization'] || '').replace(/^Bearer /, '');
    let corpo = null;
    try { corpo = req.postDataJSON(); } catch (e) { corpo = req.postData(); }
    const registro = { metodo: req.method(), caminho: url.pathname, params: Object.fromEntries(url.searchParams), corpo };
    this.chamadas.push(registro);
    const falha = this.falhas.find((f) => f.quando(registro));
    if (falha) {
      if (falha.abortar) return route.abort('internetdisconnected');
      return route.fulfill({ status: falha.status || 500, json: falha.corpo || { code: 'XX000', message: 'erro simulado' } });
    }
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204 });
    const c = this.ctx(this.sessaoExpirada ? null : token); if (process.env.DEBUG_BANCO) console.log("[ctx]", url.pathname, token.slice(0, 20), c.email);
    try {
      const [, servico, , ...resto] = url.pathname.split('/');
      const caminho = resto.join('/');
      let r;
      if (servico === 'rest') {
        if (resto[0] === 'rpc') {
          const res = this.rpc(resto[1], corpo || {}, c);
          const umSo = (cab['accept'] || '').includes('vnd.pgrst.object');
          r = { status: 200, corpo: umSo && Array.isArray(res) ? res[0] : res };
        } else r = this.rest(req.method(), resto[0], url.searchParams, corpo, cab, c);
      } else if (servico === 'auth') r = this.auth(req.method(), caminho, url.searchParams, corpo || {}, token);
      else if (servico === 'storage') {
        r = this.storage(req.method(), caminho, corpo, c);
        if (r.imagem) return route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') });
      } else if (servico === 'functions' && resto[0] === 'entrar-codigo') r = { status: 200, corpo: this.entrarCodigo(corpo || {}) };
      else if (servico === 'functions' && corpo?.transmissao_id) {
        const enviados = (this.t.push_inscricoes || []).length, t = this.t.transmissoes.find((x) => x.id === corpo.transmissao_id);
        Object.assign(t, { avisado_em: agoraIso(), avisados: enviados });
        r = { status: 200, corpo: { ok: true, enviados } };
      } else if (servico === 'functions') r = { status: 200, corpo: { ok: true, enviados: (this.t.push_inscricoes || []).length } };
      else r = { status: 404, corpo: { message: 'não simulado' } };
      const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Content-Range', 'Content-Type': 'application/json' };
      if (r.total != null) headers['Content-Range'] = `0-${Math.max(0, r.total - 1)}/${r.total}`;
      return route.fulfill({ status: r.status, headers, body: r.corpo == null ? '' : JSON.stringify(r.corpo) });
    } catch (e) {
      if (!(e instanceof ErroBanco)) { console.error('[banco simulado]', e); return route.fulfill({ status: 500, json: { code: 'XX000', message: String(e.message) } }); }
      return route.fulfill({ status: e.status, json: { code: e.code, message: e.message, details: null, hint: null } });
    }
  }

  // Atalhos para os testes
  gravacoes(tabela, metodo) { return this.chamadas.filter((x) => x.caminho === `/rest/v1/${tabela}` && (!metodo || x.metodo === metodo)); }
}

module.exports = { BancoFalso, SUPABASE, hojeIso };
