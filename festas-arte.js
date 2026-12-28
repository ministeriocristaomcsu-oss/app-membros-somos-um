// Desenhos das datas festivas (festas.js mostra, festas-datas.js diz quando).
// São SVG: o mesmo aparece no quadro e na imagem enviada.
const festaEstrelas = [[90, 90, 4], [190, 210, 3], [300, 70, 3], [390, 190, 4], [70, 330, 3], [480, 60, 3], [700, 200, 3], [900, 80, 4], [1000, 190, 3], [960, 330, 4], [250, 330, 3], [840, 260, 3]]
  .map(([x, y, r], i) => `<circle class="ft-pisca" style="--i:${i}" cx="${x}" cy="${y}" r="${r}" fill="#F4ECDD" opacity=".85"/>`).join('');
// Peças usadas nos desenhos das datas do ano todo
const festaSol = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ID-l)"/>`;
const festaRaios = (x, y) => Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12), p = (g) => `${(x - 1000 * Math.cos(g)).toFixed(0)} ${(y - 1000 * Math.sin(g)).toFixed(0)}`; return `<path class="ft-pisca" style="--i:${i}" d="M${x} ${y} L${p(a - .05)} L${p(a + .05)} Z" fill="#FFF6DF" opacity=".4"/>`; }).join('');
const festaChao = (longe, perto) => `<path d="M0 450 Q260 380 540 430 T1080 410 V600 H0 Z" fill="${longe}"/><path d="M0 520 Q300 480 560 515 T1080 495 V600 H0 Z" fill="${perto}"/>`;
const festaCoracao = (x, y, e, cor, classe = '') => `<g transform="translate(${x} ${y}) scale(${e})"><path class="${classe}" d="M0 32 C-46 2 -42 -32 -20 -32 C-8 -32 0 -24 0 -16 C0 -24 8 -32 20 -32 C42 -32 46 2 0 32 Z" fill="${cor}"/></g>`;
const festaFlor = (x, y, e, cor) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0 V70" stroke="#5E7A55" stroke-width="6"/>${[0, 72, 144, 216, 288].map((g) => `<ellipse cx="0" cy="-20" rx="13" ry="19" transform="rotate(${g})" fill="${cor}"/>`).join('')}<circle r="10" fill="#8A3B12"/></g>`;
const festaTulipa = (x, y, e, cor, g) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${e})"><path d="M0 20 V240" stroke="#2F6B4C" stroke-width="9"/><path d="M0 170 Q-56 130 -50 60 Q-14 100 0 170 Q14 110 50 80 Q50 140 0 190 Z" fill="#3E7F5A"/><path d="M-42 -40 Q-22 -26 -20 -8 Q-10 -48 0 -58 Q10 -48 20 -8 Q22 -26 42 -40 Q54 34 0 38 Q-54 34 -42 -40 Z" fill="${cor}"/><path d="M0 -58 Q-26 -10 0 38 Q26 -10 0 -58 Z" fill="#fff" opacity=".18"/></g>`;
const festaLirio = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0 V90 M0 60 Q-30 50 -36 20 M0 70 Q30 58 34 30" stroke="#5E9A6C" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M0 6 Q-40 -10 -44 -52 Q-18 -44 -10 -30 Q-8 -56 0 -70 Q8 -56 10 -30 Q18 -44 44 -52 Q40 -10 0 6 Z" fill="#FFFBF3"/><path d="M0 0 V-34" stroke="#F4B860" stroke-width="6" stroke-linecap="round"/></g>`;
const festaTrigo = (x, y, e, g) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${e})"><path d="M0 0 V150" stroke="#B97A1E" stroke-width="5"/>${[0, 18, 36, 54].map((d) => `<ellipse cx="-9" cy="${d}" rx="7" ry="14" transform="rotate(-24 -9 ${d})" fill="#D98E1F"/><ellipse cx="9" cy="${d}" rx="7" ry="14" transform="rotate(24 9 ${d})" fill="#F2B544"/>`).join('')}<ellipse cx="0" cy="-16" rx="7" ry="15" fill="#F2B544"/></g>`;
const festaArvore = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-8 6 Q-3 -40 -6 -70 h12 Q3 -40 10 6 Z" fill="#6B3A22"/><circle cy="-104" r="42" fill="#2F6B4C"/><circle cx="-32" cy="-80" r="28" fill="#2F6B4C"/><circle cx="32" cy="-80" r="28" fill="#2F6B4C"/><g fill="#CE0A0E"><circle cx="-14" cy="-116" r="6"/><circle cx="16" cy="-104" r="6"/><circle cx="-34" cy="-80" r="6"/><circle cx="-4" cy="-82" r="6"/><circle cx="34" cy="-76" r="6"/></g></g>`;
const festaOvelha = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-26 24 V52 M-10 28 V54 M14 28 V54 M28 24 V52" stroke="#2A1418" stroke-width="7" stroke-linecap="round"/><g fill="#FFFBF3"><circle cx="-28" cy="4" r="22"/><circle cx="-6" cy="-10" r="26"/><circle cx="20" cy="-4" r="24"/><circle cx="-8" cy="14" r="24"/><circle cx="20" cy="14" r="20"/></g><ellipse cx="50" cy="-10" rx="15" ry="20" fill="#2A1418" transform="rotate(-14 50 -10)"/><path d="M38 -22 q-16 -2 -16 12 q14 2 18 -6 Z" fill="#2A1418"/><circle cx="54" cy="-14" r="3" fill="#fff"/></g>`;
const festaPassaro = (x, y, lado, cor) => `<g transform="translate(${x} ${y}) scale(${lado * 1.15} 1.15)"><path d="M-10 48 V72 M8 48 V72" stroke="#2A1418" stroke-width="5"/><path d="M-46 14 L-104 48 L-92 16 L-108 2 Z" fill="${cor}"/><ellipse cy="10" rx="56" ry="42" fill="${cor}"/><circle cx="38" cy="-28" r="30" fill="${cor}"/><path d="M64 -36 l24 10 l-24 8 Z" fill="#F4B860"/><circle cx="46" cy="-34" r="5" fill="#fff"/><circle cx="47" cy="-34" r="2.6" fill="#2A1418"/><path d="M-34 0 Q0 -14 22 10 Q0 40 -34 30 Q-22 16 -34 0 Z" fill="#FFF6DF" opacity=".35"/></g>`;
const festaPomba = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})" fill="#FFFBF3"><path d="M-14 -20 Q-60 -92 -170 -80 Q-150 -62 -158 -54 Q-136 -44 -140 -32 Q-112 -26 -108 -12 Q-70 4 -20 14 Z"/><path d="M14 -20 Q60 -92 170 -80 Q150 -62 158 -54 Q136 -44 140 -32 Q112 -26 108 -12 Q70 4 20 14 Z"/><path d="M0 -40 Q26 -30 22 20 Q20 46 0 62 Q-20 46 -22 20 Q-26 -30 0 -40 Z"/><circle cy="70" r="19"/><path d="M-5 84 L0 100 L5 84 Z" fill="#F4B860"/><path d="M-10 -34 L-34 -84 L-12 -76 L0 -92 L12 -76 L34 -84 L10 -34 Z"/></g>`;
const festaLivro = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-168 -62 H168 V26 H-168 Z" fill="#CE0A0E"/><path d="M0 -58 Q-70 -92 -156 -72 V12 Q-70 -6 0 18 Z" fill="#FFFBF3"/><path d="M0 -58 Q70 -92 156 -72 V12 Q70 -6 0 18 Z" fill="#F4ECDD"/><path d="M0 -58 V18" stroke="#C9B48E" stroke-width="4"/><g stroke="#A99B86" stroke-width="4" stroke-linecap="round" fill="none"><path d="M-132 -50 Q-76 -60 -24 -40 M-132 -30 Q-76 -40 -24 -20 M-132 -10 Q-76 -20 -24 0 M132 -50 Q76 -60 24 -40 M132 -30 Q76 -40 24 -20 M132 -10 Q76 -20 24 0"/></g><path d="M34 -66 V34 l9 -9 l9 9 V-72 Z" fill="#CE0A0E"/></g>`;
// Céu em degradê + brilho; "ID" vira o prefixo de cada desenho
const festaSvg = (id, ceu, dentro) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 600" width="1080" height="600" aria-hidden="true">
    <defs><linearGradient id="${id}-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ceu[0]}"/><stop offset=".6" stop-color="${ceu[1]}"/><stop offset="1" stop-color="${ceu[2]}"/></linearGradient>
    <radialGradient id="${id}-l"><stop offset="0" stop-color="#FFF3D2" stop-opacity=".9"/><stop offset="1" stop-color="#FFF3D2" stop-opacity="0"/></radialGradient></defs>
    <rect width="1080" height="600" fill="url(#${id}-c)"/>${dentro.replaceAll('url(#ID-l)', `url(#${id}-l)`)}</svg>`;

const FESTA_ARTE = {
  natal: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 600" width="1080" height="600" aria-hidden="true">
    <defs><linearGradient id="ftn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0D2A20"/><stop offset=".65" stop-color="#1F4D3A"/><stop offset="1" stop-color="#5E7A55"/></linearGradient>
    <radialGradient id="ftl"><stop offset="0" stop-color="#FFE3A3" stop-opacity=".95"/><stop offset=".35" stop-color="#FFD27A" stop-opacity=".35"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
    <linearGradient id="ftf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A3" stop-opacity=".55"/><stop offset="1" stop-color="#FFE3A3" stop-opacity=".08"/></linearGradient></defs>
    <rect width="1080" height="600" fill="url(#ftn)"/>${festaEstrelas}
    <path d="M540 150 L430 520 H650 Z" fill="url(#ftf)"/>
    <circle cx="540" cy="140" r="190" fill="url(#ftl)"/>
    <path d="M540 20 L552 126 L620 140 L552 154 L540 290 L528 154 L460 140 L528 126 Z" fill="#FFF3D2"/>
    <path d="M540 140 m-34 -34 L540 128 L574 106 L552 140 L574 174 L540 152 L506 174 L528 140 Z" fill="#FFE3A3"/>
    <path d="M0 470 Q230 380 470 470 T1080 430 V600 H0 Z" fill="#17392B"/>
    <circle cx="540" cy="490" r="150" fill="url(#ftl)"/>
    <path d="M400 420 L540 335 L680 420 L668 438 L540 361 L412 438 Z" fill="#2A1418"/>
    <path d="M430 425 h16 v115 h-16 Z M634 425 h16 v115 h-16 Z" fill="#2A1418"/>
    <path d="M492 482 Q540 512 588 482 L576 514 H504 Z" fill="#6B3A22"/><path d="M512 512 L496 542 M568 512 L584 542" stroke="#6B3A22" stroke-width="9" stroke-linecap="round"/>
    <path d="M504 482 Q540 456 582 482 Q540 502 504 482 Z" fill="#FFFBF3"/><circle cx="520" cy="474" r="12" fill="#D9A27C"/>
    <path d="M0 545 Q300 500 560 540 T1080 520 V600 H0 Z" fill="#0F2A20"/>
    <path d="M130 540 l38 -92 l38 92 Z M146 495 l22 -70 l22 70 Z M890 528 l44 -108 l44 108 Z M908 474 l26 -80 l26 80 Z" fill="#0B2119"/></svg>`,
  'ano-novo': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 600" width="1080" height="600" aria-hidden="true">
    <defs><linearGradient id="fta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7A58B"/><stop offset=".6" stop-color="#FBD9B4"/><stop offset="1" stop-color="#FFF1D6"/></linearGradient>
    <radialGradient id="fts"><stop offset="0" stop-color="#FFF6DF" stop-opacity=".95"/><stop offset="1" stop-color="#FFF6DF" stop-opacity="0"/></radialGradient></defs>
    <rect width="1080" height="600" fill="url(#fta)"/>
    ${Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12), g = 0.05, p = (x) => `${(540 - 900 * Math.cos(x)).toFixed(0)} ${(380 - 900 * Math.sin(x)).toFixed(0)}`; return `<path class="ft-pisca" style="--i:${i}" d="M540 380 L${p(a - g)} L${p(a + g)} Z" fill="#FFF6DF" opacity=".5"/>`; }).join('')}
    <circle cx="540" cy="370" r="270" fill="url(#fts)"/><circle cx="540" cy="370" r="128" fill="#CE0A0E"/>
    <path d="M0 400 Q200 320 420 385 T820 372 T1080 340 V600 H0 Z" fill="#4C7A5F"/>
    <path d="M0 470 Q260 385 540 425 T1080 440 V600 H0 Z" fill="#1F4D3A"/>
    <path d="M534 424 Q600 452 520 482 Q400 526 440 600 H700 Q600 530 612 484 Q622 446 548 424 Z" fill="#F4ECDD"/>
    <path d="M400 170 q-24 -16 -40 0 q24 -6 40 10 q16 -16 40 -10 q-16 -16 -40 0 Z M300 250 q-18 -12 -30 0 q18 -4 30 8 q12 -12 30 -8 q-12 -12 -30 0 Z M820 210 q-24 -16 -40 0 q24 -6 40 10 q16 -16 40 -10 q-16 -16 -40 0 Z" fill="#2A1418"/>
    <path d="M206 520 V430" stroke="#2A1418" stroke-width="12"/><circle cx="206" cy="400" r="54" fill="#173B2C"/><circle cx="166" cy="426" r="34" fill="#173B2C"/><circle cx="246" cy="426" r="34" fill="#173B2C"/>
    <g fill="#CE0A0E"><circle cx="190" cy="384" r="9"/><circle cx="226" cy="402" r="9"/><circle cx="172" cy="424" r="9"/><circle cx="212" cy="432" r="9"/><circle cx="246" cy="428" r="9"/></g></svg>`,

  // ---------- Datas do ano todo (24/12/2026) ----------
  mulher: festaSvg('mu', ['#F9C9B6', '#FCE3CC', '#FFF6E6'], `${festaSol(540, 330, 300)}${festaChao('#7E9A6C', '#1F4D3A')}
    ${[[150, 420, 1.1, '#E98C76', -8], [270, 370, 1.35, '#CE0A0E', -4], [400, 420, 1.15, '#F4B860', -2], [540, 330, 1.7, '#CE0A0E', 0], [680, 420, 1.15, '#E98C76', 2], [810, 370, 1.35, '#F4B860', 4], [930, 420, 1.1, '#CE0A0E', 8]].map((t) => festaTulipa(...t)).join('')}`),
  paixao: festaSvg('px', ['#1B1024', '#5B2230', '#E08A5B'], `${festaSol(540, 400, 330)}
    <path d="M0 520 Q300 470 540 400 Q780 470 1080 520 V600 H0 Z" fill="#1A0D12"/>
    <g fill="#1A0D12"><path d="M526 130 h28 v290 h-28 Z M446 196 h188 v26 h-188 Z"/><path d="M291 262 h18 v230 h-18 Z M242 306 h116 v17 h-116 Z M771 262 h18 v230 h-18 Z M722 306 h116 v17 h-116 Z"/></g>
    <path d="M462 222 Q500 262 540 236 Q580 262 618 222 L612 300 Q606 262 580 250 Q540 270 500 250 Q474 262 468 300 Z" fill="#CE0A0E"/>`),
  pascoa: festaSvg('ps', ['#F6A77F', '#FCD9A8', '#FFF4DA'], `${festaRaios(540, 380)}
    <path d="M150 600 Q190 250 540 220 Q890 250 930 600 Z" fill="#8C8172"/><path d="M230 600 Q270 320 540 290 Q700 300 790 400 L930 600 Z" fill="#A79B89"/>
    <path d="M420 540 V430 Q424 330 520 326 Q616 330 620 430 V540 Z" fill="#FFF3D2"/><circle cx="520" cy="440" r="190" fill="url(#ID-l)"/>
    <circle cx="742" cy="450" r="98" fill="#6F6557"/><circle cx="734" cy="442" r="84" fill="#93887A"/><path d="M690 410 q30 -30 66 -18 M700 482 q34 22 70 0" stroke="#6F6557" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M446 540 h150 l-14 -20 h-60 l-20 -8 h-34 Z" fill="#FFFFFF"/>
    <path d="M0 540 Q300 505 560 538 T1080 520 V600 H0 Z" fill="#1F4D3A"/><path d="M430 600 Q480 560 470 538 H590 Q600 566 660 600 Z" fill="#E9D9B8"/>
    ${[[110, 500, .9], [190, 520, 1.1], [270, 540, .8], [880, 520, 1.1], [970, 500, .9]].map((l) => festaLirio(...l)).join('')}`),
  trabalho: festaSvg('tr', ['#F4B860', '#FBDDA2', '#FFF3D6'], `${festaRaios(540, 330)}<circle cx="540" cy="330" r="100" fill="#CE0A0E"/>
    <path d="M0 400 Q260 330 540 390 T1080 370 V600 H0 Z" fill="#7E9A6C"/><path d="M0 460 Q300 410 600 450 T1080 440 V600 H0 Z" fill="#E3A63F"/>
    ${Array.from({ length: 23 }, (_, i) => festaTrigo(20 + i * 47, 470 + (i % 3) * 14, 1 + (i % 2) * .18, (i % 5) * 3 - 6)).join('')}
    <path d="M0 585 Q400 560 1080 580 V600 H0 Z" fill="#8A5A1E"/>`),
  maes: festaSvg('ma', ['#F7B7A8', '#FBD8C6', '#FFF3E6'], `${festaSol(540, 290, 340)}
    ${festaCoracao(540, 280, 5.2, '#CE0A0E')}${festaCoracao(540, 318, 2.1, '#FFF3E6')}
    ${festaChao('#7E9A6C', '#1F4D3A')}
    ${[[110, 505, 1.2, '#FFFBF3'], [210, 535, .9, '#F4B860'], [300, 512, 1.1, '#E98C76'], [400, 545, .9, '#FFFBF3'], [690, 545, .9, '#F4B860'], [780, 512, 1.1, '#FFFBF3'], [875, 535, .9, '#E98C76'], [970, 505, 1.2, '#F4B860']].map((x) => festaFlor(...x)).join('')}`),
  pentecostes: festaSvg('pe', ['#7A1420', '#D2452C', '#FBC27A'], `${festaRaios(540, 210)}${festaSol(540, 210, 260)}${festaPomba(540, 210, 1.5)}
    ${[[150, 500, 1.1], [280, 520, 1.4], [410, 505, 1.1], [540, 530, 1.6], [670, 505, 1.1], [800, 520, 1.4], [930, 500, 1.1]].map(([x, y, e], i) => `<g class="ft-pisca" style="--i:${i}" transform="translate(${x} ${y}) scale(${e})"><path d="M0 40 Q-46 14 -24 -34 Q-14 -18 -8 -26 Q-14 -66 14 -92 Q10 -58 28 -38 Q50 4 0 40 Z" fill="#F58A2C"/><path d="M0 40 Q-24 22 -10 -10 Q0 0 6 -26 Q28 14 0 40 Z" fill="#FFE3A3"/></g>`).join('')}`),
  pastor: festaSvg('pa', ['#F7C59B', '#FCE4C0', '#FFF6E2'], `${festaSol(800, 210, 260)}<circle cx="800" cy="210" r="76" fill="#CE0A0E"/>
    <path d="M0 380 Q240 300 520 370 T1080 330 V600 H0 Z" fill="#7E9A6C"/><path d="M0 460 Q300 390 620 440 T1080 430 V600 H0 Z" fill="#1F4D3A"/>
    <path d="M250 560 V210 Q250 130 316 130 Q380 134 376 194 Q370 236 332 228" fill="none" stroke="#6B3A22" stroke-width="20" stroke-linecap="round"/>
    ${[[470, 480, 1.3], [650, 510, 1.05], [790, 470, .95], [920, 505, 1.15]].map((o) => festaOvelha(...o)).join('')}`),
  namorados: festaSvg('na', ['#F4A698', '#FBD0BE', '#FFF1E4'], `${festaSol(540, 250, 300)}${festaCoracao(540, 165, 2.6, '#CE0A0E', 'ft-pisca')}
    ${[[330, 120, .8], [740, 140, .9], [230, 220, .6], [850, 240, .6]].map(([x, y, e]) => festaCoracao(x, y, e, '#E98C76')).join('')}
    <path d="M0 440 Q280 400 540 430 T1080 400" stroke="#6B3A22" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M180 426 q-20 60 -70 80 M880 424 q30 60 80 70" stroke="#6B3A22" stroke-width="11" fill="none" stroke-linecap="round"/>
    ${[[110, 506], [70, 470], [170, 480], [960, 494], [1010, 450], [900, 470], [300, 446], [790, 446]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="34" ry="16" transform="rotate(${i % 2 ? 30 : -30} ${x} ${y})" fill="${i % 3 ? '#1F4D3A' : '#5E7A55'}"/>`).join('')}
    ${festaPassaro(452, 350, 1, '#1F4D3A')}${festaPassaro(628, 350, -1, '#CE0A0E')}`),
  igreja: festaSvg('ig', ['#F7A58B', '#FBD9B4', '#FFF1D6'], `${festaRaios(540, 380)}
    <path d="M0 110 Q270 210 540 120 T1080 110" stroke="#2A1418" stroke-width="4" fill="none"/>
    ${[[70, 134], [170, 158], [270, 164], [370, 152], [470, 134], [610, 108], [710, 92], [810, 87], [910, 91], [1010, 101]].map(([x, y], i) => `<path d="M${x - 26} ${y - 3} h52 l-26 54 Z" fill="${['#CE0A0E', '#1F4D3A', '#F4B860', '#FFFBF3'][i % 4]}"/>`).join('')}
    ${festaChao('#7E9A6C', '#1F4D3A')}
    <path d="M380 540 V350 L540 240 L700 350 V540 Z" fill="#FFFBF3"/><path d="M356 366 L540 236 L724 366 L708 386 L540 268 L372 386 Z" fill="#CE0A0E"/>
    <path d="M534 170 h12 v72 h-12 Z M514 188 h52 v12 h-52 Z" fill="#2A1418"/>
    <path d="M500 540 V452 Q540 404 580 452 V540 Z" fill="#6B3A22"/><path d="M540 428 V540" stroke="#4A2616" stroke-width="4"/><circle cx="540" cy="350" r="26" fill="#FFD27A"/><path d="M540 324 v52 M514 350 h52" stroke="#6B3A22" stroke-width="4"/>
    <path d="M414 430 h48 v66 h-48 Z M618 430 h48 v66 h-48 Z" fill="#FFD27A"/><path d="M438 430 v66 M414 462 h48 M642 430 v66 M618 462 h48" stroke="#6B3A22" stroke-width="4"/>
    <path d="M500 540 H580 Q600 570 660 600 H420 Q480 570 500 540 Z" fill="#F4ECDD"/>${festaArvore(210, 530, 1.15)}${festaArvore(880, 530, 1.15)}`),
  avos: festaSvg('av', ['#F5B98A', '#FBDDB4', '#FFF3DC'], `${festaSol(800, 230, 260)}<circle cx="820" cy="220" r="72" fill="#F4B860"/>${festaChao('#7E9A6C', '#1F4D3A')}
    ${festaArvore(400, 540, 3)}
    <g fill="#6B3A22"><path d="M660 430 h240 v16 h-240 Z M660 456 h240 v16 h-240 Z M650 494 h260 v18 h-260 Z M676 512 h16 v52 h-16 Z M868 512 h16 v52 h-16 Z M676 424 h14 v76 h-14 Z M870 424 h14 v76 h-14 Z"/></g>
    ${festaCoracao(780, 400, .9, '#CE0A0E')}`),
  pais: festaSvg('pi', ['#8FB8C9', '#CFE2DD', '#FFF3DC'], `${festaSol(300, 200, 230)}<circle cx="300" cy="200" r="66" fill="#F4B860"/>
    <path d="M640 372 Q760 330 806 176" stroke="#2A1418" stroke-width="3" fill="none"/><path d="M806 60 L872 122 L806 206 L740 122 Z" fill="#CE0A0E"/><path d="M806 60 V206 M740 122 H872" stroke="#FFFBF3" stroke-width="5"/>
    <path d="M806 206 q26 30 0 56 q-26 26 0 54" stroke="#CE0A0E" stroke-width="6" fill="none"/>
    <path d="M0 420 Q300 350 600 440 T1080 410 V600 H0 Z" fill="#7E9A6C"/><path d="M0 510 Q300 480 560 510 T1080 490 V600 H0 Z" fill="#1F4D3A"/>
    <g stroke-linecap="round" stroke-linejoin="round" fill="none"><g stroke="#2A1418"><path d="M462 420 V528 M498 420 V528" stroke-width="30"/></g>
      <path d="M480 330 V400" stroke="#CE0A0E" stroke-width="72"/><path d="M516 322 L562 418" stroke="#CE0A0E" stroke-width="22"/><path d="M446 322 L420 408" stroke="#CE0A0E" stroke-width="22"/>
      <path d="M588 476 V530 M612 476 V530" stroke="#2A1418" stroke-width="19"/><path d="M600 428 V458" stroke="#F4B860" stroke-width="48"/><path d="M584 428 L564 420" stroke="#F4B860" stroke-width="15"/><path d="M616 424 L640 374" stroke="#F4B860" stroke-width="15"/></g>
    <circle cx="480" cy="248" r="38" fill="#B97A56"/><path d="M441 248 Q440 204 480 204 Q520 204 519 246 Q500 226 480 230 Q456 226 441 248 Z" fill="#2A1418"/>
    <circle cx="600" cy="376" r="28" fill="#B97A56"/><path d="M571 376 Q570 344 600 344 Q630 344 629 374 Q610 358 600 362 Q584 358 571 376 Z" fill="#2A1418"/><circle cx="563" cy="419" r="11" fill="#B97A56"/><circle cx="641" cy="372" r="9" fill="#B97A56"/><circle cx="419" cy="412" r="12" fill="#B97A56"/>`),
  voluntario: festaSvg('vo', ['#F7A58B', '#FBD9B4', '#FFF1D6'], `${festaRaios(540, 190)}${festaSol(540, 190, 260)}${festaCoracao(540, 180, 3.1, '#CE0A0E')}
    ${[[130, 330, '#8A5A3C', '#1F4D3A', 10], [290, 285, '#E3B08C', '#F4B860', 6], [450, 330, '#6B4028', '#CE0A0E', 2], [630, 330, '#C98F68', '#5E7A55', -2], [790, 285, '#8A5A3C', '#E98C76', -6], [950, 330, '#E3B08C', '#1F4D3A', -10]].map(([x, y, pele, manga, g]) => `<g transform="translate(${x} ${y}) rotate(${g})"><g stroke="${pele}" stroke-linecap="round" fill="none"><path d="M-27 24 V-24 M-9 20 V-42 M9 20 V-40 M27 24 V-20" stroke-width="16"/><path d="M34 62 L56 26" stroke-width="17"/><path d="M0 60 V160" stroke-width="44"/></g><rect x="-36" y="14" width="72" height="72" rx="24" fill="${pele}"/><path d="M-40 150 h80 l14 200 h-108 Z" fill="${manga}"/></g>`).join('')}`),
  patria: festaSvg('pt', ['#3E7FA6', '#A9D0D6', '#FFF3D0'], `${festaSol(820, 230, 280)}<circle cx="820" cy="230" r="84" fill="#FFD23F"/>
    <path d="M0 420 L170 300 L290 380 Q360 170 440 190 Q520 200 560 400 L720 330 L900 410 L1080 340 V600 H0 Z" fill="#4C8A66"/><path d="M0 480 Q300 410 580 460 T1080 440 V600 H0 Z" fill="#1F6B45"/><path d="M0 545 Q300 510 600 540 T1080 520 V600 H0 Z" fill="#12482F"/>
    <path d="M250 560 Q262 470 236 400 M246 460 Q210 420 176 410 M250 440 Q290 400 330 396" stroke="#5A3320" stroke-width="16" fill="none" stroke-linecap="round"/>
    ${[[160, 380, 50], [236, 340, 66], [320, 372, 52], [200, 420, 36], [280, 420, 38]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFC61A"/>`).join('')}${[[150, 366], [214, 320], [262, 350], [318, 352], [340, 392], [190, 406], [282, 420], [236, 380]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#FFE27A"/>`).join('')}
    <path d="M560 130 q-24 -16 -40 0 q24 -6 40 10 q16 -16 40 -10 q-16 -16 -40 0 Z M650 90 q-18 -12 -30 0 q18 -4 30 8 q12 -12 30 -8 q-12 -12 -30 0 Z" fill="#12482F"/>`),
  criancas: festaSvg('cr', ['#8CC3D8', '#CFE8E4', '#FFF6E2'], `${['#CE0A0E', '#F58A2C', '#FFD23F', '#5E9A6C', '#4A8FB0'].map((c, i) => `<circle cx="540" cy="560" r="${470 - i * 30}" fill="none" stroke="${c}" stroke-width="30" opacity=".85"/>`).join('')}
    ${[[330, 270, '#CE0A0E'], [440, 200, '#F4B860'], [560, 250, '#1F4D3A'], [670, 190, '#E98C76'], [770, 280, '#4A8FB0']].map(([x, y, c], i) => `<path d="M${x} ${y + 74} Q${(x + 540) / 2 + (i - 2) * 14} 420 545 520" stroke="#2A1418" stroke-width="2.5" fill="none"/><ellipse cx="${x}" cy="${y}" rx="56" ry="68" fill="${c}"/><path d="M${x - 9} ${y + 78} h18 l-9 -14 Z" fill="${c}"/><ellipse cx="${x - 20}" cy="${y - 24}" rx="10" ry="18" fill="#fff" opacity=".45"/>`).join('')}
    <path d="M0 500 Q270 440 540 490 T1080 470 V600 H0 Z" fill="#7E9A6C"/><path d="M0 550 Q300 515 560 545 T1080 525 V600 H0 Z" fill="#1F4D3A"/>
    <path d="M500 500 h90 v60 h-90 Z" fill="#CE0A0E"/><path d="M538 500 h14 v60 h-14 Z" fill="#FFD27A"/><path d="M545 500 q-40 -34 -44 -8 q4 14 44 8 q40 -34 44 -8 q-4 14 -44 8" fill="#FFD27A"/>
    ${[[120, 520, 1], [220, 545, .8], [330, 530, .9], [740, 535, .9], [860, 520, 1], [970, 510, .8]].map(([x, y, e], i) => festaFlor(x, y, e, ['#FFFBF3', '#F4B860', '#E98C76'][i % 3])).join('')}`),
  professor: festaSvg('pr', ['#F4C28E', '#FBDFB8', '#FFF3DC'], `<rect x="190" y="50" width="700" height="350" rx="14" fill="#8A5A3C"/><rect x="212" y="72" width="656" height="306" fill="#1F4D3A"/>
    <g fill="none" stroke="#F4ECDD" stroke-width="6" stroke-linecap="round" opacity=".9"><path d="M280 140 h170 M280 180 h120 M280 220 h150"/><path d="M640 250 m-60 0 a60 60 0 1 0 120 0 a60 60 0 1 0 -120 0 M580 250 h120 M640 190 q-40 60 0 120 M640 190 q40 60 0 120"/><path d="M780 130 l8 20 21 2 -16 14 5 21 -18 -11 -18 11 5 -21 -16 -14 21 -2 Z"/></g>
    <path d="M0 470 H1080 V600 H0 Z" fill="#B97A4C"/><path d="M0 470 H1080 V486 H0 Z" fill="#8A5A3C"/>
    ${festaLivro(540, 470, 1)}
    <path d="M250 400 h64 v78 q-32 14 -64 0 Z" fill="#CE0A0E"/><g stroke-width="11" stroke-linecap="round"><path d="M268 398 L256 320" stroke="#F4B860"/><path d="M284 398 V306" stroke="#4A8FB0"/><path d="M300 398 L314 326" stroke="#5E9A6C"/></g>
    <path d="M820 420 q-52 -20 -52 34 q4 46 36 46 q10 0 16 -5 q6 5 16 5 q32 0 36 -46 q0 -54 -52 -34 Z" fill="#CE0A0E"/><path d="M820 424 q-4 -26 8 -38" stroke="#6B3A22" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M826 400 q26 -26 44 -8 q-20 24 -44 8 Z" fill="#5E7A55"/>`),
  reforma: festaSvg('re', ['#5B4636', '#8C6F52', '#C9A67A'], `<g stroke="#4A382B" stroke-width="4" opacity=".55"><path d="M0 100 H1080 M0 200 H1080 M0 300 H1080 M0 400 H1080 M0 500 H1080 M120 0 V100 M300 100 V200 M140 200 V300 M260 300 V400 M120 400 V500 M930 0 V100 M820 100 V200 M960 200 V300 M830 300 V400 M960 400 V500"/></g>
    <path d="M320 600 V300 Q320 40 540 20 Q760 40 760 300 V600 Z" fill="#E9D9B8"/><path d="M350 600 V304 Q350 74 540 52 Q730 74 730 304 V600 Z" fill="#5A3320"/>
    <path d="M540 52 V600 M445 82 V600 M635 82 V600" stroke="#3F2214" stroke-width="6"/><g fill="#2A1418"><path d="M350 250 h130 q16 9 0 18 h-130 Z M350 500 h130 q16 9 0 18 h-130 Z M730 250 h-130 q-16 9 0 18 h130 Z M730 500 h-130 q-16 9 0 18 h130 Z"/></g>
    <path d="M452 216 L632 208 L640 444 Q620 456 600 446 L456 452 Z" fill="#FFF6E0"/><path d="M640 444 Q620 456 600 446 L606 424 Z" fill="#E3CFA4"/>
    <g stroke="#6E615A" stroke-width="5" stroke-linecap="round"><path d="M480 300 L612 294 M480 324 L606 318 M481 348 L612 342 M481 372 L600 367 M482 396 L590 392"/></g><path d="M500 262 L594 258" stroke="#CE0A0E" stroke-width="10" stroke-linecap="round"/><circle cx="543" cy="226" r="9" fill="#2A1418"/>
    <g transform="translate(850 440) rotate(24)"><path d="M-9 -40 h18 v170 h-18 Z" fill="#B97A4C"/><path d="M-60 -84 h100 l22 20 l-22 26 h-100 Z" fill="#3A3A3F"/></g>`),
  gracas: festaSvg('gr', ['#E98C5A', '#F9C98C', '#FFF0D2'], `${festaRaios(540, 340)}${festaSol(540, 320, 300)}
    ${[-34, -22, -10, 10, 22, 34].map((g) => `<g transform="rotate(${g} 540 480)">${festaTrigo(540, 270, 1.5, 0)}</g>`).join('')}
    <path d="M0 500 H1080 V600 H0 Z" fill="#8A5A3C"/><path d="M0 500 H1080 V516 H0 Z" fill="#6B3A22"/>
    <circle cx="420" cy="376" r="46" fill="#CE0A0E"/><circle cx="500" cy="350" r="50" fill="#F4B860"/><circle cx="590" cy="352" r="48" fill="#CE0A0E"/><circle cx="668" cy="380" r="44" fill="#7E9A6C"/>
    ${[[462, 392], [488, 404], [514, 394], [540, 404], [566, 394], [476, 372], [526, 372], [552, 376]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="18" fill="#5B2A4E"/>`).join('')}
    <path d="M500 302 q2 -20 16 -26 M590 306 q0 -20 12 -28" stroke="#6B3A22" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M340 400 H740 L700 530 Q540 556 380 530 Z" fill="#C98F4E"/><g stroke="#9A6430" stroke-width="7" fill="none"><path d="M352 436 H728 M362 470 H718 M372 504 H708"/><path d="M400 400 L424 536 M470 400 L480 542 M540 400 V545 M610 400 L600 542 M680 400 L656 536"/></g><rect x="328" y="388" width="424" height="24" rx="12" fill="#9A6430"/>
    <path d="M170 510 q-60 -70 0 -100 q30 -14 60 0 q60 30 0 100 Z" fill="#E07A2C"/><path d="M200 408 v102 M176 414 q-26 50 4 96 M224 414 q26 50 -4 96" stroke="#B4561A" stroke-width="5" fill="none"/><path d="M200 408 q-2 -20 14 -28" stroke="#1F4D3A" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M820 510 q-10 -62 50 -66 q90 -10 120 40 q10 26 -14 26 Z" fill="#D9A05B"/><path d="M866 456 l14 32 M902 452 l12 34 M938 458 l10 32" stroke="#A86A2C" stroke-width="7" stroke-linecap="round"/>`),
  biblia: festaSvg('bi', ['#0D2A20', '#1F4D3A', '#C98F4E'], `${festaEstrelas}${festaRaios(540, 400)}${festaSol(540, 380, 380)}
    <path d="M0 500 Q300 470 560 496 T1080 480 V600 H0 Z" fill="#0F2A20"/>${festaLivro(540, 440, 1.75)}
    <path d="M526 130 h28 v150 h-28 Z M484 172 h112 v28 h-112 Z" fill="#FFF3D2"/>`),
};
