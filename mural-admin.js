// Mural da semana + Palavra de domingo (aba Agenda, 19/12/2026). Secretaria e Mídia publicam;
// os membros veem na Minha Somos Um (função mural_publico). Também: Check-in Kids na aba Kids.
// Usa do index.html: sb, estado, $, esc, toast, primeiroNome, avatar.

const mu = { lista: null, erro: false, editando: null };
const MU_TIPOS = { aviso: '📌 Aviso', palavra: '📖 Palavra de domingo', versiculo: '✝️ Versículo da semana', testemunho: '✨ Testemunho' };
const muHoje = () => new Date().toLocaleDateString('en-CA'); // data do celular (AAAA-MM-DD)
const muMais = (iso, dias) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + dias); return d.toLocaleDateString('en-CA'); };
const muData = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');
const muImg = (p) => (p ? sb.storage.from('mural').getPublicUrl(p).data.publicUrl : '');

async function muCarregar() {
  const { data, error } = await sb.from('mural').select('*').eq('ativo', true).order('inicio', { ascending: false }).limit(40);
  mu.erro = !!error;
  mu.lista = error ? [] : data || [];
  const el = $('#mu-lista');
  if (el) el.innerHTML = muListaHtml();
}

// Bloco que entra na aba Agenda (renderAgenda)
function muHtml() {
  if (mu.lista === null) setTimeout(muCarregar, 0);
  return `<h2>📌 Mural e Palavra de domingo</h2>
    <p class="dica">Aparece para os membros na <b>Minha Somos Um</b>. A Palavra de domingo leva o tema, os versículos e os tópicos da pregação; o membro faz as anotações dele no celular. O <b>Versículo da semana</b> fica no lugar do versículo do dia.</p>
    <div class="barra"><button class="btn btn-pri" data-mu-novo="aviso">+ Aviso no mural</button><button class="btn btn-sec" data-mu-novo="palavra">+ Palavra de domingo</button><button class="btn btn-sec" data-mu-novo="versiculo">+ Versículo da semana</button></div>
    <div id="mu-form"></div>
    <div id="mu-lista">${mu.lista === null ? '<div class="card vazio">Carregando…</div>' : muListaHtml()}</div>`;
}

