// Versículo do dia da página Minha Somos Um.
// 1º o VERSÍCULO DA SEMANA escolhido pela igreja (aba Agenda → mural, tipo 'versiculo'; o ideias.js chama versiculoDaIgreja).
// Sem ele, tenta o versículo do dia da internet (/api/versiculo → Bible Gateway, NVI).
// Se a internet ou o serviço falhar, usa a lista de reserva abaixo: 366 versículos,
// um para cada dia do calendário (o mesmo dia do ano sempre tem o mesmo versículo; 25/12 é o Natal).
// Cada mês tem um tema. Texto: Nova Versão Internacional (NVI), conferido no Bible Gateway em 20/12/2026.
// Uso não comercial, menos de 500 versículos (dentro do que a Biblica permite sem pedir licença).
const VERSICULOS_RESERVA = [
  // JANEIRO - recomeço, fé
  ["Graças ao grande amor do Senhor é que não somos consumidos, pois as suas misericórdias são inesgotáveis. Renovam-se cada manhã; grande é a sua fidelidade!", "Lamentações 3:22-23"], // 01/01
  ["Esqueçam o que se foi; não vivam no passado. Vejam, estou fazendo uma coisa nova! Ela já está surgindo! Vocês não a reconhecem? Até no deserto vou abrir um caminho e riachos no ermo.", "Isaías 43:18-19"], // 02/01
  ["Portanto, se alguém está em Cristo, é nova criação. As coisas antigas já passaram; eis que surgiram coisas novas!", "2 Coríntios 5:17"], // 03/01
  ["Irmãos, não penso que eu mesmo já o tenha alcançado, mas uma coisa faço: esquecendo-me das coisas que ficaram para trás e avançando para as que estão adiante, prossigo para o alvo, a fim de ganhar o prêmio do chamado celestial de Deus em Cristo Jesus.", "Filipenses 3:13-14"], // 04/01
  ["Ensina-nos a contar os nossos dias para que o nosso coração alcance sabedoria.", "Salmos 90:12"], // 05/01
  ["Consagre ao Senhor tudo o que você faz, e os seus planos serão bem-sucedidos.", "Provérbios 16:3"], // 06/01
  ["Entregue o seu caminho ao Senhor; confie nele, e ele agirá.", "Salmos 37:5"], // 07/01
  ["Não fui eu que lhe ordenei? Seja forte e corajoso! Não se apavore, nem desanime, pois o Senhor, o seu Deus, estará com você por onde você andar.", "Josué 1:9"], // 08/01
  ["Confie no Senhor de todo o seu coração e não se apóie em seu próprio entendimento; reconheça o Senhor em todos os seus caminhos, e ele endireitará as suas veredas.", "Provérbios 3:5-6"], // 09/01
  ["Porque sou eu que conheço os planos que tenho para vocês’, diz o Senhor, ‘planos de fazê-los prosperar e não de lhes causar dano, planos de dar-lhes esperança e um futuro.", "Jeremias 29:11"], // 10/01
  ["PRIMEIRO LIVRO Como é feliz aquele que não segue o conselho dos ímpios, não imita a conduta dos pecadores, nem se assenta na roda dos zombadores! Ao contrário, sua satisfação está na lei do Senhor, e nessa lei medita dia e noite.", "Salmos 1:1-2"], // 11/01
  ["É como árvore plantada à beira de águas correntes: Dá fruto no tempo certo e suas folhas não murcham. Tudo o que ele faz prospera!", "Salmos 1:3"], // 12/01
  ["Busquem, pois, em primeiro lugar o Reino de Deus e a sua justiça, e todas essas coisas lhes serão acrescentadas.", "Mateus 6:33"], // 13/01
  ["Ora, a fé é a certeza daquilo que esperamos e a prova das coisas que não vemos.", "Hebreus 11:1"], // 14/01
  ["Sem fé é impossível agradar a Deus, pois quem dele se aproxima precisa crer que ele existe e que recompensa aqueles que o buscam.", "Hebreus 11:6"], // 15/01
  ["Conseqüentemente, a fé vem por se ouvir a mensagem, e a mensagem é ouvida mediante a palavra de Cristo.", "Romanos 10:17"], // 16/01
  ["Se podes?, disse Jesus. Tudo é possível àquele que crê.", "Marcos 9:23"], // 17/01
  ["Portanto, eu lhes digo: Tudo o que vocês pedirem em oração, creiam que já o receberam, e assim lhes sucederá.", "Marcos 11:24"], // 18/01
  ["Se algum de vocês tem falta de sabedoria, peça-a a Deus, que a todos dá livremente, de boa vontade; e lhe será concedida.", "Tiago 1:5"], // 19/01
  ["Sejam praticantes da palavra, e não apenas ouvintes, enganando-se a si mesmos.", "Tiago 1:22"], // 20/01
  ["A tua palavra é lâmpada que ilumina os meus passos e luz que clareia o meu caminho.", "Salmos 119:105"], // 21/01
  ["Guardei no coração a tua palavra para não pecar contra ti.", "Salmos 119:11"], // 22/01
  ["Não deixe de falar as palavras deste Livro da Lei e de meditar nelas de dia e de noite, para que você cumpra fielmente tudo o que nele está escrito. Só então os seus caminhos prosperarão e você será bem-sucedido.", "Josué 1:8"], // 23/01
  ["Toda a Escritura é inspirada por Deus e útil para o ensino, para a repreensão, para a correção e para a instrução na justiça, para que o homem de Deus seja apto e plenamente preparado para toda boa obra.", "2 Timóteo 3:16-17"], // 24/01
  ["Pois a palavra de Deus é viva e eficaz, e mais afiada que qualquer espada de dois gumes; ela penetra até o ponto de dividir alma e espírito, juntas e medulas, e julga os pensamentos e intenções do coração.", "Hebreus 4:12"], // 25/01
  ["A relva murcha, e as flores caem, mas a palavra de nosso Deus permanece para sempre.", "Isaías 40:8"], // 26/01
  ["Jesus respondeu: Está escrito: ‘Nem só de pão viverá o homem, mas de toda palavra que procede da boca de Deus’.", "Mateus 4:4"], // 27/01
  ["A lei do Senhor é perfeita, e revigora a alma. Os testemunhos do Senhor são dignos de confiança, e tornam sábios os inexperientes.", "Salmos 19:7"], // 28/01
  ["Abre os meus olhos para que eu veja as maravilhas da tua lei.", "Salmos 119:18"], // 29/01
  ["Habite ricamente em vocês a palavra de Cristo; ensinem e aconselhem-se uns aos outros com toda a sabedoria, e cantem salmos, hinos e cânticos espirituais com gratidão a Deus em seu coração.", "Colossenses 3:16"], // 30/01
  ["Faze-me ouvir do teu amor leal pela manhã, pois em ti confio. Mostra-me o caminho que devo seguir, pois a ti elevo a minha alma.", "Salmos 143:8"], // 31/01
  // FEVEREIRO - amor, família
  ["Porque Deus tanto amou o mundo que deu o seu Filho Unigênito, para que todo o que nele crer não pereça, mas tenha a vida eterna.", "João 3:16"], // 01/02
  ["Nós amamos porque ele nos amou primeiro.", "1 João 4:19"], // 02/02
  ["Amados, amemos uns aos outros, pois o amor procede de Deus. Aquele que ama é nascido de Deus e conhece a Deus.", "1 João 4:7"], // 03/02
  ["Quem não ama não conhece a Deus, porque Deus é amor.", "1 João 4:8"], // 04/02
  ["No amor não há medo; ao contrário o perfeito amor expulsa o medo, porque o medo supõe castigo. Aquele que tem medo não está aperfeiçoado no amor.", "1 João 4:18"], // 05/02
  ["O amor é paciente, o amor é bondoso. Não inveja, não se vangloria, não se orgulha. Não maltrata, não procura seus interesses, não se ira facilmente, não guarda rancor.", "1 Coríntios 13:4-5"], // 06/02
  ["Tudo sofre, tudo crê, tudo espera, tudo suporta.", "1 Coríntios 13:7"], // 07/02
  ["Assim, permanecem agora estes três: a fé, a esperança e o amor. O maior deles, porém, é o amor.", "1 Coríntios 13:13"], // 08/02
  ["Mas Deus demonstra seu amor por nós: Cristo morreu em nosso favor quando ainda éramos pecadores.", "Romanos 5:8"], // 09/02
  ["Pois estou convencido de que nem morte nem vida, nem anjos nem demônios, nem o presente nem o futuro, nem quaisquer poderes, nem altura nem profundidade, nem qualquer outra coisa na criação será capaz de nos separar do amor de Deus que está em Cristo Jesus, nosso Senhor.", "Romanos 8:38-39"], // 10/02
  ["Para que Cristo habite no coração de vocês mediante a fé; e oro para que, estando arraigados e alicerçados em amor, vocês possam, juntamente com todos os santos, compreender a largura, o comprimento, a altura e a profundidade.", "Efésios 3:17-18"], // 11/02
  ["Um novo mandamento lhes dou: Amem-se uns aos outros. Como eu os amei, vocês devem amar-se uns aos outros.", "João 13:34"], // 12/02
  ["Com isso todos saberão que vocês são meus discípulos, se vocês se amarem uns aos outros.", "João 13:35"], // 13/02
  ["O meu mandamento é este: Amem-se uns aos outros como eu os amei.", "João 15:12"], // 14/02
  ["Ninguém tem maior amor do que aquele que dá a sua vida pelos seus amigos.", "João 15:13"], // 15/02
  ["Sobretudo, amem-se sinceramente uns aos outros, porque o amor perdoa muitíssimos pecados.", "1 Pedro 4:8"], // 16/02
  ["Acima de tudo, porém, revistam-se do amor, que é o elo perfeito.", "Colossenses 3:14"], // 17/02
  ["Dediquem-se uns aos outros com amor fraternal. Prefiram dar honra aos outros mais do que a si próprios.", "Romanos 12:10"], // 18/02
  ["O amor não pratica o mal contra o próximo. Portanto, o amor é o cumprimento da Lei.", "Romanos 13:10"], // 19/02
  ["Irmãos, vocês foram chamados para a liberdade. Mas não usem a liberdade para dar ocasião à vontade da carne; ao contrário, sirvam uns aos outros mediante o amor.", "Gálatas 5:13"], // 20/02
  ["Sejam completamente humildes e dóceis, e sejam pacientes, suportando uns aos outros com amor.", "Efésios 4:2"], // 21/02
  ["Sejam bondosos e compassivos uns para com os outros, perdoando-se mutuamente, assim como Deus os perdoou em Cristo.", "Efésios 4:32"], // 22/02
  ["Maridos, ame cada um a sua mulher, assim como Cristo amou a igreja e entregou-se por ela.", "Efésios 5:25"], // 23/02
  ["O amigo ama em todos os momentos; é um irmão na adversidade.", "Provérbios 17:17"], // 24/02
  ["Se, porém, não lhes agrada servir ao Senhor, escolham hoje a quem irão servir, se aos deuses que os seus antepassados serviram além do Eufrates, ou aos deuses dos amorreus, em cuja terra vocês estão vivendo. Mas, eu e a minha família serviremos ao Senhor.", "Josué 24:15"], // 25/02
  ["Se não for o Senhor o construtor da casa, será inútil trabalhar na construção. Se não é o Senhor que vigia a cidade, será inútil a sentinela montar guarda.", "Salmos 127:1"], // 26/02
  ["Como é bom e agradável quando os irmãos convivem em união!", "Salmos 133:1"], // 27/02
  ["Instrua a criança segundo os objetivos que você tem para ela, e mesmo com o passar dos anos não se desviará deles.", "Provérbios 22:6"], // 28/02
  ["Que todas estas palavras que hoje lhe ordeno estejam em seu coração. Ensine-as com persistência a seus filhos. Converse sobre elas quando estiver sentado em casa, quando estiver andando pelo caminho, quando se deitar e quando se levantar.", "Deuteronômio 6:6-7"], // 29/02
  // MARÇO - cruz, graça
  ["Mas ele foi transpassado por causa das nossas transgressões, foi esmagado por causa de nossas iniqüidades; o castigo que nos trouxe paz estava sobre ele, e pelas suas feridas fomos curados.", "Isaías 53:5"], // 01/03
  ["Pois o salário do pecado é a morte, mas o dom gratuito de Deus é a vida eterna em Cristo Jesus, nosso Senhor.", "Romanos 6:23"], // 02/03
  ["Pois todos pecaram e estão destituídos da glória de Deus, sendo justificados gratuitamente por sua graça, por meio da redenção que há em Cristo Jesus.", "Romanos 3:23-24"], // 03/03
  ["Pois vocês são salvos pela graça, por meio da fé, e isto não vem de vocês, é dom de Deus; não por obras, para que ninguém se glorie.", "Efésios 2:8-9"], // 04/03
  ["Porque somos criação de Deus realizada em Cristo Jesus para fazermos boas obras, as quais Deus preparou antes para nós as praticarmos.", "Efésios 2:10"], // 05/03
  ["Não por causa de atos de justiça por nós praticados, mas devido à sua misericórdia, ele nos salvou pelo lavar regenerador e renovador do Espírito Santo.", "Tito 3:5"], // 06/03
  ["Se você confessar com a sua boca que Jesus é Senhor e crer em seu coração que Deus o ressuscitou dentre os mortos, será salvo.", "Romanos 10:9"], // 07/03
  ["Porque todo aquele que invocar o nome do Senhor será salvo.", "Romanos 10:13"], // 08/03
  ["Não há salvação em nenhum outro, pois, debaixo do céu não há nenhum outro nome dado aos homens pelo qual devamos ser salvos.", "Atos 4:12"], // 09/03
  ["Respondeu Jesus: Eu sou o caminho, a verdade e a vida. Ninguém vem ao Pai, a não ser por mim.", "João 14:6"], // 10/03
  ["O ladrão vem apenas para roubar, matar e destruir; eu vim para que tenham vida, e a tenham plenamente.", "João 10:10"], // 11/03
  ["Eu sou o bom pastor. O bom pastor dá a sua vida pelas ovelhas.", "João 10:11"], // 12/03
  ["As minhas ovelhas ouvem a minha voz; eu as conheço, e elas me seguem. Eu lhes dou a vida eterna, e elas jamais perecerão; ninguém as poderá arrancar da minha mão.", "João 10:27-28"], // 13/03
  ["Disse-lhe Jesus: Eu sou a ressurreição e a vida. Aquele que crê em mim, ainda que morra, viverá.", "João 11:25"], // 14/03
  ["Contudo, aos que o receberam, aos que creram em seu nome, deu-lhes o direito de se tornarem filhos de Deus.", "João 1:12"], // 15/03
  ["Eu lhes asseguro: Quem ouve a minha palavra e crê naquele que me enviou, tem a vida eterna e não será condenado, mas já passou da morte para a vida.", "João 5:24"], // 16/03
  ["Então Jesus declarou: Eu sou o pão da vida. Aquele que vem a mim nunca terá fome; aquele que crê em mim nunca terá sede.", "João 6:35"], // 17/03
  ["Falando novamente ao povo, Jesus disse: Eu sou a luz do mundo. Quem me segue, nunca andará em trevas, mas terá a luz da vida.", "João 8:12"], // 18/03
  ["E conhecerão a verdade, e a verdade os libertará.", "João 8:32"], // 19/03
  ["Portanto, se o Filho os libertar, vocês de fato serão livres.", "João 8:36"], // 20/03
  ["Fui crucificado com Cristo. Assim, já não sou eu quem vive, mas Cristo vive em mim. A vida que agora vivo no corpo, vivo-a pela fé no filho de Deus, que me amou e se entregou por mim.", "Gálatas 2:20"], // 21/03
  ["Deus tornou pecado por nós aquele que não tinha pecado, para que nele nos tornássemos justiça de Deus.", "2 Coríntios 5:21"], // 22/03
  ["Ele mesmo levou em seu corpo os nossos pecados sobre o madeiro, a fim de que morrêssemos para os pecados e vivêssemos para a justiça; por suas feridas vocês foram curados.", "1 Pedro 2:24"], // 23/03
  ["Se confessarmos os nossos pecados, ele é fiel e justo para perdoar os nossos pecados e nos purificar de toda injustiça.", "1 João 1:9"], // 24/03
  ["E como o Oriente está longe do Ocidente, assim ele afasta para longe de nós as nossas transgressões.", "Salmos 103:12"], // 25/03
  ["Quem é comparável a ti, ó Deus, que perdoas o pecado e esqueces a transgressão do remanescente da sua herança? Tu, que não permaneces irado para sempre, mas tens prazer em mostrar amor.", "Miquéias 7:18"], // 26/03
  ["Venham, vamos refletir juntos, diz o Senhor. Embora os seus pecados sejam vermelhos como escarlate, eles se tornarão brancos como a neve; embora sejam rubros como púrpura, como a lã se tornarão.", "Isaías 1:18"], // 27/03
  ["Portanto, agora já não há condenação para os que estão em Cristo Jesus.", "Romanos 8:1"], // 28/03
  ["Assim, aproximemo-nos do trono da graça com toda a confiança, a fim de recebermos misericórdia e encontrarmos graça que nos ajude no momento da necessidade.", "Hebreus 4:16"], // 29/03
  ["Pois o Filho do homem veio buscar e salvar o que estava perdido.", "Lucas 19:10"], // 30/03
  ["Venham a mim, todos os que estão cansados e sobrecarregados, e eu lhes darei descanso.", "Mateus 11:28"], // 31/03
  // ABRIL - ressurreição, esperança
  ["Ele não está aqui; ressuscitou, como tinha dito. Venham ver o lugar onde ele jazia.", "Mateus 28:6"], // 01/04
  ["Onde está, ó morte, a sua vitória? Onde está, ó morte, o seu aguilhão? O aguilhão da morte é o pecado, e a força do pecado é a Lei. Mas graças a Deus, que nos dá a vitória por meio de nosso Senhor Jesus Cristo.", "1 Coríntios 15:55-57"], // 02/04
  ["Portanto, fomos sepultados com ele na morte por meio do batismo, a fim de que, assim como Cristo foi ressuscitado dos mortos mediante a glória do Pai, também nós vivamos uma vida nova.", "Romanos 6:4"], // 03/04
  ["E, se o Espírito daquele que ressuscitou Jesus dentre os mortos habita em vocês, aquele que ressuscitou a Cristo dentre os mortos também dará vida a seus corpos mortais, por meio do seu Espírito, que habita em vocês.", "Romanos 8:11"], // 04/04
  ["Bendito seja o Deus e Pai de nosso Senhor Jesus Cristo! Conforme a sua grande misericórdia, ele nos regenerou para uma esperança viva, por meio da ressurreição de Jesus Cristo dentre os mortos.", "1 Pedro 1:3"], // 05/04
  ["Que o Deus da esperança os encha de toda alegria e paz, por sua confiança nele, para que vocês transbordem de esperança, pelo poder do Espírito Santo.", "Romanos 15:13"], // 06/04
  ["E a esperança não nos decepciona, porque Deus derramou seu amor em nossos corações, por meio do Espírito Santo que ele nos concedeu.", "Romanos 5:5"], // 07/04
  ["Temos esta esperança como âncora da alma, firme e segura, a qual adentra o santuário interior, por trás do véu.", "Hebreus 6:19"], // 08/04
  ["Sabemos que Deus age em todas as coisas para o bem daqueles que o amam, dos que foram chamados de acordo com o seu propósito.", "Romanos 8:28"], // 09/04
  ["Que diremos, pois, diante dessas coisas? Se Deus é por nós, quem será contra nós?", "Romanos 8:31"], // 10/04
  ["Mas, em todas estas coisas somos mais que vencedores, por meio daquele que nos amou.", "Romanos 8:37"], // 11/04
  ["Ele enxugará dos seus olhos toda lágrima. Não haverá mais morte, nem tristeza, nem choro, nem dor, pois a antiga ordem já passou.", "Apocalipse 21:4"], // 12/04
  ["Eis que estou à porta e bato. Se alguém ouvir a minha voz e abrir a porta, entrarei e cearei com ele, e ele comigo.", "Apocalipse 3:20"], // 13/04
  ["Na casa de meu Pai há muitos aposentos; se não fosse assim, eu lhes teria dito. Vou preparar-lhes lugar. E se eu for e lhes preparar lugar, voltarei e os levarei para mim, para que vocês estejam onde eu estiver.", "João 14:2-3"], // 14/04
  ["Deixo-lhes a paz; a minha paz lhes dou. Não a dou como o mundo a dá. Não se perturbe o seu coração, nem tenham medo.", "João 14:27"], // 15/04
  ["Eu lhes disse essas coisas para que em mim vocês tenham paz. Neste mundo vocês terão aflições; contudo, tenham ânimo! Eu venci o mundo.", "João 16:33"], // 16/04
  ["Então Jesus lhe disse: Porque me viu, você creu? Felizes os que não viram e creram.", "João 20:29"], // 17/04
  ["Estou convencido de que aquele que começou boa obra em vocês, vai completá-la até o dia de Cristo Jesus.", "Filipenses 1:6"], // 18/04
  ["Porque para mim o viver é Cristo e o morrer é lucro.", "Filipenses 1:21"], // 19/04
  ["Tudo posso naquele que me fortalece.", "Filipenses 4:13"], // 20/04
  ["O meu Deus suprirá todas as necessidades de vocês, de acordo com as suas gloriosas riquezas em Cristo Jesus.", "Filipenses 4:19"], // 21/04
  ["Portanto, já que vocês ressuscitaram com Cristo, procurem as coisas que são do alto, onde Cristo está assentado à direita de Deus. Mantenham o pensamento nas coisas do alto, e não nas coisas terrenas.", "Colossenses 3:1-2"], // 22/04
  ["Tudo o que fizerem, façam de todo o coração, como para o Senhor, e não para os homens.", "Colossenses 3:23"], // 23/04
  ["Por isso não desanimamos. Embora exteriormente estejamos a desgastar-nos, interiormente estamos sendo renovados dia após dia.", "2 Coríntios 4:16"], // 24/04
  ["Pois os nossos sofrimentos leves e momentâneos estão produzindo para nós uma glória eterna que pesa mais do que todos eles. Assim, fixamos os olhos, não naquilo que se vê, mas no que não se vê, pois o que se vê é transitório, mas o que não se vê é eterno.", "2 Coríntios 4:17-18"], // 25/04
  ["Mas ele me disse: Minha graça é suficiente para você, pois o meu poder se aperfeiçoa na fraqueza. Portanto, eu me gloriarei ainda mais alegremente em minhas fraquezas, para que o poder de Cristo repouse em mim.", "2 Coríntios 12:9"], // 26/04
  ["Pois a sua ira só dura um instante, mas o seu favor dura a vida toda; o choro pode persistir uma noite, mas de manhã irrompe a alegria.", "Salmos 30:5"], // 27/04
  ["Por que você está assim tão triste, ó minha alma? Por que está assim tão perturbada dentro de mim? Ponha a sua esperança em Deus! Pois ainda o louvarei; ele é o meu Salvador e o meu Deus.", "Salmos 42:11"], // 28/04
  ["Descanse somente em Deus, ó minha alma; dele vem a minha esperança.", "Salmos 62:5"], // 29/04
  ["Mas aqueles que esperam no Senhor renovam as suas forças. Voam alto como águias; correm e não ficam exaustos, andam e não se cansam.", "Isaías 40:31"], // 30/04
  // MAIO - Espírito Santo, oração
  ["Mas receberão poder quando o Espírito Santo descer sobre vocês, e serão minhas testemunhas em Jerusalém, em toda a Judéia e Samaria, e até os confins da terra.", "Atos 1:8"], // 01/05
  ["Pedro respondeu: Arrependam-se, e cada um de vocês seja batizado em nome de Jesus Cristo para perdão dos seus pecados, e receberão o dom do Espírito Santo.", "Atos 2:38"], // 02/05
  ["Mas o Conselheiro, o Espírito Santo, que o Pai enviará em meu nome, lhes ensinará todas as coisas e lhes fará lembrar tudo o que eu lhes disse.", "João 14:26"], // 03/05
  ["Da mesma forma o Espírito nos ajuda em nossa fraqueza, pois não sabemos como orar, mas o próprio Espírito intercede por nós com gemidos inexprimíveis.", "Romanos 8:26"], // 04/05
  ["Mas o fruto do Espírito é amor, alegria, paz, paciência, amabilidade, bondade, fidelidade, mansidão e domínio próprio. Contra essas coisas não há lei.", "Gálatas 5:22-23"], // 05/05
  ["Se vivemos pelo Espírito, andemos também pelo Espírito.", "Gálatas 5:25"], // 06/05
  ["Não se embriaguem com vinho, que leva à libertinagem, mas deixem-se encher pelo Espírito.", "Efésios 5:18"], // 07/05
  ["Darei a vocês um coração novo e porei um espírito novo em vocês; tirarei de vocês o coração de pedra e lhes darei um coração de carne.", "Ezequiel 36:26"], // 08/05
  ["E, depois disso, derramarei do meu Espírito sobre todos os povos. Os seus filhos e as suas filhas profetizarão, os velhos terão sonhos, os jovens terão visões.", "Joel 2:28"], // 09/05
  ["Esta é a palavra do Senhor para Zorobabel: ‘Não por força nem por violência, mas pelo meu Espírito’, diz o Senhor dos Exércitos.", "Zacarias 4:6"], // 10/05
  ["Pois Deus não nos deu espírito de covardia, mas de poder, de amor e de equilíbrio.", "2 Timóteo 1:7"], // 11/05
  ["Vocês não sabem que são santuário de Deus e que o Espírito de Deus habita em vocês?", "1 Coríntios 3:16"], // 12/05
  ["Acaso não sabem que o corpo de vocês é santuário do Espírito Santo que habita em vocês, que lhes foi dado por Deus, e que vocês não são de si mesmos? Vocês foram comprados por alto preço. Portanto, glorifiquem a Deus com o seu próprio corpo.", "1 Coríntios 6:19-20"], // 13/05
  ["Porque todos os que são guiados pelo Espírito de Deus são filhos de Deus.", "Romanos 8:14"], // 14/05
  ["Não andem ansiosos por coisa alguma, mas em tudo, pela oração e súplicas, e com ação de graças, apresentem seus pedidos a Deus. E a paz de Deus, que excede todo o entendimento, guardará o coração e a mente de vocês em Cristo Jesus.", "Filipenses 4:6-7"], // 15/05
  ["Alegrem-se sempre. Orem continuamente. Dêem graças em todas as circunstâncias, pois esta é a vontade de Deus para vocês em Cristo Jesus.", "1 Tessalonicenses 5:16-18"], // 16/05
  ["Peçam, e lhes será dado; busquem, e encontrarão; batam, e a porta lhes será aberta.", "Mateus 7:7"], // 17/05
  ["Mas quando você orar, vá para seu quarto, feche a porta e ore a seu Pai, que está em secreto. Então seu Pai, que vê em secreto, o recompensará.", "Mateus 6:6"], // 18/05
  ["Pois onde se reunirem dois ou três em meu nome, ali eu estou no meio deles.", "Mateus 18:20"], // 19/05
  ["Clame a mim e eu responderei e lhe direi coisas grandiosas e insondáveis que você não conhece.", "Jeremias 33:3"], // 20/05
  ["O Senhor está perto de todos os que o invocam, de todos os que o invocam com sinceridade.", "Salmos 145:18"], // 21/05
  ["Esta é a confiança que temos ao nos aproximarmos de Deus: se pedirmos alguma coisa de acordo com a vontade de Deus, ele nos ouvirá.", "1 João 5:14"], // 22/05
  ["Portanto, confessem os seus pecados uns aos outros e orem uns pelos outros para serem curados. A oração de um justo é poderosa e eficaz.", "Tiago 5:16"], // 23/05
  ["De manhã ouves, Senhor, o meu clamor; de manhã te apresento a minha oração e aguardo com esperança.", "Salmos 5:3"], // 24/05
  ["Entregue suas preocupações ao Senhor, e ele o susterá; jamais permitirá que o justo venha a cair.", "Salmos 55:22"], // 25/05
  ["Lancem sobre ele toda a sua ansiedade, porque ele tem cuidado de vocês.", "1 Pedro 5:7"], // 26/05
  ["Mas Deus me ouviu, deu atenção à oração que lhe dirigi. Louvado seja Deus, que não rejeitou a minha oração nem afastou de mim o seu amor!", "Salmos 66:19-20"], // 27/05
  ["Em paz me deito e logo adormeço, pois só tu, Senhor, me fazes viver em segurança.", "Salmos 4:8"], // 28/05
  ["Então Jesus contou aos seus discípulos uma parábola, para mostrar-lhes que eles deviam orar sempre e nunca desanimar.", "Lucas 18:1"], // 29/05
  ["Dediquem-se à oração, estejam alerta e sejam agradecidos.", "Colossenses 4:2"], // 30/05
  ["Seja a minha oração como incenso diante de ti, e o levantar das minhas mãos, como a oferta da tarde.", "Salmos 141:2"], // 31/05
  // JUNHO - igreja, comunhão, servir
  ["Eles se dedicavam ao ensino dos apóstolos e à comunhão, ao partir do pão e às orações.", "Atos 2:42"], // 01/06
  ["Todos os dias, continuavam a reunir-se no pátio do templo. Partiam o pão em suas casas, e juntos participavam das refeições, com alegria e sinceridade de coração, louvando a Deus e tendo a simpatia de todo o povo. E o Senhor lhes acrescentava diariamente os que iam sendo salvos.", "Atos 2:46-47"], // 02/06
  ["E consideremos uns aos outros para nos incentivarmos ao amor e às boas obras. Não deixemos de reunir-nos como igreja, segundo o costume de alguns, mas procuremos encorajar-nos uns aos outros, ainda mais quando vocês vêem que se aproxima o Dia.", "Hebreus 10:24-25"], // 03/06
  ["Assim como cada um de nós tem um corpo com muitos membros e esses membros não exercem todos a mesma função, assim também em Cristo nós, que somos muitos, formamos um corpo, e cada membro está ligado a todos os outros.", "Romanos 12:4-5"], // 04/06
  ["Ora, vocês são o corpo de Cristo, e cada um de vocês, individualmente, é membro desse corpo.", "1 Coríntios 12:27"], // 05/06
  ["Façam todo o esforço para conservar a unidade do Espírito pelo vínculo da paz.", "Efésios 4:3"], // 06/06
  ["Antes, seguindo a verdade em amor, cresçamos em tudo naquele que é a cabeça, Cristo. Dele todo o corpo, ajustado e unido pelo auxílio de todas as juntas, cresce e edifica-se a si mesmo em amor, na medida em que cada parte realiza a sua função.", "Efésios 4:15-16"], // 07/06
  ["Para que todos sejam um, Pai, como tu estás em mim e eu em ti. Que eles também estejam em nós, para que o mundo creia que tu me enviaste.", "João 17:21"], // 08/06
  ["Alegrei-me com os que me disseram: Vamos à casa do Senhor!", "Salmos 122:1"], // 09/06
  ["Melhor é um dia nos teus átrios do que mil noutro lugar; prefiro ficar à porta da casa do meu Deus a habitar nas tendas dos ímpios.", "Salmos 84:10"], // 10/06
  ["Entrem por suas portas com ações de graças, e em seus átrios, com louvor; dêem-lhe graças e bendigam o seu nome.", "Salmos 100:4"], // 11/06
  ["Venham! Adoremos prostrados e ajoelhemos diante do Senhor, o nosso Criador.", "Salmos 95:6"], // 12/06
  ["Pois nem mesmo o Filho do homem veio para ser servido, mas para servir e dar a sua vida em resgate por muitos.", "Marcos 10:45"], // 13/06
  ["Levem os fardos pesados uns dos outros e, assim, cumpram a lei de Cristo.", "Gálatas 6:2"], // 14/06
  ["E não nos cansemos de fazer o bem, pois no tempo próprio colheremos, se não desanimarmos.", "Gálatas 6:9"], // 15/06
  ["Portanto, enquanto temos oportunidade, façamos o bem a todos, especialmente aos da família da fé.", "Gálatas 6:10"], // 16/06
  ["Cada um exerça o dom que recebeu para servir os outros, administrando fielmente a graça de Deus em suas múltiplas formas.", "1 Pedro 4:10"], // 17/06
  ["Nunca lhes falte o zelo, sejam fervorosos no espírito, sirvam ao Senhor.", "Romanos 12:11"], // 18/06
  ["Assim brilhe a luz de vocês diante dos homens, para que vejam as suas boas obras e glorifiquem ao Pai de vocês, que está nos céus.", "Mateus 5:16"], // 19/06
  ["O Rei responderá: ‘Digo-lhes a verdade: O que vocês fizeram a algum dos meus menores irmãos, a mim o fizeram’.", "Mateus 25:40"], // 20/06
  ["Como o Filho do homem, que não veio para ser servido, mas para servir e dar a sua vida em resgate por muitos.", "Mateus 20:28"], // 21/06
  ["Quem me serve precisa seguir-me; e, onde estou, o meu servo também estará. Aquele que me serve, meu Pai o honrará.", "João 12:26"], // 22/06
  ["Nada façam por ambição egoísta ou por vaidade, mas humildemente considerem os outros superiores a si mesmos. Cada um cuide, não somente dos seus interesses, mas também dos interesses dos outros.", "Filipenses 2:3-4"], // 23/06
  ["Seja a atitude de vocês a mesma de Cristo Jesus.", "Filipenses 2:5"], // 24/06
  ["Portanto, meus amados irmãos, mantenham-se firmes, e que nada os abale. Sejam sempre dedicados à obra do Senhor, pois vocês sabem que, no Senhor, o trabalho de vocês não será inútil.", "1 Coríntios 15:58"], // 25/06
  ["Não se esqueçam de fazer o bem e de repartir com os outros o que vocês têm, pois de tais sacrifícios Deus se agrada.", "Hebreus 13:16"], // 26/06
  ["Assim também a fé, por si só, se não for acompanhada de obras, está morta.", "Tiago 2:17"], // 27/06
  ["Filhinhos, não amemos de palavra nem de boca, mas em ação e em verdade.", "1 João 3:18"], // 28/06
  ["Ele mostrou a você, ó homem, o que é bom e o que o Senhor exige: pratique a justiça, ame a fidelidade e ande humildemente com o seu Deus.", "Miquéias 6:8"], // 29/06
  ["Então ouvi a voz do Senhor, conclamando: Quem enviarei? Quem irá por nós? E eu respondi: Eis-me aqui. Envia-me!", "Isaías 6:8"], // 30/06
  // JULHO - confiança, força
  ["O Senhor é o meu pastor; de nada terei falta.", "Salmos 23:1"], // 01/07
  ["Mesmo quando eu andar por um vale de trevas e morte, não temerei perigo algum, pois tu estás comigo; a tua vara e o teu cajado me protegem.", "Salmos 23:4"], // 02/07
  ["Sei que a bondade e a fidelidade me acompanharão todos os dias da minha vida, e voltarei à casa do Senhor enquanto eu viver.", "Salmos 23:6"], // 03/07
  ["O Senhor é a minha luz e a minha salvação; de quem terei temor? O Senhor é o meu forte refúgio; de quem terei medo?", "Salmos 27:1"], // 04/07
  ["Espere no Senhor. Seja forte! Coragem! Espere no Senhor.", "Salmos 27:14"], // 05/07
  ["Deus é o nosso refúgio e a nossa fortaleza, auxílio sempre presente na adversidade.", "Salmos 46:1"], // 06/07
  ["Parem de lutar! Saibam que eu sou Deus! Serei exaltado entre as nações, serei exaltado na terra.", "Salmos 46:10"], // 07/07
  ["Aquele que habita no abrigo do Altíssimo e descansa à sombra do Todo-poderoso pode dizer ao Senhor: Tu és o meu refúgio e a minha fortaleza, o meu Deus, em quem confio.", "Salmos 91:1-2"], // 08/07
  ["Porque a seus anjos ele dará ordens a seu respeito, para que o protejam em todos os seus caminhos.", "Salmos 91:11"], // 09/07
  ["Levanto os meus olhos para os montes e pergunto: De onde me vem o socorro? O meu socorro vem do Senhor, que fez os céus e a terra.", "Salmos 121:1-2"], // 10/07
  ["O Senhor o protegerá de todo o mal, protegerá a sua vida. O Senhor protegerá a sua saída e a sua chegada, desde agora e para sempre.", "Salmos 121:7-8"], // 11/07
  ["O Senhor é a minha rocha, a minha fortaleza e o meu libertador; o meu Deus é o meu rochedo, em quem me refugio. Ele é o meu escudo e o poder que me salva, a minha torre alta.", "Salmos 18:2"], // 12/07
  ["O Senhor é a minha força e o meu escudo; nele o meu coração confia, e dele recebo ajuda. Meu coração exulta de alegria, e com o meu cântico lhe darei graças.", "Salmos 28:7"], // 13/07
  ["Busquei o Senhor, e ele me respondeu; livrou-me de todos os meus temores.", "Salmos 34:4"], // 14/07
  ["Provem, e vejam como o Senhor é bom. Como é feliz o homem que nele se refugia!", "Salmos 34:8"], // 15/07
  ["O Senhor está perto dos que têm o coração quebrantado e salva os de espírito abatido.", "Salmos 34:18"], // 16/07
  ["Mas eu, quando estiver com medo, confiarei em ti.", "Salmos 56:3"], // 17/07
  ["A minha alma descansa somente em Deus; dele vem a minha salvação. Somente ele é a rocha que me salva; ele é a minha torre segura! Jamais serei abalado!", "Salmos 62:1-2"], // 18/07
  ["O meu corpo e o meu coração poderão fraquejar, mas Deus é a força do meu coração e a minha herança para sempre.", "Salmos 73:26"], // 19/07
  ["Não temerá más notícias; seu coração está firme, confiante no Senhor.", "Salmos 112:7"], // 20/07
  ["O Senhor está comigo, não temerei. O que me podem fazer os homens?", "Salmos 118:6"], // 21/07
  ["Este é o dia em que o Senhor agiu; alegremo-nos e exultemos neste dia.", "Salmos 118:24"], // 22/07
  ["Os que confiam no Senhor são como o monte Sião, que não se pode abalar, mas permanece para sempre.", "Salmos 125:1"], // 23/07
  ["O Senhor cumprirá o seu propósito para comigo! Teu amor, Senhor, permanece para sempre; não abandones as obras das tuas mãos!", "Salmos 138:8"], // 24/07
  ["Eu te louvo porque me fizeste de modo especial e admirável. Tuas obras são maravilhosas! Digo isso com convicção.", "Salmos 139:14"], // 25/07
  ["Sonda-me, ó Deus, e conhece o meu coração; prova-me, e conhece as minhas inquietações. Vê se em minha conduta algo te ofende, e dirige-me pelo caminho eterno.", "Salmos 139:23-24"], // 26/07
  ["Por isso não tema, pois estou com você; não tenha medo, pois sou o seu Deus. Eu o fortalecerei e o ajudarei; eu o segurarei com a minha mão direita vitoriosa.", "Isaías 41:10"], // 27/07
  ["Tu, Senhor, guardarás em perfeita paz aquele cujo propósito está firme, porque em ti confia.", "Isaías 26:3"], // 28/07
  ["Quando você atravessar as águas, eu estarei com você; quando você atravessar os rios, eles não o encobrirão. Quando você andar através do fogo, não se queimará; as chamas não o deixarão em brasas.", "Isaías 43:2"], // 29/07
  ["Embora os montes sejam sacudidos e as colinas sejam removidas, ainda assim a minha fidelidade para com você não será abalada, nem será removida a minha aliança de paz, diz o Senhor, que tem compaixão de você.", "Isaías 54:10"], // 30/07
  ["O Senhor é bom, um refúgio em tempos de angústia. Ele protege os que nele confiam.", "Naum 1:7"], // 31/07
  // AGOSTO - sabedoria, caráter
  ["O temor do Senhor é o princípio do conhecimento, mas os insensatos desprezam a sabedoria e a disciplina.", "Provérbios 1:7"], // 01/08
  ["Pois o Senhor é quem dá sabedoria; de sua boca procedem o conhecimento e o discernimento.", "Provérbios 2:6"], // 02/08
  ["Acima de tudo, guarde o seu coração, pois dele depende toda a sua vida.", "Provérbios 4:23"], // 03/08
  ["O temor do Senhor é o princípio da sabedoria, e o conhecimento do Santo é entendimento.", "Provérbios 9:10"], // 04/08
  ["O generoso prosperará; quem dá alívio aos outros, alívio receberá.", "Provérbios 11:25"], // 05/08
  ["O coração ansioso deprime o homem, mas uma palavra bondosa o anima.", "Provérbios 12:25"], // 06/08
  ["A resposta calma desvia a fúria, mas a palavra ríspida desperta a ira.", "Provérbios 15:1"], // 07/08
  ["Em seu coração o homem planeja o seu caminho, mas o Senhor determina os seus passos.", "Provérbios 16:9"], // 08/08
  ["As palavras agradáveis são como um favo de mel, são doces para a alma e trazem cura para os ossos.", "Provérbios 16:24"], // 09/08
  ["O nome do Senhor é uma torre forte; os justos correm para ela e estão seguros.", "Provérbios 18:10"], // 10/08
  ["Muitos são os planos no coração do homem, mas o que prevalece é o propósito do Senhor.", "Provérbios 19:21"], // 11/08
  ["Assim como o ferro afia o ferro, o homem afia o seu companheiro.", "Provérbios 27:17"], // 12/08
  ["A beleza é enganosa, e a formosura é passageira; mas a mulher que teme o Senhor será elogiada.", "Provérbios 31:30"], // 13/08
  ["Para tudo há uma ocasião certa; há um tempo certo para cada propósito debaixo do céu.", "Eclesiastes 3:1"], // 14/08
  ["É melhor ter companhia do que estar sozinho, porque maior é a recompensa do trabalho de duas pessoas. Se um cair, o amigo pode ajudá-lo a levantar-se. Mas pobre do homem que cai e não tem quem o ajude a levantar-se!", "Eclesiastes 4:9-10"], // 15/08
  ["Um homem sozinho pode ser vencido, mas dois conseguem defender-se. Um cordão de três dobras não se rompe com facilidade.", "Eclesiastes 4:12"], // 16/08
  ["Meus irmãos, considerem motivo de grande alegria o fato de passarem por diversas provações, pois vocês sabem que a prova da sua fé produz perseverança.", "Tiago 1:2-3"], // 17/08
  ["Feliz é o homem que persevera na provação, porque depois de aprovado receberá a coroa da vida, que Deus prometeu aos que o amam.", "Tiago 1:12"], // 18/08
  ["Toda boa dádiva e todo dom perfeito vêm do alto, descendo do Pai das luzes, que não muda como sombras inconstantes.", "Tiago 1:17"], // 19/08
  ["Meus amados irmãos, tenham isto em mente: Sejam todos prontos para ouvir, tardios para falar e tardios para irar-se.", "Tiago 1:19"], // 20/08
  ["Portanto, submetam-se a Deus. Resistam ao Diabo, e ele fugirá de vocês.", "Tiago 4:7"], // 21/08
  ["Aproximem-se de Deus, e ele se aproximará de vocês! Pecadores, limpem as mãos, e vocês, que têm a mente dividida, purifiquem o coração.", "Tiago 4:8"], // 22/08
  ["Humilhem-se diante do Senhor, e ele os exaltará.", "Tiago 4:10"], // 23/08
  ["Bem-aventurados os pobres em espírito, pois deles é o Reino dos céus.", "Mateus 5:3"], // 24/08
  ["Bem-aventurados os puros de coração, pois verão a Deus.", "Mateus 5:8"], // 25/08
  ["Bem-aventurados os pacificadores, pois serão chamados filhos de Deus.", "Mateus 5:9"], // 26/08
  ["Vocês são a luz do mundo. Não se pode esconder uma cidade construída sobre um monte.", "Mateus 5:14"], // 27/08
  ["Assim, em tudo, façam aos outros o que vocês querem que eles lhes façam; pois esta é a Lei e os Profetas.", "Mateus 7:12"], // 28/08
  ["Portanto, quem ouve estas minhas palavras e as pratica é como um homem prudente que construiu a sua casa sobre a rocha.", "Mateus 7:24"], // 29/08
  ["Não se amoldem ao padrão deste mundo, mas transformem-se pela renovação da sua mente, para que sejam capazes de experimentar e comprovar a boa, agradável e perfeita vontade de Deus.", "Romanos 12:2"], // 30/08
  ["Alegrem-se na esperança, sejam pacientes na tribulação, perseverem na oração.", "Romanos 12:12"], // 31/08
  // SETEMBRO - frutificar, crescer
  ["Permaneçam em mim, e eu permanecerei em vocês. Nenhum ramo pode dar fruto por si mesmo, se não permanecer na videira. Vocês também não podem dar fruto, se não permanecerem em mim.", "João 15:4"], // 01/09
  ["Eu sou a videira; vocês são os ramos. Se alguém permanecer em mim e eu nele, esse dará muito fruto; pois sem mim vocês não podem fazer coisa alguma.", "João 15:5"], // 02/09
  ["Se vocês permanecerem em mim, e as minhas palavras permanecerem em vocês, pedirão o que quiserem, e lhes será concedido.", "João 15:7"], // 03/09
  ["Meu Pai é glorificado pelo fato de vocês darem muito fruto; e assim serão meus discípulos.", "João 15:8"], // 04/09
  ["Vocês não me escolheram, mas eu os escolhi para irem e darem fruto, fruto que permaneça, a fim de que o Pai lhes conceda o que pedirem em meu nome.", "João 15:16"], // 05/09
  ["Os justos florescerão como a palmeira, crescerão como o cedro do Líbano; plantados na casa do Senhor, florescerão nos átrios do nosso Deus.", "Salmos 92:12-13"], // 06/09
  ["Mas bendito é o homem cuja confiança está no Senhor, cuja confiança nele está. Ele será como uma árvore plantada junto às águas e que estende as suas raízes para o ribeiro. Ela não temerá quando chegar o calor, porque as suas folhas estão sempre verdes; não ficará ansiosa no ano da seca nem deixará de dar fruto.", "Jeremias 17:7-8"], // 07/09
  ["E isso para que vocês vivam de maneira digna do Senhor e em tudo possam agradá-lo, frutificando em toda boa obra, crescendo no conhecimento de Deus e.", "Colossenses 1:10"], // 08/09
  ["Portanto, assim como vocês receberam Cristo Jesus, o Senhor, continuem a viver nele, enraizados e edificados nele, firmados na fé, como foram ensinados, transbordando de gratidão.", "Colossenses 2:6-7"], // 09/09
  ["Esta é a minha oração: Que o amor de vocês aumente cada vez mais em conhecimento e em toda a percepção, para discernirem o que é melhor, a fim de serem puros e irrepreensíveis até o dia de Cristo, cheios do fruto da justiça, fruto que vem por meio de Jesus Cristo, para glória e louvor de Deus.", "Filipenses 1:9-11"], // 10/09
  ["Cresçam, porém, na graça e no conhecimento de nosso Senhor e Salvador Jesus Cristo. A ele seja a glória, agora e para sempre! Amém.", "2 Pedro 3:18"], // 11/09
  ["Por isso mesmo, empenhem-se para acrescentar à sua fé a virtude; à virtude o conhecimento; ao conhecimento o domínio próprio; ao domínio próprio a perseverança; à perseverança a piedade; à piedade a fraternidade; e à fraternidade o amor.", "2 Pedro 1:5-7"], // 12/09
  ["Àquele que é capaz de fazer infinitamente mais do que tudo o que pedimos ou pensamos, de acordo com o seu poder que atua em nós.", "Efésios 3:20"], // 13/09
  ["Finalmente, fortaleçam-se no Senhor e no seu forte poder.", "Efésios 6:10"], // 14/09
  ["Vistam toda a armadura de Deus, para poderem ficar firmes contra as ciladas do Diabo.", "Efésios 6:11"], // 15/09
  ["Portanto, também nós, uma vez que estamos rodeados por tão grande nuvem de testemunhas, livremo-nos de tudo o que nos atrapalha e do pecado que nos envolve, e corramos com perseverança a corrida que nos é proposta, tendo os olhos fitos em Jesus, autor e consumador da nossa fé. Ele, pela alegria que lhe fora proposta, suportou a cruz, desprezando a vergonha, e assentou-se à direita do trono de Deus.", "Hebreus 12:1-2"], // 16/09
  ["Nenhuma disciplina parece ser motivo de alegria no momento, mas sim de tristeza. Mais tarde, porém, produz fruto de justiça e paz para aqueles que por ela foram exercitados.", "Hebreus 12:11"], // 17/09
  ["Eu plantei, Apolo regou, mas Deus é quem fez crescer; de modo que nem o que planta nem o que rega são alguma coisa, mas unicamente Deus, que efetua o crescimento.", "1 Coríntios 3:6-7"], // 18/09
  ["Lembrem-se: aquele que semeia pouco, também colherá pouco, e aquele que semeia com fartura, também colherá fartamente.", "2 Coríntios 9:6"], // 19/09
  ["Cada um dê conforme determinou em seu coração, não com pesar ou por obrigação, pois Deus ama quem dá com alegria.", "2 Coríntios 9:7"], // 20/09
  ["E Deus é poderoso para fazer que lhes seja acrescentada toda a graça, para que em todas as coisas, em todo o tempo, tendo tudo o que é necessário, vocês transbordem em toda boa obra.", "2 Coríntios 9:8"], // 21/09
  ["Tragam o dízimo todo ao depósito do templo, para que haja alimento em minha casa. Ponham-me à prova, diz o Senhor dos Exércitos, e vejam se não vou abrir as comportas dos céus e derramar sobre vocês tantas bênçãos que nem terão onde guardá-las.", "Malaquias 3:10"], // 22/09
  ["Dêem, e lhes será dado: uma boa medida, calcada, sacudida e transbordante será dada a vocês. Pois a medida que usarem também será usada para medir vocês.", "Lucas 6:38"], // 23/09
  ["E, finalmente, o que foi semeado em boa terra: este é aquele que ouve a palavra e a entende, e dá uma colheita de cem, sessenta e trinta por um.", "Mateus 13:23"], // 24/09
  ["Outras pessoas são como a semente lançada em boa terra: ouvem a palavra, aceitam-na e dão uma colheita de trinta, sessenta e até cem por um.", "Marcos 4:20"], // 25/09
  ["E dar a todos os que choram em Sião uma bela coroa em vez de cinzas, o óleo da alegria em vez de pranto, e um manto de louvor em vez de espírito deprimido. Eles serão chamados carvalhos de justiça, plantio do Senhor, para manifestação da sua glória.", "Isaías 61:3"], // 26/09
  ["Serei como orvalho para Israel; ele florescerá como o lírio. Como o cedro do Líbano aprofundará suas raízes.", "Oséias 14:5"], // 27/09
  ["Aqueles que semeiam com lágrimas, com cantos de alegria colherão. Aquele que sai chorando enquanto lança a semente, voltará com cantos de alegria, trazendo os seus feixes.", "Salmos 126:5-6"], // 28/09
  ["Semelhantemente, toda árvore boa dá frutos bons, mas a árvore ruim dá frutos ruins.", "Mateus 7:17"], // 29/09
  ["Mas as que caíram em boa terra são os que, com coração bom e generoso, ouvem a palavra, a retêm e dão fruto, com perseverança.", "Lucas 8:15"], // 30/09
  // OUTUBRO - missão, testemunho
  ["Portanto, vão e façam discípulos de todas as nações, batizando-os em nome do Pai e do Filho e do Espírito Santo, ensinando-os a obedecer a tudo o que eu lhes ordenei. E eu estarei sempre com vocês, até o fim dos tempos.", "Mateus 28:19-20"], // 01/10
  ["E disse-lhes: Vão pelo mundo todo e preguem o evangelho a todas as pessoas.", "Marcos 16:15"], // 02/10
  ["Não me envergonho do evangelho, porque é o poder de Deus para a salvação de todo aquele que crê: primeiro do judeu, depois do grego.", "Romanos 1:16"], // 03/10
  ["Como, pois, invocarão aquele em quem não creram? E como crerão naquele de quem não ouviram falar? E como ouvirão, se não houver quem pregue?", "Romanos 10:14"], // 04/10
  ["Todavia, não me importo, nem considero a minha vida de valor algum para mim mesmo, se tão-somente puder terminar a corrida e completar o ministério que o Senhor Jesus me confiou, de testemunhar do evangelho da graça de Deus.", "Atos 20:24"], // 05/10
  ["Como são belos nos montes os pés daqueles que anunciam boas novas, que proclamam a paz, que trazem boas notícias, que proclamam salvação, que dizem a Sião: O seu Deus reina!", "Isaías 52:7"], // 06/10
  ["Então disse aos seus discípulos: A colheita é grande, mas os trabalhadores são poucos. Peçam, pois, ao Senhor da colheita que envie trabalhadores para a sua colheita.", "Mateus 9:37-38"], // 07/10
  ["Vocês são o sal da terra. Mas se o sal perder o seu sabor, como restaurá-lo? Não servirá para nada, exceto para ser jogado fora e pisado pelos homens.", "Mateus 5:13"], // 08/10
  ["Vocês, porém, são geração eleita, sacerdócio real, nação santa, povo exclusivo de Deus, para anunciar as grandezas daquele que os chamou das trevas para a sua maravilhosa luz.", "1 Pedro 2:9"], // 09/10
  ["Antes, santifiquem Cristo como Senhor em seu coração. Estejam sempre preparados para responder a qualquer pessoa que lhes pedir a razão da esperança que há em vocês.", "1 Pedro 3:15"], // 10/10
  ["Portanto, somos embaixadores de Cristo, como se Deus estivesse fazendo o seu apelo por nosso intermédio. Por amor a Cristo lhes suplicamos: Reconciliem-se com Deus.", "2 Coríntios 5:20"], // 11/10
  ["Sejam sábios no procedimento para com os de fora; aproveitem ao máximo todas as oportunidades. O seu falar seja sempre agradável e temperado com sal, para que saibam como responder a cada um.", "Colossenses 4:5-6"], // 12/10
  ["Vocês não dizem: ‘Daqui a quatro meses haverá a colheita’? Eu lhes digo: Abram os olhos e vejam os campos! Eles estão maduros para a colheita.", "João 4:35"], // 13/10
  ["Novamente Jesus disse: Paz seja com vocês! Assim como o Pai me enviou, eu os envio.", "João 20:21"], // 14/10
  ["Eu lhes digo que, da mesma forma, haverá mais alegria no céu por um pecador que se arrepende do que por noventa e nove justos que não precisam arrepender-se.", "Lucas 15:7"], // 15/10
  ["Eu lhes digo que, da mesma forma, há alegria na presença dos anjos de Deus por um pecador que se arrepende.", "Lucas 15:10"], // 16/10
  ["Aqueles que são sábios reluzirão como o fulgor do céu, e aqueles que conduzem muitos à justiça serão como as estrelas, para todo o sempre.", "Daniel 12:3"], // 17/10
  ["O fruto da retidão é árvore de vida, e aquele que conquista almas é sábio.", "Provérbios 11:30"], // 18/10
  ["Pregue a palavra, esteja preparado a tempo e fora de tempo, repreenda, corrija, exorte com toda a paciência e doutrina.", "2 Timóteo 4:2"], // 19/10
  ["Procure apresentar-se a Deus aprovado, como obreiro que não tem do que se envergonhar e que maneja corretamente a palavra da verdade.", "2 Timóteo 2:15"], // 20/10
  ["Ninguém o despreze pelo fato de você ser jovem, mas seja um exemplo para os fiéis na palavra, no procedimento, no amor, na fé e na pureza.", "1 Timóteo 4:12"], // 21/10
  ["Anunciem a sua glória entre as nações, seus feitos maravilhosos entre todos os povos!", "Salmos 96:3"], // 22/10
  ["QUINTO LIVRO Dêem graças ao Senhor porque ele é bom; o seu amor dura para sempre. Assim o digam os que o Senhor resgatou, os que livrou das mãos do adversário.", "Salmos 107:1-2"], // 23/10
  ["Mas a terra se encherá do conhecimento da glória do Senhor, como as águas enchem o mar.", "Habacuque 2:14"], // 24/10
  ["Levante-se, refulja! Porque chegou a sua luz, e a glória do Senhor raia sobre você.", "Isaías 60:1"], // 25/10
  ["Assim também ocorre com a palavra que sai da minha boca: ela não voltará para mim vazia, mas fará o que desejo e atingirá o propósito para o qual a enviei.", "Isaías 55:11"], // 26/10
  ["Busquem o Senhor enquanto é possível achá-lo; clamem por ele enquanto está perto.", "Isaías 55:6"], // 27/10
  ["Pois os meus pensamentos não são os pensamentos de vocês, nem os seus caminhos são os meus caminhos, declara o Senhor. Assim como os céus são mais altos do que a terra, também os meus caminhos são mais altos do que os seus caminhos, e os meus pensamentos, mais altos do que os seus pensamentos.", "Isaías 55:8-9"], // 28/10
  ["O Senhor lhe apareceu no passado, dizendo: Eu a amei com amor eterno; com amor leal a atrai.", "Jeremias 31:3"], // 29/10
  ["O Senhor, o seu Deus, está em seu meio, poderoso para salvar. Ele se regozijará em você; com o seu amor a renovará, ele se regozijará em você com brados de alegria.", "Sofonias 3:17"], // 30/10
  ["Bendiga o Senhor a minha alma! Não esqueça nenhuma de suas bênçãos! É ele que perdoa todos os seus pecados e cura todas as suas doenças.", "Salmos 103:2-3"], // 31/10
  // NOVEMBRO - gratidão, louvor
  ["Aclamem o Senhor todos os habitantes da terra! Prestem culto ao Senhor com alegria; entrem na sua presença com cânticos alegres.", "Salmos 100:1-2"], // 01/11
  ["Bendiga o Senhor a minha alma! Bendiga o Senhor todo o meu ser!", "Salmos 103:1"], // 02/11
  ["Aleluia! Dêem graças ao Senhor porque ele é bom; o seu amor dura para sempre.", "Salmos 106:1"], // 03/11
  ["Dêem graças ao Senhor, porque ele é bom. O seu amor dura para sempre!", "Salmos 136:1"], // 04/11
  ["Tudo o que tem vida louve o Senhor! Aleluia!", "Salmos 150:6"], // 05/11
  ["Senhor, quero dar-te graças de todo o coração e falar de todas as tuas maravilhas.", "Salmos 9:1"], // 06/11
  ["Tu me farás conhecer a vereda da vida, a alegria plena da tua presença, eterno prazer à tua direita.", "Salmos 16:11"], // 07/11
  ["Sempre tenho o Senhor diante de mim. Com ele à minha direita, não serei abalado.", "Salmos 16:8"], // 08/11
  ["Sejam fortes e corajosos, todos vocês que esperam no Senhor!", "Salmos 31:24"], // 09/11
  ["Eu o instruirei e o ensinarei no caminho que você deve seguir; eu o aconselharei e cuidarei de você.", "Salmos 32:8"], // 10/11
  ["Deleite-se no Senhor, e ele atenderá aos desejos do seu coração.", "Salmos 37:4"], // 11/11
  ["Coloquei toda minha esperança no Senhor; ele se inclinou para mim e ouviu o meu grito de socorro.", "Salmos 40:1"], // 12/11
  ["Pôs um novo cântico na minha boca, um hino de louvor ao nosso Deus. Muitos verão isso e temerão, e confiarão no Senhor.", "Salmos 40:3"], // 13/11
  ["Ó Deus, tu és o meu Deus, eu te busco intensamente; a minha alma tem sede de ti! Todo o meu ser anseia por ti, numa terra seca, exausta e sem água.", "Salmos 63:1"], // 14/11
  ["O teu amor é melhor do que a vida! Por isso os meus lábios te exaltarão.", "Salmos 63:3"], // 15/11
  ["Tu és bondoso e perdoador, Senhor, rico em graça para com todos os que te invocam.", "Salmos 86:5"], // 16/11
  ["Cantarei para sempre o amor do Senhor; com minha boca anunciarei a tua fidelidade por todas as gerações.", "Salmos 89:1"], // 17/11
  ["O Senhor é misericordioso e compassivo, paciente e transbordante de amor.", "Salmos 145:8"], // 18/11
  ["Só ele cura os de coração quebrantado e cuida das suas feridas.", "Salmos 147:3"], // 19/11
  ["Que a paz de Cristo seja o juiz em seu coração, visto que vocês foram chamados para viver em paz, como membros de um só corpo. E sejam agradecidos.", "Colossenses 3:15"], // 20/11
  ["Tudo o que fizerem, seja em palavra ou em ação, façam-no em nome do Senhor Jesus, dando por meio dele graças a Deus Pai.", "Colossenses 3:17"], // 21/11
  ["Falando entre si com salmos, hinos e cânticos espirituais, cantando e louvando de coração ao Senhor, dando graças constantemente a Deus Pai por todas as coisas, em nome de nosso Senhor Jesus Cristo.", "Efésios 5:19-20"], // 22/11
  ["Jesus Cristo é o mesmo, ontem, hoje e para sempre.", "Hebreus 13:8"], // 23/11
  ["Por meio de Jesus, portanto, ofereçamos continuamente a Deus um sacrifício de louvor, que é fruto de lábios que confessam o seu nome.", "Hebreus 13:15"], // 24/11
  ["Rendam graças ao Senhor, pois ele é bom; o seu amor dura para sempre.", "1 Crônicas 16:34"], // 25/11
  ["Mesmo não florescendo a figueira, e não havendo uvas nas videiras, mesmo falhando a safra de azeitonas, não havendo produção de alimento nas lavouras, nem ovelhas no curral nem bois nos estábulos, ainda assim eu exultarei no Senhor e me alegrarei no Deus da minha salvação.", "Habacuque 3:17-18"], // 26/11
  ["E Neemias acrescentou: Podem sair, e comam e bebam do melhor que tiverem, e repartam com os que nada têm preparado. Este dia é consagrado ao nosso Senhor. Não se entristeçam, porque a alegria do Senhor os fortalecerá.", "Neemias 8:10"], // 27/11
  ["Deus é a minha salvação; terei confiança e não temerei. O Senhor, sim, o Senhor é a minha força e o meu cântico; ele é a minha salvação!", "Isaías 12:2"], // 28/11
  ["O próprio Senhor irá à sua frente e estará com você; ele nunca o deixará, nunca o abandonará. Não tenha medo! Não desanime!", "Deuteronômio 31:8"], // 29/11
  ["Que eles dêem graças ao Senhor por seu amor leal e por suas maravilhas em favor dos homens.", "Salmos 107:8"], // 30/11
  // DEZEMBRO - Natal e fim do ano
  ["Por isso o Senhor mesmo lhes dará um sinal: a virgem ficará grávida e dará à luz um filho, e o chamará Emanuel.", "Isaías 7:14"], // 01/12
  ["Mas tu, Belém-Efrata, embora pequena entre os clãs de Judá, de ti virá para mim aquele que será o governante sobre Israel. Suas origens estão no passado distante, em tempos antigos.", "Miquéias 5:2"], // 02/12
  ["As nações virão à sua luz e os reis ao fulgor do seu alvorecer.", "Isaías 60:3"], // 03/12
  ["Pois nada é impossível para Deus.", "Lucas 1:37"], // 04/12
  ["Respondeu Maria: Sou serva do Senhor; que aconteça comigo conforme a tua palavra. Então o anjo a deixou.", "Lucas 1:38"], // 05/12
  ["Então disse Maria: Minha alma engrandece ao Senhor e o meu espírito se alegra em Deus, meu Salvador.", "Lucas 1:46-47"], // 06/12
  ["Por causa das ternas misericórdias de nosso Deus, pelas quais do alto nos visitará o sol nascente, para brilhar sobre aqueles que estão vivendo nas trevas e na sombra da morte, e guiar nossos pés no caminho da paz.", "Lucas 1:78-79"], // 07/12
  ["Ela dará à luz um filho, e você deverá dar-lhe o nome de Jesus, porque ele salvará o seu povo dos seus pecados.", "Mateus 1:21"], // 08/12
  ["A virgem ficará grávida e dará à luz um filho, e lhe chamarão Emanuel, que significa Deus conosco.", "Mateus 1:23"], // 09/12
  ["No princípio era aquele que é a Palavra. Ele estava com Deus, e era Deus.", "João 1:1"], // 10/12
  ["Nele estava a vida, e esta era a luz dos homens. A luz brilha nas trevas, e as trevas não a derrotaram.", "João 1:4-5"], // 11/12
  ["Estava chegando ao mundo a verdadeira luz, que ilumina todos os homens.", "João 1:9"], // 12/12
  ["Todos recebemos da sua plenitude, graça sobre graça.", "João 1:16"], // 13/12
  ["Mas, quando chegou a plenitude do tempo, Deus enviou seu Filho, nascido de mulher, nascido debaixo da Lei, a fim de redimir os que estavam sob a Lei, para que recebêssemos a adoção de filhos.", "Gálatas 4:4-5"], // 14/12
  ["Porque a graça de Deus se manifestou salvadora a todos os homens.", "Tito 2:11"], // 15/12
  ["Foi assim que Deus manifestou o seu amor entre nós: enviou o seu Filho Unigênito ao mundo, para que pudéssemos viver por meio dele.", "1 João 4:9"], // 16/12
  ["Maria, porém, guardava todas essas coisas e sobre elas refletia em seu coração.", "Lucas 2:19"], // 17/12
  ["Pois os meus olhos já viram a tua salvação, que preparaste à vista de todos os povos: luz para revelação aos gentios e para a glória de Israel, teu povo.", "Lucas 2:30-32"], // 18/12
  ["Quando tornaram a ver a estrela, encheram-se de júbilo. Ao entrarem na casa, viram o menino com Maria, sua mãe, e, prostrando-se, o adoraram. Então abriram os seus tesouros e lhe deram presentes: ouro, incenso e mirra.", "Mateus 2:10-11"], // 19/12
  ["Por isso Deus o exaltou à mais alta posição e lhe deu o nome que está acima de todo nome, para que ao nome de Jesus se dobre todo joelho, nos céus, na terra e debaixo da terra, e toda língua confesse que Jesus Cristo é o Senhor, para a glória de Deus Pai.", "Filipenses 2:9-11"], // 20/12
  ["Aquele que dá testemunho destas coisas diz: Sim, venho em breve! Amém. Vem, Senhor Jesus!", "Apocalipse 22:20"], // 21/12
  ["Graças a Deus por seu dom indescritível!", "2 Coríntios 9:15"], // 22/12
  ["Porque um menino nos nasceu, um filho nos foi dado, e o governo está sobre os seus ombros. E ele será chamado Maravilhoso Conselheiro, Deus Poderoso, Pai Eterno, Príncipe da Paz.", "Isaías 9:6"], // 23/12
  ["Aquele que é a Palavra tornou-se carne e viveu entre nós. Vimos a sua glória, glória como do Unigênito vindo do Pai, cheio de graça e de verdade.", "João 1:14"], // 24/12
  ["Mas o anjo lhes disse: Não tenham medo. Estou lhes trazendo boas novas de grande alegria, que são para todo o povo: Hoje, na cidade de Davi, lhes nasceu o Salvador, que é Cristo, o Senhor.", "Lucas 2:10-11"], // 25/12
  ["Glória a Deus nas alturas, e paz na terra aos homens aos quais ele concede o seu favor.", "Lucas 2:14"], // 26/12
  ["Alegrem-se sempre no Senhor. Novamente direi: Alegrem-se!", "Filipenses 4:4"], // 27/12
  ["Coroas o ano com a tua bondade, e por onde passas emana fartura.", "Salmos 65:11"], // 28/12
  ["QUARTO LIVRO Senhor, tu és o nosso refúgio, sempre, de geração em geração. Antes de nascerem os montes e de criares a terra e o mundo, de eternidade a eternidade tu és Deus.", "Salmos 90:1-2"], // 29/12
  ["Então Samuel pegou uma pedra e a ergueu entre Mispá e Sem; e deu-lhe o nome de Ebenézer, dizendo: Até aqui o Senhor nos ajudou.", "1 Samuel 7:12"], // 30/12
  ["O Senhor te abençoe e te guarde; o Senhor faça resplandecer o seu rosto sobre ti e te conceda graça; o Senhor volte para ti o seu rosto e te dê paz.", "Números 6:24-26"] // 31/12
];

