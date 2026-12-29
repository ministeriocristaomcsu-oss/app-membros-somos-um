// Minha Somos Um, ideias de 19/12/2026: Mural da semana, Palavra de domingo, pedidos "Quero...",
// plano de leitura, selos da caminhada e check-in Kids.
// Usa do minha.html: sb, $, esc, id. Usa do minha.js: MN, mnToast, mnRecado, mnRecadoFeito, mnIdade.

const ID_SUPA = 'https://kucctooazibqfzlmqsws.supabase.co';
const idImagem = (p) => (p ? `${ID_SUPA}/storage/v1/object/public/mural/${String(p).split('/').map(encodeURIComponent).join('/')}` : '');
const idData = (iso) => (iso ? `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)}` : '');

// ---------- Mural da semana + Palavra de domingo (funciona mesmo sem link pessoal) ----------
async function minhaMural() {
  const { data, error } = await sb.rpc('mural_publico');
  if (error || !Array.isArray(data)) return; // sem o SQL novo: a página segue sem o mural
  const palavra = data.find((x) => x.tipo === 'palavra');
  const versiculo = data.find((x) => x.tipo === 'versiculo');
  const outros = data.filter((x) => x.tipo !== 'palavra' && x.tipo !== 'versiculo');
  if (palavra) idPalavra(palavra);
  if (versiculo && window.versiculoDaIgreja) window.versiculoDaIgreja({ texto: versiculo.texto, referencia: versiculo.titulo, versao: versiculo.versiculos || 'NVI' });
  if (!outros.length) return;
  $('#bloco-mural').hidden = false;
  $('#mural').innerHTML = outros.map((x) => `<div class="card mu-item${x.tipo === 'testemunho' ? ' mu-test' : ''}">
      ${x.imagem ? `<img class="mu-img" src="${esc(idImagem(x.imagem))}" alt="" loading="lazy">` : ''}
      ${x.tipo === 'testemunho' ? '<div class="mu-selo">✨ Testemunho</div>' : ''}
      ${x.tipo === 'testemunho' ? '' : `<b class="mu-tit">${esc(x.titulo)}</b>`}
      ${x.texto ? `<div class="mu-txt">${esc(x.texto)}</div>` : ''}
      ${x.tipo === 'testemunho' && x.autor ? `<div class="sub">— ${esc(x.autor)}</div>` : ''}
      ${x.link ? `<a class="bt r" href="${esc(x.link)}" target="_blank" rel="noopener">Saiba mais</a>` : ''}
    </div>`).join('');
}