function muListaHtml() {
  if (mu.erro) return '<div class="aviso">Para usar o mural, falta rodar o SQL 2026-12-19-todas-ideias.sql no Supabase.</div>';
  const hj = muHoje();
  const lista = mu.lista.filter((x) => !x.fim || x.fim >= hj);
  if (!lista.length) return '<div class="card vazio">Nada no mural agora.</div>';
  return lista.map((x) => `<div class="card linha">${x.imagem ? `<img src="${esc(muImg(x.imagem))}" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:8px;flex:none">` : ''}
      <div class="info"><div class="nome">${esc(x.titulo)}</div><div class="sub">${esc(MU_TIPOS[x.tipo] || x.tipo)} · ${x.inicio > hj ? 'a partir de ' : 'desde '}${muData(x.inicio)}${x.fim ? ' até ' + muData(x.fim) : ''}</div></div>
      <div class="acoes" style="flex:none;margin:0"><button class="btn btn-sec" data-mu-editar="${x.id}">Editar</button><button class="btn btn-sec" data-mu-tirar="${x.id}">Tirar</button></div></div>`).join('');
}

function muForm(x) {
  mu.editando = x;
  if (x.tipo === 'versiculo') return muFormVersiculo(x);
  const pal = x.tipo === 'palavra';
  $('#mu-form').innerHTML = `<div class="card" style="border-color:var(--red)">
    <h2 style="margin-top:0">${x.id ? 'Editar' : pal ? 'Nova' : 'Novo'} ${pal ? 'Palavra de domingo' : x.tipo === 'testemunho' ? 'testemunho' : 'aviso'}</h2>
    <label for="mu-titulo">${pal ? 'Tema da pregação' : 'Título'}</label><input id="mu-titulo" maxlength="120" value="${esc(x.titulo || '')}" placeholder="${pal ? 'Ex.: Permanecer para frutificar' : 'Ex.: Culto de Ano Novo dia 31 às 22h'}">
    ${pal ? `<label for="mu-vers">Versículos</label><input id="mu-vers" maxlength="300" value="${esc(x.versiculos || '')}" placeholder="Ex.: João 15:1-8">
      <label for="mu-top">Tópicos (um por linha)</label><textarea id="mu-top" rows="4" placeholder="Ex.:\nJesus é a videira\nPermanecer é escolha diária">${esc((x.topicos || []).join('\n'))}</textarea>` : ''}
    <label for="mu-texto">${pal ? 'Recado do pastor (opcional)' : 'Texto'}</label><textarea id="mu-texto" rows="3" maxlength="3000">${esc(x.texto || '')}</textarea>
    ${pal ? '' : `<label for="mu-img">Imagem / cartaz (opcional, até 3 MB)</label><input id="mu-img" type="file" accept="image/jpeg,image/png,image/webp">
      ${x.imagem ? `<p class="dica">Já tem imagem. <label><input type="checkbox" id="mu-sem-img"> tirar a imagem</label></p>` : ''}
      <label for="mu-link">Link (opcional, começa com https://)</label><input id="mu-link" value="${esc(x.link || '')}" placeholder="https://ministeriocristaosomosum.com.br/inscricao.html?e=...">`}
    <div class="grade"><div><label for="mu-inicio">${pal ? 'Domingo' : 'Aparece a partir de'}</label><input id="mu-inicio" type="date" value="${esc(x.inicio || muHoje())}"></div>
      ${pal ? '' : `<div><label for="mu-fim">Sai do mural depois de</label><input id="mu-fim" type="date" value="${esc(x.fim || '')}"></div>`}</div>
    <div class="acoes" style="margin-top:10px"><button class="btn btn-pri" id="mu-salvar">Salvar</button><button class="btn btn-sec" id="mu-cancelar">Cancelar</button></div></div>`;
  $('#mu-titulo').focus();
}

// Versículo da semana: o pastor digita a referência e o app busca o texto NVI (/api/versiculo?ref=)
function muFormVersiculo(x) {
  const ini = x.inicio || muHoje();
  $('#mu-form').innerHTML = `<div class="card" style="border-color:var(--red)">
    <h2 style="margin-top:0">${x.id ? 'Editar' : 'Novo'} versículo da semana</h2>
    <p class="dica">Fica no lugar do versículo do dia na Minha Somos Um durante os dias escolhidos. Pode ser o versículo da pregação ou do tema FRUTIFICAR.</p>
    <label for="mu-titulo">Referência</label>
    <div style="display:flex;gap:8px"><input id="mu-titulo" maxlength="60" value="${esc(x.titulo || '')}" placeholder="Ex.: João 15:5" style="flex:1"><button class="btn btn-sec" id="mu-buscar" type="button">Buscar texto</button></div>
    <label for="mu-texto">Texto do versículo</label><textarea id="mu-texto" rows="4" maxlength="900" placeholder="Toque em Buscar texto ou cole o versículo aqui">${esc(x.texto || '')}</textarea>
    <label for="mu-versao">Versão</label><input id="mu-versao" maxlength="20" value="${esc(x.versiculos || 'NVI')}">
    <div class="grade"><div><label for="mu-inicio">A partir de</label><input id="mu-inicio" type="date" value="${esc(ini)}"></div>
      <div><label for="mu-fim">Até</label><input id="mu-fim" type="date" value="${esc(x.fim || muMais(ini, 6))}"></div></div>
    <div class="acoes" style="margin-top:10px"><button class="btn btn-pri" id="mu-salvar">Salvar</button><button class="btn btn-sec" id="mu-cancelar">Cancelar</button></div></div>`;
  $('#mu-titulo').focus();
}

async function muBuscarVersiculo() {
  const ref = ($('#mu-titulo')?.value || '').trim(), b = $('#mu-buscar');
  if (!/\d+\s*:\s*\d+/.test(ref)) return toast('Escreva a referência com capítulo e versículo. Ex.: João 15:5');
  b.disabled = true; b.textContent = 'Buscando…';
  try {
    const r = await fetch('/api/versiculo?ref=' + encodeURIComponent(ref));
    const j = r.ok ? await r.json() : null;
    if (!j || !j.texto) throw new Error('vazio');
    $('#mu-texto').value = j.texto;
    if (j.referencia) $('#mu-titulo').value = j.referencia;
    $('#mu-versao').value = 'NVI';
  } catch (e) { toast('Não achei esse versículo. Confira a referência ou cole o texto.'); }
  b.disabled = false; b.textContent = 'Buscar texto';
}

async function muSalvar() {
  const x = mu.editando, pal = x.tipo === 'palavra', b = $('#mu-salvar');
  const v = (s) => ($(s)?.value || '').trim();
  if (x.tipo === 'versiculo') {
    const reg = { tipo: 'versiculo', titulo: v('#mu-titulo'), texto: v('#mu-texto'), versiculos: v('#mu-versao'), inicio: v('#mu-inicio') || muHoje(), fim: v('#mu-fim') || null };
    if (reg.titulo.length < 2) return toast('Escreva a referência. Ex.: João 15:5');
    if (reg.texto.length < 5) return toast('Falta o texto do versículo (toque em Buscar texto).');
    if (reg.fim && reg.fim < reg.inicio) return toast('A data final é antes da data de início.');
    b.disabled = true; b.textContent = 'Salvando…';
    const { error } = await (x.id ? sb.from('mural').update(reg).eq('id', x.id) : sb.from('mural').insert(reg));
    if (error) { b.disabled = false; b.textContent = 'Salvar'; return toast(/check/i.test(error.message) ? 'Falta rodar o SQL 2026-12-20-versiculo-semana.sql no Supabase.' : 'Erro: ' + error.message); }
    $('#mu-form').innerHTML = ''; mu.editando = null;
    toast('Versículo da semana publicado. ✝️');
    return muCarregar();
  }
  const reg = { tipo: x.tipo, titulo: v('#mu-titulo'), texto: v('#mu-texto'), inicio: v('#mu-inicio') || muHoje() };
  if (reg.titulo.length < 2) return toast(pal ? 'Escreva o tema da pregação.' : 'Escreva o título.');
  if (pal) { reg.versiculos = v('#mu-vers'); reg.topicos = v('#mu-top').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 12); }
  else {
    reg.link = v('#mu-link'); reg.fim = v('#mu-fim') || null;
    if (reg.link && !/^https:\/\//.test(reg.link)) return toast('O link precisa começar com https://');
    if (reg.fim && reg.fim < reg.inicio) return toast('A data de saída é antes da data de início.');
  }
  b.disabled = true; b.textContent = 'Salvando…';
  const arq = $('#mu-img')?.files?.[0];
  if (arq) {
    if (arq.size > 3 * 1024 * 1024) { b.disabled = false; b.textContent = 'Salvar'; return toast('Imagem muito grande (máximo 3 MB).'); }
    const caminho = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(arq.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')}`;
    const { error } = await sb.storage.from('mural').upload(caminho, arq, { contentType: arq.type });
    if (error) { b.disabled = false; b.textContent = 'Salvar'; return toast('Não consegui enviar a imagem: ' + error.message); }
    reg.imagem = caminho;
  } else if ($('#mu-sem-img')?.checked) reg.imagem = '';
  const q = x.id ? sb.from('mural').update(reg).eq('id', x.id) : sb.from('mural').insert(reg);
  const { error } = await q;
  if (error) { b.disabled = false; b.textContent = 'Salvar'; return toast('Erro: ' + error.message); }
  $('#mu-form').innerHTML = '';
  mu.editando = null;
  toast(pal ? 'Palavra de domingo publicada. 📖' : 'Publicado no mural. 📌');
  muCarregar();
}

