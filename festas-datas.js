// Calendário das datas festivas da igreja (pedido do Anderson, 24/12/2026): quando cada mensagem aparece e o que ela diz.
// Um lugar só para tudo: o quadro da Minha Somos Um (festas.js) e o aviso das 8h no celular (functions/api/festa.js) leem daqui.
// As datas que mudam todo ano (Páscoa, Dia das Mães...) são calculadas, então não precisa mexer de um ano para o outro.
//   quando(ano): 1º dia em que aparece · dias: quantos dias fica (1 se não disser) · aviso: em qual desses dias o celular avisa (0 = o 1º)
//   nome: false → o título não leva o nome da pessoa (ex.: "Feliz Dia das Mães" aparece para todos, não só para as mães)
// Se duas datas caírem no mesmo dia, vale a que está primeiro na lista. Versículos em NVI, conferidos no Bible Gateway em 24/12/2026.
const FESTA_ANO_DA_IGREJA = 2021; // a igreja nasceu em 21/06/2021

// Tema da igreja em cada ano. Ano sem tema aqui usa a mensagem geral.
const FESTA_TEMAS = {
  2027: { frase: 'Que 2027 seja o Ano do Propósito na sua vida e na sua casa.',
    verso: 'Que nos salvou e chamou com uma santa vocação; não segundo as nossas obras, mas segundo o seu próprio propósito e graça que nos foi dada em Cristo Jesus, antes dos tempos dos séculos.', ref: '2 Timóteo 1:9 · ARC' },
};

const festaDia = (mes, dia) => (ano) => new Date(ano, mes - 1, dia);
// n-ésimo dia da semana do mês (0 = domingo): festaSemana(5, 0, 2) = 2º domingo de maio
const festaSemana = (mes, semana, n) => (ano) => new Date(ano, mes - 1, 1 + ((semana - new Date(ano, mes - 1, 1).getDay() + 7) % 7) + (n - 1) * 7);
// Domingo de Páscoa (conta de Meeus/Butcher) mais ou menos alguns dias
const festaPascoa = (mais) => (ano) => {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(ano, Math.floor(n / 31) - 1, (n % 31) + 1 + mais);
};