(function () {
  const caixa = document.getElementById('versiculo');
  if (!caixa) return;
  const escV = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const d = new Date();
  const diaTxt = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  // Posição no calendário contando 29/02 (ano 2000 é bissexto): 01/01 = 0 … 31/12 = 365.
  const diaDoAno = Math.round((Date.UTC(2000, d.getMonth(), d.getDate()) - Date.UTC(2000, 0, 1)) / 86400000);

  let atual = null, daIgreja = false, leitura = '';
  const rotulo = (v) => (v.semana ? 'Versículo da semana' : 'Versículo do dia');
  function mostrar(v) {
    atual = v;
    const msg = `"${v.texto}" (${v.referencia}${v.versao ? ', ' + v.versao : ''})\n\n📖 ${rotulo(v)} · Ministério Cristão Somos Um\nResgatando Vidas ❤️ · instagram.com/mcsomosum`;
    caixa.innerHTML = `<div class="card versiculo">
      <div class="vs-rotulo">📖 ${rotulo(v)}</div>
      ${v.semana ? '<div class="vs-sub">Escolhido para a nossa igreja nesta semana</div>' : ''}
      <blockquote class="vs-texto">${escV(v.texto)}</blockquote>
      <div class="vs-ref">${escV(v.referencia)}${v.versao ? ' <span>· ' + escV(v.versao) + '</span>' : ''}</div>
      <div class="vs-acoes">
        <button type="button" class="vs-zap vs-img">📲 Enviar imagem no WhatsApp</button>
        <a class="vs-zap vs-txt" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Só o texto</a>
      </div>
      ${leitura ? `<a class="vs-leitura" href="#bloco-leitura">📖 ${window.leituraAnoAtiva ? 'Plano de 365 capítulos' : 'Sua leitura de hoje'}: <b>${escV(leitura)}</b> →</a>` : ''}
    </div>`;
    caixa.querySelector('.vs-img').onclick = (e) => enviarImagem(v, msg, e.currentTarget);
  }

  // ---------- Imagem do versículo com a logo da Somos Um (para o WhatsApp) ----------
  const LOGO = new Image(); LOGO.src = 'img/logo-somos-um.png';
  const carregou = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = () => r(); }));
  function quebrar(ctx, t, larg) {
    const linhas = []; let cur = '';
    String(t).split(/\s+/).forEach((w) => { const tt = (cur + ' ' + w).trim(); if (ctx.measureText(tt).width <= larg || !cur) cur = tt; else { linhas.push(cur); cur = w; } });
    if (cur) linhas.push(cur);
    return linhas;
  }
  async function desenhar(v) {
    const W = 1080, H = 1350, SERIF = "'Fraunces', Georgia, 'Times New Roman', serif", SANS = "'Instrument Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    try { await Promise.all([document.fonts.load(`italic 500 60px Fraunces`), document.fonts.load(`700 30px 'Instrument Sans'`)]); } catch (e) { /* usa a fonte do aparelho */ }
    await carregou(LOGO);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    // papel
    const novo = typeof anoNovoVisual === 'function' && anoNovoVisual(); // cores de 2027 (tema-2027.css)
    ctx.fillStyle = novo ? '#F4F3F2' : '#F4ECDD'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = novo ? '#FFFFFF' : '#FFFBF3'; ctx.strokeStyle = novo ? '#E2DEDC' : '#E6DAC4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(60, 60, W - 120, H - 120, 44) : ctx.rect(60, 60, W - 120, H - 120); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    // rótulo + data
    ctx.fillStyle = novo ? '#CE0A0E' : '#1F4D3A'; ctx.font = `700 30px ${SANS}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '7px';
    ctx.fillText(rotulo(v).toUpperCase(), W / 2, 175);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    const hj = new Date();
    ctx.fillStyle = '#6E615A'; ctx.font = `500 28px ${SANS}`;
    ctx.fillText(hj.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 222);
    // fruto vermelho com filetes
    ctx.fillStyle = '#E6DAC4'; ctx.fillRect(W / 2 - 110, 262, 80, 2); ctx.fillRect(W / 2 + 30, 262, 80, 2);
    ctx.fillStyle = '#CE0A0E'; ctx.beginPath(); ctx.arc(W / 2, 263, 8, 0, Math.PI * 2); ctx.fill();
    // texto: diminui a letra até caber
    const topo = 330, base = 1000, larg = W - 260;
    let tam = 66, linhas;
    for (; tam >= 30; tam -= 2) { ctx.font = `italic 500 ${tam}px ${SERIF}`; linhas = quebrar(ctx, v.texto, larg); if (linhas.length * tam * 1.38 <= base - topo - 90) break; }
    const alt = linhas.length * tam * 1.38;
    let y = topo + (base - topo - 90 - alt) / 2 + tam;
    ctx.fillStyle = '#2A1418'; ctx.font = `italic 500 ${tam}px ${SERIF}`;
    linhas.forEach((l) => { ctx.fillText(l, W / 2, y); y += tam * 1.38; });
    ctx.fillStyle = '#CE0A0E'; ctx.font = `700 40px ${SANS}`;
    ctx.fillText(v.referencia + (v.versao ? ' · ' + v.versao : ''), W / 2, y + 40);
    // logo + Instagram
    ctx.fillStyle = '#E6DAC4'; ctx.fillRect(160, 1040, W - 320, 2);
    if (LOGO.naturalWidth) { const lh = 150, lw = lh * LOGO.naturalWidth / LOGO.naturalHeight; ctx.drawImage(LOGO, (W - lw) / 2, 1075, lw, lh); }
    ctx.fillStyle = '#6E615A'; ctx.font = `600 26px ${SANS}`; ctx.fillText('@mcsomosum', W / 2, 1262);
    return new Promise((r) => cv.toBlob((b) => r(new File([b], 'versiculo-do-dia.png', { type: 'image/png' })), 'image/png'));
  }
  async function enviarImagem(v, msg, btn) {
    const txt = btn.textContent; btn.disabled = true; btn.textContent = 'Preparando a imagem…';
    try {
      const f = await desenhar(v);
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f], text: msg }).then(() => minhaUso('versiculo'), () => {}); // cancelou: não conta
      } else { // computador sem compartilhar: baixa a imagem para anexar no WhatsApp
        const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); minhaUso('versiculo');
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        alert('A imagem foi baixada. Abra o WhatsApp e anexe a imagem "versiculo-do-dia".');
      }
    } finally { btn.disabled = false; btn.textContent = txt; }
  }
  window.versiculoImagem = desenhar; // usado só para gerar prévias
  const reserva = () => { const [texto, referencia] = VERSICULOS_RESERVA[diaDoAno % VERSICULOS_RESERVA.length]; return { texto, referencia, versao: 'NVI' }; };

  // Versículo da semana publicado pela igreja: ganha do versículo da internet.
  window.versiculoDaIgreja = (x) => {
    if (!x || !x.texto || !x.referencia) return;
    daIgreja = true;
    mostrar({ texto: x.texto, referencia: x.referencia, versao: x.versao || 'NVI', semana: true });
  };
  // Leitura FRUTIFICAR da pessoa (ideias.js): aparece como atalho no fim do cartão.
  window.versiculoLeitura = (cap) => { leitura = cap || ''; if (atual) mostrar(atual); };

  // Já buscou hoje neste aparelho? Mostra na hora, sem esperar a internet.
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem('versiculo_dia') || 'null'); } catch (e) { /* sem localStorage */ }
  if (guardado && guardado.dia === diaTxt && guardado.v) { mostrar(guardado.v); return; }

  caixa.innerHTML = '<div class="card versiculo"><div class="vs-rotulo">📖 Versículo do dia</div><span class="vazio">Carregando…</span></div>';
  const ctrl = 'AbortController' in window ? new AbortController() : null;
  const tempo = setTimeout(() => ctrl && ctrl.abort(), 6000);
  fetch('/api/versiculo', ctrl ? { signal: ctrl.signal } : {})
    .then((r) => (r.ok ? r.json() : null))
    .then((v) => {
      if (daIgreja) return;
      if (!v || !v.texto || !v.referencia || v.texto.length > 900) { mostrar(reserva()); return; }
      v = { texto: v.texto, referencia: v.referencia, versao: v.versao || '' };
      mostrar(v);
      try { localStorage.setItem('versiculo_dia', JSON.stringify({ dia: diaTxt, v })); } catch (e) { /* ok */ }
    })
    .catch(() => { if (!daIgreja) mostrar(reserva()); })
    .finally(() => clearTimeout(tempo));
})();