// Recado de testemunho (aba Hoje) → mural, só com o primeiro nome
async function muPublicarTestemunho(r) {
  const m = estado.membros.find((x) => x.id === r.membro_id);
  if (!confirm(`Publicar este testemunho no mural da Minha Somos Um? Aparece só o primeiro nome (${primeiroNome(m?.nome || '')}).`)) return false;
  const fim = new Date(Date.now() + 14 * 864e5).toLocaleDateString('en-CA');
  const { error } = await sb.from('mural').insert({ tipo: 'testemunho', titulo: 'Testemunho', texto: r.texto, membro_id: r.membro_id, fim });
  if (error) { toast('Erro: ' + error.message); return false; }
  toast('Testemunho no mural por 14 dias. ✨');
  mu.lista = null;
  return true;
}

document.addEventListener('click', async (e) => {
  const novo = e.target.closest('[data-mu-novo]');
  if (novo) return muForm({ tipo: novo.dataset.muNovo });
  const ed = e.target.closest('[data-mu-editar]');
  if (ed) { muForm({ ...mu.lista.find((x) => x.id === ed.dataset.muEditar) }); return $('#mu-form').scrollIntoView({ behavior: 'smooth' }); }
  const ti = e.target.closest('[data-mu-tirar]');
  if (ti) {
    const x = mu.lista.find((i) => i.id === ti.dataset.muTirar);
    if (!x || !confirm(`Tirar "${x.titulo}" do mural?`)) return;
    const { error } = await sb.from('mural').update({ ativo: false }).eq('id', x.id);
    if (error) return toast('Erro: ' + error.message);
    toast('Saiu do mural.');
    return muCarregar();
  }
  if (e.target.closest('#mu-buscar')) return muBuscarVersiculo();
  if (e.target.closest('#mu-salvar')) return muSalvar();
  if (e.target.closest('#mu-cancelar')) { $('#mu-form').innerHTML = ''; mu.editando = null; }
});