function idPalavra(p) {
  $('#bloco-palavra').hidden = false;
  const chave = 'minha_anotacao_' + p.id;
  let nota = '';
  try { nota = localStorage.getItem(chave) || ''; } catch (e) { /* sem localStorage */ }
  $('#palavra').innerHTML = `<div class="pa-data">Mensagem de ${esc(idData(p.inicio))}</div>
    <b class="pa-tema">${esc(p.titulo)}</b>
    ${p.versiculos ? `<div class="pa-vers">📖 ${esc(p.versiculos)}</div>` : ''}
    ${(p.topicos || []).length ? `<ol class="pa-top">${p.topicos.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
    ${p.texto ? `<div class="mu-txt">${esc(p.texto)}</div>` : ''}
    <label class="pa-lab" for="pa-nota">✍️ Minhas anotações <span>(ficam só no seu celular)</span></label>
    <textarea id="pa-nota" rows="3" maxlength="3000" placeholder="O que Deus falou com você nesta mensagem?">${esc(nota)}</textarea>`;
  $('#pa-nota').oninput = (e) => { try { localStorage.setItem(chave, e.target.value); } catch (err) { /* sem localStorage */ } };
}

// ---------- Pedidos "Quero..." ----------
const ID_QUERO = [
  { tipo: 'apresentacao', ico: '👶', nome: 'Apresentar meu filho', texto: 'Quero apresentar meu filho(a) ao Senhor', feito: 'O pastor vai falar com você sobre a data da apresentação.', pede: 'Qual o nome da criança? (opcional)' },
  { tipo: 'conversa', ico: '🙏', nome: 'Conversar com o pastor', texto: 'Quero marcar uma conversa com o pastor', feito: 'O pastor vai te chamar para combinar um horário.', pede: 'Algum dia ou horário melhor para você? (opcional, não precisa dizer o assunto)' },
  { tipo: 'visita', ico: '🏠', nome: 'Receber uma visita', texto: 'Gostaria de receber uma visita', feito: 'A liderança vai te chamar para combinar a visita.', pede: 'Algum dia ou horário melhor? (opcional)' },
  { tipo: 'testemunho', ico: '✨', nome: 'Contar um testemunho', texto: '', feito: 'Glória a Deus! O pastor vai ler o seu testemunho.', pede: 'Conte o que Deus fez na sua vida:' },
];

function idQuero() {
  $('#bloco-quero').hidden = false;
  $('#quero').innerHTML = `<div class="qu-grade">${ID_QUERO.map((q) => `<button type="button" class="qu-bt" data-q="${q.tipo}">${q.ico}<span>${esc(q.nome)}</span></button>`).join('')}</div><div id="qu-form"></div>`;
  document.querySelectorAll('.qu-bt').forEach((b) => (b.onclick = () => idQueroForm(b.dataset.q)));
}

function idQueroForm(tipo) {
  const q = ID_QUERO.find((x) => x.tipo === tipo);
  document.querySelectorAll('.qu-bt').forEach((b) => b.classList.toggle('on', b.dataset.q === tipo));
  const obrig = tipo === 'testemunho';
  $('#qu-form').innerHTML = `<label class="pa-lab" for="qu-txt">${esc(q.pede)}</label>
    <textarea id="qu-txt" rows="${obrig ? 5 : 2}" maxlength="1000"></textarea>
    ${obrig ? '<p class="sub" style="margin:4px 0 0">Se você deixar, o testemunho pode aparecer no mural da igreja só com o seu primeiro nome.</p>' : ''}
    <button type="button" class="bt r" id="qu-enviar">Enviar</button>`;
  $('#qu-txt').focus();
  $('#qu-enviar').onclick = async () => {
    const extra = $('#qu-txt').value.trim();
    if (obrig && extra.length < 10) return mnToast('Escreva o seu testemunho (pelo menos uma frase).');
    $('#qu-enviar').disabled = true;
    const texto = obrig ? extra : q.texto + (extra ? ` — ${extra}` : '');
    if (await mnRecado(tipo, texto)) $('#qu-form').innerHTML = `<span class="feito">✓ Recebemos! ${esc(q.feito)}</span>`;
    else $('#qu-enviar').disabled = false;
  };
}

// ---------- Plano de leitura: 365 capítulos (Novo Testamento + Provérbios + Salmos 1 a 74) ----------
const ID_LIVROS = [['Mateus', 28], ['Marcos', 16], ['Lucas', 24], ['João', 21], ['Atos', 28], ['Romanos', 16], ['1 Coríntios', 16], ['2 Coríntios', 13],
  ['Gálatas', 6], ['Efésios', 6], ['Filipenses', 4], ['Colossenses', 4], ['1 Tessalonicenses', 5], ['2 Tessalonicenses', 3], ['1 Timóteo', 6], ['2 Timóteo', 4],
  ['Tito', 3], ['Filemom', 1], ['Hebreus', 13], ['Tiago', 5], ['1 Pedro', 5], ['2 Pedro', 3], ['1 João', 5], ['2 João', 1], ['3 João', 1], ['Judas', 1],
  ['Apocalipse', 22], ['Provérbios', 31], ['Salmos', 74]];
const ID_PLANO = ID_LIVROS.flatMap(([l, n]) => Array.from({ length: n }, (_, i) => `${l} ${i + 1}`)); // 365
// Etapas do desenho de cada ano: em 2026 a planta crescia (FRUTIFICAR); em 2027 é uma caminhada (2 Timóteo 4:7). A contagem de capítulos continua.
const ID_ETAPAS = anoNovoVisual() ? [[7, '👣', 'Primeiros passos'], [30, '🚶', 'Caminhando'], [90, '⛰️', 'Firme na subida'], [180, '🏃', 'Correndo a carreira'], [365, '🏁', 'Carreira completa']]
  : [[7, '🌱', 'Semente'], [30, '🌿', 'Broto'], [90, '🌳', 'Árvore'], [180, '🌸', 'Florindo'], [365, '🍎', 'Frutificando']];
const idLink = (cap) => `https://www.biblegateway.com/passage/?search=${encodeURIComponent(cap)}&version=NVI-PT`;

function idSequencia(dias) {
  const set = new Set(dias || []);
  const f = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const d = new Date();
  if (!set.has(f(d))) d.setDate(d.getDate() - 1); // ainda não leu hoje: conta até ontem
  let n = 0;
  while (set.has(f(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

async function minhaLeitura(acao = 'ver') {
  if (!id) return;
  const { data: l, error } = await sb.rpc('minha_leitura', { p_token: id, p_acao: acao });
  if (error || !l) return;
  ID.leitura = l;
  if (anoNovoVisual()) $('#le-titulo').textContent = window.bibliaAno ? '📖 Meu plano de 365 capítulos' : '📖 Leitura da Palavra';
  // Em 2027 a leitura da igreja é a Bíblia em um ano (biblia-ano.js): o plano antigo só segue para quem já tinha começado
  if (window.bibliaAno && !l.lidos) { idSelos(); return; }
  $('#bloco-leitura').hidden = false;
  const lidos = l.lidos, seq = idSequencia(l.dias), prox = ID_PLANO[lidos];
  if (window.versiculoLeitura) window.versiculoLeitura(prox && !l.hoje ? prox : '');
  const etapa = [...ID_ETAPAS].reverse().find((e) => lidos >= e[0]);
  const proxEtapa = ID_ETAPAS.find((e) => lidos < e[0]);
  const pct = Math.round((lidos / ID_PLANO.length) * 100);
  $('#leitura').innerHTML = `<div class="le-topo"><div class="le-planta">${etapa ? etapa[1] : anoNovoVisual() ? '📖' : '🌰'}</div>
      <div><b>${lidos ? `${lidos} de 365 capítulos` : 'Um capítulo por dia'}</b><div class="sub">${seq ? `🔥 ${seq} ${seq === 1 ? 'dia seguido' : 'dias seguidos'}` : anoNovoVisual() ? 'Comece hoje, um passo por dia.' : 'Comece hoje e veja a sua planta crescer.'}${etapa ? ` · ${etapa[2]}` : ''}</div></div></div>
    <div class="le-barra"><span style="width:${Math.max(pct, lidos ? 2 : 0)}%"></span></div>
    ${prox ? `<div class="le-hoje">${window.bibliaAno ? 'Próximo capítulo' : `Leitura ${l.hoje ? 'de agora' : 'de hoje'}`}: <b>${esc(prox)}</b></div>
      <div><a class="bt" href="${esc(idLink(prox))}" target="_blank" rel="noopener">📖 Ler ${esc(prox)}</a><button type="button" class="bt r" id="le-li">✓ Já li</button></div>`
      : '<div class="feito">🍎 Você leu os 365 capítulos do plano! Glória a Deus!</div>'}
    ${proxEtapa ? `<div class="sub" style="margin-top:8px">Faltam ${proxEtapa[0] - lidos} para ${proxEtapa[1]} ${proxEtapa[2]}.</div>` : ''}
    ${l.hoje ? '<button type="button" class="le-desfazer" id="le-desfazer">Marquei sem querer</button>' : ''}`;
  if ($('#le-li')) $('#le-li').onclick = async () => { $('#le-li').disabled = true; await minhaLeitura('li'); mnToast('Glória a Deus! Mais um passo na Palavra. 🙌'); idSelos(); };
  if ($('#le-desfazer')) $('#le-desfazer').onclick = () => minhaLeitura('desfazer').then(idSelos);
  idSelos();
}

// ---------- Selos da caminhada (só para a própria pessoa; sem ranking) ----------
const ID = { leitura: null };
function idSelos() {
  const d = MN.dados;
  if (!d || d.jornada?.menor || !ID.leitura) return;
  const j = d.jornada || {}, sem = d.presenca?.semanas || [], bib = window.bibliaAno, lidos = Math.max(ID.leitura?.lidos || 0, bib?.capitulos || 0), seq = Math.max(idSequencia(ID.leitura.dias), idSequencia(bib?.datas));
  let seguidas = 0; for (let i = sem.length - 1; i >= 0 && sem[i]; i--) seguidas++;
  const selos = [
    ['✝️', 'Nova vida', !!(j.aceitou_jesus || j.membro || j.batizado || j.lideranca)],
    ['📖', 'Discípulo', !!(j.discipulado_fim || j.lideranca)],
    ['💧', 'Batizado(a)', !!(j.batizado || j.lideranca)],
    ['🙌', 'Serve na casa', !!(d.voluntario || j.lideranca)],
    ['⛪', '4 semanas seguidas', seguidas >= 4],
    ['🔥', '7 dias na Palavra', seq >= 7],
    ['🌳', '90 capítulos', lidos >= 90],
    ['💌', 'Convidou alguém', (() => { try { return !!localStorage.getItem('minha_convidou'); } catch (e) { return false; } })()],
  ];
  const ganhos = selos.filter((s) => s[2]).length;
  $('#bloco-selos').hidden = false;
  $('#selos').innerHTML = `<div class="sub" style="margin-bottom:8px">${ganhos} de ${selos.length} conquistados. Só você vê os seus selos.</div>
    <div class="se-grade">${selos.map((s) => `<div class="se${s[2] ? ' on' : ''}" title="${esc(s[1])}"><i>${s[2] ? s[0] : '🔒'}</i><span>${esc(s[1])}</span></div>`).join('')}</div>`;
}

// ---------- Check-in Kids: o pai/mãe marca a entrada e recebe o código de retirada ----------
async function idKids(acao) {
  if (!id) return;
  const { data: k, error } = await sb.rpc('minha_kids_checkin', { p_token: id, p_filhos: acao || null });
  if (error || !k?.ok || !(k.criancas || []).length) return;
  $('#bloco-kids').hidden = false;
  const fora = k.criancas.filter((c) => !c.entrou && !c.saiu);
  $('#kids').innerHTML = `${k.codigo ? `<div class="ki-cod"><span>Código de retirada</span><b>${esc(k.codigo)}</b><small>Mostre este código na saída do Kids.</small></div>` : ''}
    ${k.criancas.map((c) => `<label class="lin ki-lin"><span><b>${esc(c.nome)}</b></span>${c.saiu ? '<span class="tag ok">Já saiu ✓</span>' : c.entrou ? '<span class="tag ok">No Kids ✓</span>' : `<input type="checkbox" class="ki-ck" value="${esc(c.token)}" checked>`}</label>`).join('')}
    ${fora.length ? '<button type="button" class="bt r" id="ki-entrar">🧸 Fazer check-in no Kids</button>' : ''}`;
  if ($('#ki-entrar')) $('#ki-entrar').onclick = async () => {
    const sel = [...document.querySelectorAll('.ki-ck:checked')].map((x) => x.value);
    if (!sel.length) return mnToast('Marque pelo menos uma criança.');
    $('#ki-entrar').disabled = true;
    await idKids(sel);
    mnToast('Check-in feito! Guarde o código de retirada. 🧸');
  };
}

// Chamado pelo minha.html depois que os dados da pessoa chegam
function minhaIdeias(d) {
  const temKids = (d.familia || []).some((k) => { const a = mnIdade(k.nascimento); return a != null && a < 12; });
  [idQuero, () => minhaLeitura(), () => temKids && idKids()].forEach((f) => { try { f(d); } catch (e) { console.error(e); } });
  const conv = $('#at-convite');
  if (conv) conv.addEventListener('click', () => { try { localStorage.setItem('minha_convidou', '1'); } catch (e) { /* sem localStorage */ } });
}