const FESTAS = [
  { id: 'natal', quando: festaDia(12, 24), dias: 3, aviso: 1, emoji: '🎄', titulo: 'Feliz Natal',
    frase: 'O maior presente já chegou: Jesus nasceu! Que a paz dele encha a sua casa.',
    verso: 'Porque um menino nos nasceu, um filho nos foi dado [...]. E ele será chamado Maravilhoso Conselheiro, Deus Poderoso, Pai Eterno, Príncipe da Paz.', ref: 'Isaías 9:6 · NVI' },
  { id: 'ano-novo', quando: festaDia(1, 1), dias: 3, emoji: '🎆', titulo: (ano) => `Feliz ${ano}`,
    frase: 'Um novo ano começou, e Deus já está nele. Que seja um tempo de fé, paz e alegria na sua casa.',
    verso: 'As suas misericórdias são inesgotáveis. Renovam-se cada manhã; grande é a sua fidelidade!', ref: 'Lamentações 3:22-23 · NVI', tema: true },
  { id: 'mulher', quando: festaDia(3, 8), nome: false, emoji: '🌷', titulo: 'Feliz Dia da Mulher',
    frase: 'Obrigado, Senhor, por cada mulher da nossa igreja: pela fé, pela força e pelo carinho com que servem.',
    verso: 'Reveste-se de força e dignidade; sorri diante do futuro.', ref: 'Provérbios 31:25 · NVI' },
  { id: 'paixao', quando: festaPascoa(-2), dias: 2, emoji: '✝️', titulo: 'Foi por amor a você',
    frase: 'Lembramos a cruz: Jesus se entregou no nosso lugar. E a história não terminou ali, porque o domingo está chegando.',
    verso: 'Mas ele foi transpassado por causa das nossas transgressões, foi esmagado por causa de nossas iniquidades; o castigo que nos trouxe paz estava sobre ele, e pelas suas feridas fomos curados.', ref: 'Isaías 53:5 · NVI' },
  { id: 'pascoa', quando: festaPascoa(0), dias: 2, emoji: '🌅', titulo: 'Feliz Páscoa',
    frase: 'O túmulo está vazio: Jesus vive! Que a alegria da ressurreição encha a sua casa.',
    verso: 'Ele não está aqui; ressuscitou, como tinha dito. Venham ver o lugar onde ele jazia.', ref: 'Mateus 28:6 · NVI' },
  { id: 'trabalho', quando: festaDia(5, 1), emoji: '🌾', titulo: 'Feliz Dia do Trabalho',
    frase: 'Que Deus abençoe o trabalho das suas mãos. E se você está procurando emprego, estamos orando com você.',
    verso: 'Tudo o que fizerem, façam de todo o coração, como para o Senhor, e não para os homens.', ref: 'Colossenses 3:23 · NVI' },
  { id: 'maes', quando: festaSemana(5, 0, 2), nome: false, emoji: '💐', titulo: 'Feliz Dia das Mães',
    frase: 'Deus abençoe cada mãe da nossa igreja, também as mães do coração e da fé. E que ele abrace quem hoje sente saudade.',
    verso: 'Seus filhos se levantam e a elogiam.', ref: 'Provérbios 31:28 · NVI' },
  { id: 'pentecostes', quando: festaPascoa(49), emoji: '🕊️', titulo: 'Feliz Pentecostes',
    frase: 'O Espírito Santo veio para ficar. Que ele encha você de novo com poder, amor e coragem.',
    verso: 'Mas receberão poder quando o Espírito Santo descer sobre vocês, e serão minhas testemunhas [...] até os confins da terra.', ref: 'Atos 1:8 · NVI' },
  { id: 'pastor', quando: festaSemana(6, 0, 2), nome: false, emoji: '🐑', titulo: 'Feliz Dia do Pastor',
    frase: 'Hoje agradecemos a Deus pela vida dos nossos pastores e das suas famílias. Mande um abraço e ore por eles.',
    verso: 'Tenham-nos na mais alta estima, com amor, por causa do trabalho deles.', ref: '1 Tessalonicenses 5:13 · NVI' },
  { id: 'namorados', quando: festaDia(6, 12), nome: false, emoji: '❤️', titulo: 'Feliz Dia dos Namorados',
    frase: 'Que Deus esteja no centro de cada namoro e de cada casamento da nossa igreja.',
    verso: 'O amor é paciente, o amor é bondoso. Não inveja, não se vangloria, não se orgulha.', ref: '1 Coríntios 13:4 · NVI' },
  { id: 'igreja', quando: festaDia(6, 21), nome: false, emoji: '🎂', titulo: (ano) => `Somos Um faz ${ano - FESTA_ANO_DA_IGREJA} anos`,
    frase: 'É aniversário da nossa igreja, e você faz parte dessa história. Obrigado por caminhar com a gente!',
    verso: 'Até aqui o Senhor nos ajudou.', ref: '1 Samuel 7:12 · NVI' },
  { id: 'avos', quando: festaDia(7, 26), nome: false, emoji: '🌳', titulo: 'Feliz Dia dos Avós',
    frase: 'Obrigado, vovôs e vovós, pelas orações, pelo colo e pelo exemplo de fé que fica para os netos.',
    verso: 'Mesmo na velhice darão fruto, permanecerão viçosos e verdejantes.', ref: 'Salmos 92:14 · NVI' },
  { id: 'pais', quando: festaSemana(8, 0, 2), nome: false, emoji: '👨‍👧', titulo: 'Feliz Dia dos Pais',
    frase: 'Deus abençoe cada pai da nossa igreja. E a quem sente falta do seu, lembre: o Pai do céu nunca se afasta.',
    verso: 'Como um pai tem compaixão de seus filhos, assim o Senhor tem compaixão dos que o temem.', ref: 'Salmos 103:13 · NVI' },
  { id: 'voluntario', quando: festaDia(8, 28), nome: false, emoji: '🙌', titulo: 'Feliz Dia do Voluntário',
    frase: 'A você que recebe, organiza, canta, ensina, limpa e ora: obrigado por servir a Deus na Somos Um.',
    verso: 'Cada um exerça o dom que recebeu para servir os outros, administrando fielmente a graça de Deus em suas múltiplas formas.', ref: '1 Pedro 4:10 · NVI' },
  { id: 'patria', quando: festaDia(9, 7), nome: false, emoji: '🇧🇷', titulo: 'Oremos pelo Brasil',
    frase: 'No Dia da Independência, separe um minuto para orar pelo nosso país, pelas famílias e por quem governa.',
    verso: 'Como é feliz a nação que tem o Senhor como Deus, o povo que ele escolheu para lhe pertencer!', ref: 'Salmos 33:12 · NVI' },
  { id: 'criancas', quando: festaDia(10, 12), nome: false, emoji: '🎈', titulo: 'Feliz Dia das Crianças',
    frase: 'Nossos pequenos são um presente de Deus. Abrace os seus hoje e ore por eles.',
    verso: 'Deixem vir a mim as crianças, não as impeçam; pois o Reino de Deus pertence aos que são semelhantes a elas.', ref: 'Marcos 10:14 · NVI' },
  { id: 'professor', quando: festaDia(10, 15), nome: false, emoji: '📚', titulo: 'Feliz Dia do Professor',
    frase: 'Deus abençoe quem ensina, na escola e na igreja. Agradeça hoje a um professor que marcou a sua vida.',
    verso: 'Aqueles que conduzem muitos à justiça serão como as estrelas, para todo o sempre.', ref: 'Daniel 12:3 · NVI' },
  { id: 'reforma', quando: festaDia(10, 31), emoji: '📜', titulo: 'Dia da Reforma',
    frase: 'Em 1517, Lutero chamou a igreja de volta à Palavra. Somos salvos pela graça, por meio da fé em Jesus.',
    verso: 'O justo viverá pela fé.', ref: 'Romanos 1:17 · NVI', nome: false },
  { id: 'gracas', quando: festaSemana(11, 4, 4), emoji: '🧺', titulo: 'Dia de Ação de Graças', nome: false,
    frase: 'Pare um pouquinho e conte as bênçãos deste ano. Por qual delas você quer agradecer a Deus hoje?',
    verso: 'Deem graças em todas as circunstâncias, pois esta é a vontade de Deus para vocês em Cristo Jesus.', ref: '1 Tessalonicenses 5:18 · NVI' },
  { id: 'biblia', quando: festaSemana(12, 0, 2), emoji: '📖', titulo: 'Feliz Dia da Bíblia', nome: false,
    frase: 'Deus fala com você todos os dias pela Palavra. Que tal ler um capítulo hoje com a sua família?',
    verso: 'A tua palavra é lâmpada que ilumina os meus passos e luz que clareia o meu caminho.', ref: 'Salmos 119:105 · NVI' },
];

// Mensagem do dia d (Date), ou null. "ver" força uma delas pelo id, para olhar antes da data (minha.html?festa=pascoa).
function festaDoDia(d, ver) {
  const dia = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  for (const f of FESTAS) {
    const passados = (ano) => { const i = f.quando(ano); return Math.round((dia - Date.UTC(i.getFullYear(), i.getMonth(), i.getDate())) / 864e5); };
    let ano = d.getFullYear();
    const n = passados(ano);
    if (ver ? ver !== f.id : n < 0 || n >= (f.dias || 1)) continue;
    if (ver && n >= (f.dias || 1)) ano++; // já passou neste ano: mostra a do ano que vem
    return { id: f.id, emoji: f.emoji, titulo: typeof f.titulo === 'function' ? f.titulo(ano) : f.titulo, frase: f.frase, verso: f.verso, ref: f.ref,
      ...(f.tema && FESTA_TEMAS[ano]), comNome: f.nome !== false, avisar: n === (f.aviso || 0) };
  }
  return null;
}

if (typeof module === 'object') module.exports = { FESTAS, festaDoDia }; // usado por functions/api/festa.js