// ---------- Check-in Kids (aba Kids): quem entrou hoje e entrega com o código ----------
const kc = { lista: null, erro: false, quando: 0 };

async function kcCarregar() {
  const { data, error } = await sb.from('kids_checkin').select('*').eq('data', muHoje()).order('entrada_em');
  kc.erro = !!error;
  kc.lista = error ? [] : data || [];
  kc.quando = Date.now();
  const el = $('#kc-lista');
  if (el) el.outerHTML = kcListaHtml();
}

function kcHtml() {
  if (Date.now() - kc.quando > 20000) setTimeout(kcCarregar, 0); // a aba Kids re-renderiza ao digitar na busca
  return `<h2>🧸 Check-in Kids de hoje</h2>
    <p class="dica">Os pais fazem o check-in pela <b>Minha Somos Um</b> e recebem um código de 4 números. Na saída, peça o código antes de entregar a criança.</p>
    ${kcListaHtml()}`;
}

function kcListaHtml() {
  if (kc.erro) return '<div class="aviso" id="kc-lista">Para usar o check-in, falta rodar o SQL 2026-12-19-todas-ideias.sql no Supabase.</div>';
  if (kc.lista === null) return '<div class="card vazio" id="kc-lista">Carregando…</div>';
  if (!kc.lista.length) return '<div class="card vazio" id="kc-lista">Nenhuma criança fez check-in hoje.</div>';
  const dentro = kc.lista.filter((k) => !k.saida_em).length;
  return `<div id="kc-lista"><p class="dica"><b>${dentro} no Kids agora</b> · ${kc.lista.length - dentro} já ${kc.lista.length - dentro === 1 ? 'saiu' : 'saíram'}</p>
    ${kc.lista.map((k) => {
      const c = estado.membros.find((m) => m.id === k.crianca_id) || { nome: 'Criança' };
      const r = estado.membros.find((m) => m.id === k.responsavel_id) || { nome: '' };
      const hora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
      return `<div class="card linha">${avatar(c)}<div class="info"><div class="nome">${esc(c.nome)}</div>
        <div class="sub">Entrou ${hora(k.entrada_em)} · Resp.: ${esc(primeiroNome(r.nome))}${k.saida_em ? ` · saiu ${hora(k.saida_em)}` : ''}</div></div>
        ${k.saida_em ? '<span class="tag">Entregue ✓</span>' : `<button class="btn btn-pri" data-kc-entregar="${k.id}">Entregar</button>`}</div>`;
    }).join('')}</div>`;
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-kc-entregar]');
  if (!b) return;
  const k = kc.lista.find((x) => x.id === b.dataset.kcEntregar);
  const c = estado.membros.find((m) => m.id === k?.crianca_id);
  const cod = prompt(`Código de retirada de ${primeiroNome(c?.nome || 'criança')} (4 números que o responsável mostra):`);
  if (cod == null) return;
  if (cod.replace(/\D/g, '') !== k.codigo) return toast('⚠️ Código não confere. Confira com o responsável antes de entregar.');
  const { error } = await sb.from('kids_checkin').update({ saida_em: new Date().toISOString(), saida_por: estado.email || '' }).eq('id', k.id);
  if (error) return toast('Erro: ' + error.message);
  toast('Entregue. Deus abençoe! 🙌');
  kcCarregar();
});
