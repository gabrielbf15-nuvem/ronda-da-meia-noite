import type { Campanha, Evento, LocalId } from '../tipos'
import { agendar, ameaca, atr, batalha, bicho, carta, conf, d, dizendo, item, marca, op, pista, rec, rep, semBriga, tempo, tomas, trauma } from './atalhos'

/*
 * Missões secundárias: uma por parada do caminho, com três cenas curtas. A pessoa chama quando a Ronda abre
 * o mapa para partir, e recusar é sempre uma opção. O último passo deixa escolher a recompensa.
 *
 * A marca `bem:` ou `mal:` guarda como acabou. Ela decide quem aparece na subida do Jarau e o que se conta no final.
 * Uma cena que vem depois de batalha precisa fazer sentido também quando a Ronda perdeu.
 */
const bem = (missao: MissaoId) => marca(`bem:${missao}`)
const mal = (missao: MissaoId) => marca(`mal:${missao}`)
const zulmira = dizendo('Dona Zulmira', 'zulmira')
const valerio = dizendo('Sargento Valério', 'valerio')
const nico = dizendo('Nico', 'nico')
const honorio = dizendo('Padre Honório', 'honorio')
const soldado = dizendo('Soldado imperial', 'soldado')
const eulalia = (texto: string) => ({ quem: 'Eulália, a coveira', texto })

type MissaoId = 'posteiro' | 'zulmira' | 'valerio' | 'nico' | 'honorio' | 'tregua' | 'eulalia' | 'lavadeiras'

/** A primeira cena da missão de cada lugar. */
export const SECUNDARIAS: Partial<Record<LocalId, string>> = {
  estancia: 'cachorroNoPortao', vila: 'filhaDaZulmira', acampamentoFarroupilha: 'cartasDosMortos', mata: 'irmaoDoNico',
  igreja: 'badaloPerdido', campoDeBatalha: 'treguaDeUmaNoite', cemiterio: 'covaAMais', passoDoRio: 'lavadeirasDaNoite',
}

const nomeDoCachorro = agendar('nomeDoCachorro', 0)

const cenas: Evento[] = [
  // -------------------------------------------------------------- estância
  { id: 'cachorroNoPortao', titulo: 'O Cachorro no Portão', tipo: 'secundaria',
    texto: 'Na hora de partir, há um cachorro sentado no portão da estância. É um ovelheiro de pelo comprido, com o focinho sujo de cinza. Ele não late. Olha para vocês, anda dez passos para o campo e volta a sentar.',
    fala: tomas('— Esse aí está de serviço. Quer mostrar alguma coisa.'),
    escolhas: [
      op('seguirCachorro', 'Seguir o cachorro', 'narrativa', 'incomum', 'paw',
        ['Pode levar o dia', 'Ele sabe para onde vai'], [
          d(1, 'Ele vai na frente, sem correr, e a cada coxilha confere se vocês ainda vêm. Lá adiante, uma fila de salsos marca uma sanga.', [tempo(1), agendar('oPosteiro', 0)]),
        ]),
      op('darCharque', 'Dar um pedaço de charque', 'sobrevivencia', 'comum', 'meat',
        ['Custa 1 de comida', 'Pode levar o dia'], [
          d(1, 'Ele come metade. A outra metade leva na boca, campo afora. Tem alguém esperando.', [rec('comida', -1), conf(3), agendar('oPosteiro', 0)]),
        ], { tipo: 'recurso', recurso: 'comida', minimo: 1 }),
      op('deixarCachorro', 'Pegar a estrada', 'destino', 'comum', 'footprint',
        ['Não perde tempo', 'Ele vai continuar ali'], [
          d(1, 'Vocês montam. Ele fica no portão, cada vez menor. Quando a estrada faz a curva, ainda está sentado.', [agendar('cachorroVoltou', 1)]),
        ]),
    ] },
  { id: 'oPosteiro', titulo: 'O Posteiro', tipo: 'secundaria', hora: 17,
    texto: 'É longe. Vocês só chegam num fim de tarde. Na sanga há um velho, com a perna presa debaixo do cavalo morto. É Anselmo, posteiro da estância. Ele coça o cachorro e olha o sol baixo.',
    fala: { quem: 'Anselmo', texto: '— Faz dois dias que ele traz gente até aqui. Os outros que vieram já não estavam vivos. E voltam quando escurece.' },
    escolhas: [
      op('puxarCavalo', 'Tirar o cavalo de cima', 'sobrevivencia', 'incomum', 'rope-coil',
        ['Cansa a Ronda', 'Pode escurecer antes'], [
          d(3, 'Corda, ombro e um palavrão por palmo. A perna sai torta, mas sai. Quando a noite cai, a sanga já ficou longe.', [atr('todos', 'energia', -12), rep('povo', 8), bem('posteiro'), nomeDoCachorro], { com: ['domador', 2] }),
          d(2, 'O cavalo sai. O sol também. Na beira da sanga, uns vultos se levantam da água, um por um.', [atr('todos', 'energia', -8), rep('povo', 8), bem('posteiro'), nomeDoCachorro, batalha('mortosDaSanga')]),
        ]),
      op('esperarOsOutros', 'Esperar os que voltam', 'combate', 'incomum', 'campfire',
        ['Batalha certa', 'Anselmo guarda uma prata para isso'], [
          d(1, 'Vocês acendem um fogo e formam em volta do velho. O cachorro escolhe o lugar dele na linha, sem ninguém mandar.', [rec('prata', 1), conf(4), bem('posteiro'), nomeDoCachorro, batalha('mortosDaSanga')]),
        ]),
      op('soOCachorro', 'Levar só o cachorro', 'destino', 'amaldicoada', 'run',
        ['Sai antes de escurecer', 'O velho fica'], [
          d(1, '— Leva — diz o velho. — Ele ainda tem serviço pela frente. O cachorro só vem depois que Anselmo manda, e anda a tarde toda olhando para trás.', [conf(-8), rep('povo', -6), mal('posteiro'), nomeDoCachorro]),
        ]),
    ] },
  { id: 'cachorroVoltou', titulo: 'O Cachorro da Estância', tipo: 'secundaria',
    texto: 'O cachorro da estância está deitado no meio da estrada. Veio atrás de vocês a noite inteira. Na boca, traz um chapéu de posteiro. O dono do chapéu não vem.',
    escolhas: [
      op('acolherCachorro', 'Abrir um lugar no fogo', 'narrativa', 'incomum', 'campfire',
        ['Ele fica com a Ronda'], [
          d(1, 'Ele larga o chapéu do lado da fogueira, dá três voltas e deita em cima. Ninguém tem coragem de pedir o lugar.', [mal('posteiro'), nomeDoCachorro]),
        ]),
      op('enterrarChapeu', 'Enterrar o chapéu', 'narrativa', 'rara', 'spade',
        ['Consome tempo', 'Alguém merecia ao menos isso'], [
          d(1, 'Uma cova pequena, para um chapéu. O cachorro espera a última pá de terra. Depois se levanta e vem.', [tempo(1), atr('todos', 'corrupcao', -3), mal('posteiro'), nomeDoCachorro]),
        ]),
      op('espantarCachorro', 'Mandar embora', 'destino', 'amaldicoada', 'stone-pile',
        ['Uma boca a menos', 'Ele não entende'], [
          d(1, 'Ele recebe a pedra sem ganir e some no capim. De noite, vocês escutam patas em volta do acampamento. Estão montando guarda.', [conf(-6), atr('todos', 'sanidade', -4), mal('posteiro')]),
        ]),
    ] },
  { id: 'nomeDoCachorro', titulo: 'O Nome do Cachorro', tipo: 'secundaria',
    texto: 'O ovelheiro deita ao lado da fogueira da Ronda como quem sempre deitou ali. O velho posteiro nunca lhe deu nome: chamava de cachorro, e bastava. Agora são muitos chamando, e alguém precisa decidir.',
    fala: tomas('— Bicho com nome não vai embora. Escolhe direito.'),
    escolhas: [
      op('chamarCampeiro', 'Campeiro', 'narrativa', 'rara', 'sitting-dog',
        ['Nome de quem trabalha', 'Ele acompanha a Ronda'], [
          d(1, 'Campeiro levanta uma orelha, depois a outra. Na mesma hora sai para conferir os cavalos, um por um.', [bicho('ovelheiro', 'Campeiro'), carta('latidoNoEscuro'), atr('todos', 'coragem', 8)]),
        ]),
      op('chamarSereno', 'Sereno', 'narrativa', 'rara', 'night-sky',
        ['Nome de quem passa a noite fora', 'Ele acompanha a Ronda'], [
          d(1, 'Sereno suspira e apoia o focinho na tua bota. Pela primeira vez em dias, o escuro em volta parece só escuro.', [bicho('ovelheiro', 'Sereno'), carta('latidoNoEscuro'), atr('todos', 'sanidade', 8)]),
        ]),
      op('chamarGuaipeca', 'Guaipeca', 'narrativa', 'rara', 'paw',
        ['Nome de quem não tem raça nem vergonha', 'Ele acompanha a Ronda'], [
          d(1, 'A Ronda ri. Guaipeca também parece rir, com a língua de fora e um pedaço do charque de alguém entre os dentes.', [bicho('ovelheiro', 'Guaipeca'), carta('latidoNoEscuro'), conf(5)]),
        ]),
    ] },

  // -------------------------------------------------------------- vila
  { id: 'filhaDaZulmira', titulo: 'O Prato na Mesa', tipo: 'secundaria',
    texto: 'Dona Zulmira pregou todas as portas da vila, menos uma: a da própria casa. Lá dentro há um prato posto, uma cama arrumada e um vestido de moça no cabide. Ela espera vocês encilharem para falar.',
    fala: zulmira('— A minha Ana ouviu a mãe chamar e saiu. Só que a mãe dela sou eu, e eu estava dormindo.'),
    escolhas: [
      op('procurarAna', 'Seguir o rastro de Ana', 'estrategia', 'comum', 'footprint',
        ['Consome tempo', 'O rastro ainda está fresco'], [
          d(1, 'Os pés descalços atravessam a horta, pulam a cerca e entram num capão de mato onde nenhum galho se mexe.', [tempo(2), agendar('duasAnas', 0)]),
        ]),
      op('vozDaMae', 'Chamar com a voz da mãe', 'sobrenatural', 'incomum', 'ghost',
        ['Mais rápido', 'Alguém vai responder'], [
          d(1, 'Zulmira chama do portão, como chamava para a janta. Do capão, a voz da filha responde na mesma hora. Depressa demais.', [atr('todos', 'sanidade', -4), agendar('duasAnas', 0)]),
        ]),
      op('dizerQueNaoVolta', 'Dizer que ela não volta', 'destino', 'amaldicoada', 'talk',
        ['Não procura ninguém', 'Pode não ser verdade'], [
          d(1, 'Zulmira escuta até o fim. Depois vai à mesa, vira o prato de boca para baixo e agradece a franqueza. A porta continua sem prego.', [conf(-4), mal('zulmira')]),
        ]),
    ] },
  { id: 'duasAnas', titulo: 'Duas Anas', tipo: 'secundaria',
    texto: 'No meio do capão há duas moças de mãos dadas. O mesmo rosto, o mesmo susto, o mesmo vestido rasgado no mesmo lugar. — É ela que imita! — dizem as duas, ao mesmo tempo.',
    escolhas: [
      op('perguntarDaJanta', 'Perguntar do prato', 'narrativa', 'rara', 'conversation',
        ['Só a filha sabe a resposta', 'Pode não bastar'], [
          d(3, '— O que a tua mãe botou na mesa? Uma diz feijão, sem piscar. A outra começa a chorar: — Ela nunca tira o meu prato. A primeira sorri com dentes demais e sobe numa árvore sem usar as mãos.', [atr('todos', 'sanidade', -3), bem('zulmira'), agendar('anaNoPortao', 0)], { com: ['benzedeira', 2] }),
          d(2, 'As duas acertam a resposta. Só que uma continua sorrindo depois que a conversa acaba.', [bem('zulmira'), agendar('anaNoPortao', 0), batalha('outraAna')]),
        ]),
      op('soltarAsMaos', 'Separar as duas', 'combate', 'incomum', 'bowie-knife',
        ['Batalha certa', 'Acaba com a dúvida'], [
          d(1, 'No instante em que as mãos se soltam, uma delas esquece como é que gente fica em pé.', [bem('zulmira'), agendar('anaNoPortao', 0), batalha('outraAna')]),
        ]),
      op('levarAsDuas', 'Levar as duas para casa', 'destino', 'amaldicoada', 'crossroad',
        ['Ninguém precisa escolher', 'Uma delas não é gente'], [
          d(1, 'Zulmira olha uma, olha a outra e põe mais um prato na mesa. — Filha é quem volta — ela diz. Da estrada, vocês ouvem três vozes cantando na cozinha. Duas são iguais.', [ameaca(5), conf(-4), rec('comida', 4), mal('zulmira')]),
        ]),
    ] },
  { id: 'anaNoPortao', titulo: 'Quem Bate no Portão', tipo: 'secundaria',
    texto: 'Ana atravessa a vila embrulhada no poncho de um de vocês. Zulmira não corre. Vai até o portão, segura o rosto da filha com as duas mãos e confere, com calma, se é ela.',
    fala: zulmira('— Mãe sabe. Mas mãe confere. Agora me digam o que eu devo a vocês.'),
    escolhas: [
      op('aceitarOLampiao', 'Aceitar o lampião', 'equipamento', 'epica', 'old-lantern',
        ['Ganha o Lampião da Zulmira', 'Quem o leva sente menos medo'], [
          d(1, '— Esse aqui ficou aceso na janela todas as noites. Já fez o que tinha que fazer por mim.', [item('lampiaoDaZulmira'), rep('povo', 8)]),
        ]),
      op('despregarPortas', 'Despregar as portas', 'narrativa', 'rara', 'wooden-door',
        ['Consome tempo', 'A vila volta a confiar', 'A ameaça diminui'], [
          d(1, 'Prego por prego, casa por casa. No fim da rua, alguém experimenta deixar a janela aberta.', [tempo(2), rep('povo', 20), ameaca(-6)]),
        ]),
      op('jantarComElas', 'Ficar para a janta', 'sobrevivencia', 'incomum', 'camp-cooking-pot',
        ['Cura a Ronda', 'Consome tempo'], [
          d(1, 'O prato de Ana está cheio. Os de vocês também. Por duas horas, ninguém olha para a porta.', [tempo(3), rep('povo', 8), atr('todos', 'vitalidade', 30), atr('todos', 'energia', 20), atr('todos', 'sanidade', 8)]),
        ]),
    ] },

  // -------------------------------------------------------------- acampamento farroupilha
  { id: 'cartasDosMortos', titulo: 'As Cartas dos Mortos', tipo: 'secundaria',
    // Quem vendeu o acampamento aos imperiais não encontra mais o sargento.
    se: [{ tipo: 'marca', marca: 'traiuFarrapos', ausente: true }],
    texto: 'O sargento Valério abre um saco de couro em cima do tambor. São dezoito cartas, escritas na véspera da batalha por quem não sabia que era véspera. Nenhuma foi entregue.',
    fala: valerio('— Os nomes eu chamo todo dia. Mas carta não se entrega gritando.'),
    escolhas: [
      op('levarCartas', 'Levar as cartas', 'narrativa', 'rara', 'envelope',
        ['Ganha o sabre do sargento', 'Uma promessa a cumprir na estrada'], [
          d(1, 'Valério paga adiantado, com o próprio sabre. — Eu só ia usar isso para me despedir — ele diz. E não explica.', [item('sabreDoValerio'), marca('levaCartas'), agendar('casaDeBarro', 1), agendar('cartaSemDono', 0)]),
        ]),
      op('lerAntes', 'Ler antes de levar', 'estrategia', 'incomum', 'open-book',
        ['Revela uma pista', 'Custa sanidade'], [
          d(1, 'Dezessete falam de saudade, de milho e de filho. Todas acabam do mesmo jeito: "O general disse que amanhã chega a ordem."', [pista('general'), atr('todos', 'sanidade', -5), marca('levaCartas'), agendar('casaDeBarro', 1), agendar('cartaSemDono', 0)]),
        ]),
      op('queimarCartas', 'Queimar com honras', 'destino', 'amaldicoada', 'burning-embers',
        ['Encerra o assunto', 'Ninguém vai receber nada'], [
          d(1, 'Valério bate continência até o papel virar cinza. À noite, dezoito vozes debaixo da terra perguntam se chegou resposta.', [rep('farroupilhas', 5), atr('todos', 'sanidade', -6), mal('valerio')]),
        ]),
    ] },
  { id: 'cartaSemDono', titulo: 'A Décima Oitava Carta', tipo: 'secundaria',
    texto: 'Uma das cartas é mais velha que as outras. O papel é de 1828, e ninguém quebrou o lacre. No lugar do nome, alguém escreveu: "Ao que leva a ordem".',
    fala: tomas('— Essa veio parar no saco errado. Me dá.'),
    escolhas: [
      op('darATomas', 'Entregar a Tomás', 'narrativa', 'comum', 'shaking-hands',
        ['A Ronda confia mais em ti', 'Tu ficas sem saber'], [
          d(1, 'Tomás guarda a carta no poncho sem abrir. — Tem coisa que a gente já sabe de cor — ele diz.', [conf(8)]),
        ]),
      op('quebrarLacre', 'Quebrar o lacre', 'destino', 'epica', 'envelope',
        ['Desobedece a Tomás', 'Revela uma pista dele'], [
          d(1, '"Se ainda estás com medo, lembra que eles também estão. Vai." Não há assinatura. Tomás não pergunta o que dizia. Só monta e vai na frente.', [pista('tomas'), conf(-4)]),
        ]),
      op('guardarCarta', 'Guardar no saco', 'estrategia', 'incomum', 'knapsack',
        ['Ganha a Carta Extraviada', 'Decide isso depois'], [
          d(1, 'Tu dizes que vai com as outras. Tomás olha para o saco por tempo demais.', [carta('cartaExtraviada'), conf(-2)]),
        ]),
    ] },
  { id: 'casaDeBarro', titulo: 'A Casa da Primeira Carta', tipo: 'secundaria',
    texto: 'A primeira carta é para uma casa de barro na beira da estrada. A mulher seca as mãos antes de pegar o papel, vira de um lado, vira do outro e devolve.',
    fala: { quem: 'A viúva', texto: '— Eu não sei ler. Lê tu. Devagar.' },
    escolhas: [
      op('lerComoEsta', 'Ler como está escrito', 'narrativa', 'rara', 'open-book',
        ['Ganha uma carta rara', 'Vai doer nos dois'], [
          d(1, 'Ele pedia desculpa por ter ido. Ela escuta de pé. No fim, pede que tu leias de novo só a parte em que ele fala do cheiro do pão.', [carta('cartaDaViuva'), rep('povo', 10), atr('todos', 'sanidade', 5), bem('valerio')]),
        ]),
      op('inventarFim', 'Inventar um final melhor', 'narrativa', 'incomum', 'talk',
        ['Pode consolar', 'Ela conhecia o marido'], [
          d(2, 'Na tua versão, ele volta na primavera. Ela sorri e dobra o papel. — Ele nunca escreveu bonito assim. Mas obrigada.', [carta('historiaDeGalpao'), rep('povo', 12), atr('todos', 'coragem', 6), bem('valerio')], { com: ['payador', 3] }),
          d(1, 'Ela escuta com a cabeça inclinada. — Agora lê o que está escrito — ela diz. E tu lês.', [carta('cartaDaViuva'), rep('povo', 6), atr('todos', 'sanidade', -4), bem('valerio')]),
        ]),
      op('largarNaPorta', 'Deixar tudo com ela', 'destino', 'amaldicoada', 'run',
        ['Um saco a menos na mala', 'Ela que se arranje'], [
          d(1, 'Ela fica na porta com o saco nos braços, procurando o nome dele num papel que não sabe ler. Vocês não olham para trás.', [conf(-7), rep('povo', -5), mal('valerio')]),
        ]),
    ] },

  // -------------------------------------------------------------- mata
  { id: 'irmaoDoNico', titulo: 'O Irmão do Nico', tipo: 'secundaria',
    texto: 'Um guri de roupa rasgada espera na saída da mata, com um assobio de taquara pendurado no pescoço. Pelo jeito das pegadas, ele já andou até ali e voltou muitas vezes.',
    fala: nico('— Meu irmão entrou aí faz três dias. Toda noite ele me chama. Só que me chama de Nicolau, e ele nunca me chamou de Nicolau.'),
    escolhas: [
      op('entrarComNico', 'Entrar com Nico', 'narrativa', 'rara', 'whistle',
        ['Ele conhece o assobio do irmão', 'Põe o guri em perigo'], [
          d(1, 'Nico vai no meio da fila, segurando a cola do último cavalo. A cada cem passos, assobia três notas e espera.', [marca('nicoNaMata'), agendar('clareiraDasCorujas', 0)]),
        ]),
      op('entrarSemNico', 'Entrar sem ele', 'estrategia', 'comum', 'footprint',
        ['O guri fica em segurança', 'Consome mais tempo'], [
          d(1, 'Nico fica no fogo, emburrado, de vigia. Vocês seguem um rastro de botas que anda em círculos cada vez menores.', [tempo(2), agendar('clareiraDasCorujas', 0)]),
        ]),
      op('mandarNicoEmbora', 'Mandar Nico para casa', 'destino', 'amaldicoada', 'house',
        ['Não perde tempo', 'Ele disse que ia'], [
          d(1, 'Nico diz que vai. Vocês já estão longe quando escutam, lá dentro da mata, dois assobios em vez de um.', [atr('todos', 'sanidade', -7), mal('nico')]),
        ]),
    ] },
  { id: 'clareiraDasCorujas', titulo: 'A Clareira das Corujas', tipo: 'secundaria',
    texto: 'Numa clareira, um rapaz está sentado de costas, assobiando sempre as mesmas três notas. Nos galhos em volta, dezenas de corujas mexem o bico no mesmo compasso.',
    escolhas: [
      op('quartaNota', 'Deixar Nico responder', 'narrativa', 'epica', 'whistle',
        ['Evita a batalha', 'Tem uma nota que só os dois sabem'], [
          d(1, 'Nico faz as três notas e mais uma. O rapaz para na mesma hora e procura de onde veio. As corujas continuam mais um pouco, sem saber que erraram.', [bem('nico'), agendar('assobioDeTaquara', 0)]),
        ], { tipo: 'marca', marca: 'nicoNaMata' }),
      op('buscarNoBraco', 'Buscar o rapaz no braço', 'combate', 'comum', 'three-friends',
        ['Batalha certa', 'Sem conversa com coruja'], [
          d(1, 'Alguém põe a mão no ombro dele. As corujas descem todas juntas, e a maior delas já não é coruja quando chega ao chão.', [bem('nico'), agendar('assobioDeTaquara', 0), batalha('bruxaDaMata')]),
        ]),
      op('ceraNosOuvidos', 'Tapar os ouvidos com cera', 'estrategia', 'incomum', 'human-ear',
        ['Pode evitar a batalha', 'Consome tempo'], [
          d(3, 'Sem o assobio, a mata é só mata. Vocês levam o rapaz pela mão, e ele anda como quem dorme.', [tempo(2), bem('nico'), agendar('assobioDeTaquara', 0)], { com: ['rastreador', 2] }),
          d(2, 'A cera derrete antes da clareira. O assobio entra, e com ele entra alguém.', [atr('todos', 'sanidade', -5), bem('nico'), agendar('assobioDeTaquara', 0), batalha('bruxaDaMata')]),
        ]),
      op('recuarDaClareira', 'Recuar sem fazer barulho', 'destino', 'amaldicoada', 'run',
        ['Ninguém se machuca', 'Nico vai perguntar'], [
          d(1, 'O rapaz vira o rosto. Ainda é um rosto. Vocês recuam sem dar as costas. Nico não pergunta nada, e isso é pior do que se perguntasse.', [conf(-8), atr('todos', 'coragem', -6), mal('nico')]),
        ]),
    ] },
  { id: 'assobioDeTaquara', titulo: 'O Assobio de Taquara', tipo: 'secundaria',
    texto: 'O rapaz se chama Tião e acorda pedindo água. Nico conta a ele os três dias como se fossem trinta. No fim, tira o assobio do pescoço e estende para vocês.',
    fala: nico('— É para quando vocês é que se perderem.'),
    escolhas: [
      op('aceitarAssobio', 'Aceitar o assobio', 'narrativa', 'epica', 'whistle',
        ['Ganha o Assobio do Nico', 'Uma carta de batalha rara'], [
          d(1, 'Nico ensina as quatro notas e faz vocês repetirem até sair certo. A última ele cobre com a mão, para a mata não ouvir.', [carta('assobioDoNico')]),
        ]),
      op('levarOsIrmaos', 'Levar os dois até a vila', 'sobrevivencia', 'incomum', 'footprint',
        ['Consome tempo', 'O povo fica sabendo'], [
          d(1, 'Nico dorme em cima do cavalo antes da primeira légua. Na vila, uma tia que ele jurava não ter sai correndo de avental.', [tempo(4), rep('povo', 20), conf(6), atr('todos', 'sanidade', 6)]),
        ]),
      op('perguntarATiao', 'Perguntar o que ele viu', 'estrategia', 'rara', 'conversation',
        ['Revela uma pista do General', 'Tião preferia esquecer'], [
          d(1, '— Tinha um oficial morto ensinando as árvores a marchar — diz Tião. — Ele foi muito gentil. Disse que qualquer dia chegava a ordem e todo mundo ia para casa.', [pista('general'), ameaca(-4)]),
        ]),
    ] },

  // -------------------------------------------------------------- igreja
  { id: 'badaloPerdido', titulo: 'O Badalo Perdido', tipo: 'secundaria',
    texto: 'Padre Honório anda entre os bancos quebrados com um lampião e um mapa desenhado às pressas. O badalo do sino está enterrado ali dentro. Quem enterrou foi o padre que veio antes dele.',
    fala: honorio('— Ele amava uma moça. Quando a maldição caiu nela, arrancou o badalo para não ouvir o sino chamar. Covardia também se enterra.'),
    escolhas: [
      op('cavarAltar', 'Cavar debaixo do altar', 'sobrevivencia', 'comum', 'spade',
        ['Cansa a Ronda', 'Consome tempo'], [
          d(1, 'Embaixo da pedra há uma caixa comprida, amarrada com um rosário. Pesa como ferro e está quente.', [tempo(2), atr('todos', 'energia', -8), agendar('caixaDoPadre', 0)]),
        ]),
      op('livroDeBatismos', 'Procurar no livro dele', 'estrategia', 'incomum', 'open-book',
        ['Mais rápido', 'Há coisas escritas ali'], [
          d(1, 'O último batismo é de 1825. Embaixo, com outra tinta: "Debaixo de onde eu me ajoelhava. Que Deus não procure."', [atr('todos', 'sanidade', -3), agendar('caixaDoPadre', 0)]),
        ]),
      op('deixarOSino', 'Deixar o sino como está', 'destino', 'amaldicoada', 'church',
        ['Não mexe com o passado dos outros', 'Ele vai continuar tocando'], [
          d(1, '— Talvez seja melhor — diz Honório, sem acreditar. De longe, vocês ainda ouvem o sino. Sem badalo, parece um soluço.', [atr('todos', 'coragem', -5), mal('honorio')]),
        ]),
    ] },
  { id: 'caixaDoPadre', titulo: 'A Caixa do Outro Padre', tipo: 'secundaria',
    texto: 'Na caixa estão o badalo, uma trança de cabelo e uma carta de amor que ninguém mandou. Quando a tampa se abre, alguém se ajoelha no último banco. Usa batina e não tem pressa de mostrar o rosto.',
    escolhas: [
      op('absolverPadre', 'Dar a absolvição', 'narrativa', 'rara', 'prayer',
        ['Pode dar paz a ele', 'Pode não ser o que ele quer'], [
          d(3, 'Honório reza a parte que dói. O outro padre escuta até o fim, passa a mão na trança com cuidado e se desfaz em cheiro de vela.', [atr('todos', 'corrupcao', -4), bem('honorio'), agendar('cordaDoSino', 0)], { com: ['missioneiro', 3] }),
          d(2, 'Ele escuta até a palavra perdão. Essa, ele não aceita. E não veio sozinho.', [bem('honorio'), agendar('cordaDoSino', 0), batalha('ultimoBanco')]),
        ]),
      op('lerCartaDeAmor', 'Ler a carta que ele não mandou', 'sobrenatural', 'epica', 'envelope',
        ['Evita a batalha', 'Custa sanidade'], [
          d(1, '"Se eu soubesse que era ela quem ia pagar, tinha ficado do lado dela." O vulto cobre o rosto com as mãos e encolhe até caber na sombra do banco.', [atr('todos', 'sanidade', -7), bem('honorio'), agendar('cordaDoSino', 0)]),
        ]),
      op('venderBadalo', 'Vender o badalo', 'destino', 'amaldicoada', 'two-coins',
        ['Ferro bento tem comprador', 'Honório vai ver'], [
          d(1, 'O dinheiro é bom. Honório olha para ele, olha para a torre e começa a varrer a capela vazia.', [rec('moedas', 50), rep('povo', -10), conf(-6), mal('honorio')]),
        ]),
    ] },
  { id: 'cordaDoSino', titulo: 'A Corda do Sino', tipo: 'secundaria',
    texto: 'O badalo está de volta no lugar. Honório segura a corda e não puxa. Amarrou nela a trança que estava na caixa, com um nó de quem tem medo de apertar.',
    fala: honorio('— Toquem vocês. Eu ainda estou aprendendo a não ter medo.'),
    escolhas: [
      op('tocarPorEla', 'Tocar por ela', 'sobrenatural', 'epica', 'ringing-bell',
        ['Ganha o Toque de Finados', 'Uma carta de batalha épica'], [
          d(1, 'Uma badalada só, comprida. No campo, até muito longe, tudo o que andava para e escuta.', [carta('toqueDeFinados')]),
        ]),
      op('tocarPelosVivos', 'Tocar pelos vivos', 'narrativa', 'incomum', 'church',
        ['A Ronda recupera a coragem', 'O povo escuta'], [
          d(1, 'O sino toca como se fosse domingo. Pela estrada, vão aparecendo lampiões, um, três, dez. Gente que achava que era a única.', [rep('povo', 15), atr('todos', 'coragem', 18), atr('todos', 'sanidade', 6)]),
        ]),
      op('tocarPelosMortos', 'Tocar pelos mortos', 'sobrenatural', 'rara', 'candles',
        ['A ameaça diminui', 'Alivia a corrupção'], [
          d(1, 'A cada badalada, alguma coisa se deita debaixo da terra. Vocês sentem nos pés.', [ameaca(-10), atr('todos', 'corrupcao', -5)]),
        ]),
    ] },

  // -------------------------------------------------------------- campo de batalha
  { id: 'treguaDeUmaNoite', titulo: 'Trégua de uma Noite', tipo: 'secundaria', hora: 22,
    texto: 'Um soldado imperial e um farrapo cavam a mesma cova sem trocar palavra. A pá é uma só, e eles se revezam. Em volta, esperando a vez, há quarenta mortos dos dois lados.',
    fala: soldado('— A gente combinou uma noite. De manhã voltamos a ser inimigos, se der tempo.'),
    escolhas: [
      op('ajudarACavar', 'Ajudar a cavar', 'narrativa', 'incomum', 'spade',
        ['Cansa a Ronda', 'Consome tempo'], [
          d(1, 'Lá pela décima cova, o farrapo oferece fumo. Lá pela vigésima, o soldado conta uma piada ruim, e todo mundo ri.', [tempo(3), atr('todos', 'energia', -14), conf(5), agendar('cavaloSemDono', 0)]),
        ]),
      op('ficarDeGuarda', 'Ficar de guarda', 'estrategia', 'comum', 'old-lantern',
        ['Alguém precisa olhar o escuro', 'Custa coragem'], [
          d(1, 'De costas para a cova, vocês olham a cerração. A cerração olha de volta.', [tempo(2), atr('todos', 'coragem', -6), agendar('cavaloSemDono', 0)]),
        ]),
      op('denunciarTregua', 'Contar aos dois comandos', 'destino', 'amaldicoada', 'envelope',
        ['Paga bem, e duas vezes', 'Os dois vão ser fuzilados'], [
          d(1, 'Um tiro de cada lado do campo, quase juntos. A pá fica de pé, fincada na terra, até alguém roubar.', [rec('moedas', 45), rep('imperiais', 8), rep('farroupilhas', 8), conf(-14), mal('tregua')]),
        ]),
    ] },
  { id: 'cavaloSemDono', titulo: 'O Picaço do Oficial', tipo: 'secundaria', hora: 3,
    texto: 'De madrugada, um cavalo sai da cerração. É picaço, preto de cara branca, e ainda traz a sela de um oficial. Atrás dele, os mortos que faltava enterrar começam a se sentar.',
    escolhas: [
      op('segurarALinha', 'Segurar a linha', 'combate', 'incomum', 'crossed-swords',
        ['Batalha certa', 'O soldado e o farrapo ajudam'], [
          d(1, 'Os dois ficam costas com costas, sem combinar. Um cavalo sem dono galopa em volta e não deixa ninguém passar.', [atr('todos', 'coragem', 6), bem('tregua'), agendar('quarentaCruzes', 0), batalha('mortosDoCampo')]),
        ]),
      op('soltarASela', 'Tirar a sela do cavalo', 'equipamento', 'epica', 'horse-head',
        ['Pode ganhar um cavalo raro', 'Pode não dar certo'], [
          d(3, 'A cincha arrebenta, a sela cai, e o picaço respira fundo, como se fosse a primeira vez em dias. Os mortos voltam a deitar, um por um, feito tropa dispensada.', [item('picaco'), bem('tregua'), agendar('quarentaCruzes', 0)], { com: ['domador', 3] }),
          d(2, 'Ele não deixa. Os mortos tomam o partido do cavalo.', [atr('aleatorio', 'vitalidade', -12), bem('tregua'), agendar('quarentaCruzes', 0), batalha('mortosDoCampo')]),
        ]),
      op('dizerOsNomes', 'Dizer os nomes deles', 'narrativa', 'rara', 'scroll-unfurled',
        ['Evita a batalha', 'Consome tempo e sanidade'], [
          d(1, 'O soldado lê os nomes costurados nas fardas, o farrapo lê os lenços bordados. Cada nome deita um morto. Quando clareia faltam três, e esses três deitam sozinhos.', [tempo(3), atr('todos', 'sanidade', -7), bem('tregua'), agendar('quarentaCruzes', 0)]),
        ]),
    ] },
  { id: 'quarentaCruzes', titulo: 'Quarenta Cruzes Iguais', tipo: 'secundaria', hora: 6,
    texto: 'Clareia. São quarenta cruzes, todas iguais. O soldado e o farrapo limpam a terra das mãos e olham para as armas encostadas na cerca. Nenhum dos dois quer ser o primeiro a pegar.',
    escolhas: [
      op('mandarParaCasa', 'Mandar os dois para casa', 'narrativa', 'rara', 'crossroad',
        ['Eles deixam a munição', 'Alivia a cabeça de todos'], [
          d(1, 'Um vai para o norte, outro para o sul. Na coxilha, os dois param, viram e tiram o chapéu. As armas ficam na cerca.', [rec('municao', 12), rep('povo', 8), atr('todos', 'sanidade', 10)]),
        ]),
      op('ultimoToque', 'Pedir um último toque', 'narrativa', 'epica', 'bugle-call',
        ['Ganha o Toque de Silêncio', 'Uma carta de batalha rara'], [
          d(1, 'O farrapo tem o clarim. O soldado sabe a música. Demora um pouco até um ensinar o outro, e ninguém tem pressa.', [carta('toqueDeSilencio')]),
        ]),
      op('perguntarOQueOuviram', 'Perguntar o que eles ouviram', 'estrategia', 'incomum', 'human-ear',
        ['Revela uma pista do General'], [
          d(1, '— De noite os mortos falam — diz o soldado. O farrapo completa: — Dos dois lados é a mesma frase. "Chegou a ordem?"', [pista('general'), atr('todos', 'coragem', 5)]),
        ]),
    ] },

  // -------------------------------------------------------------- cemitério
  { id: 'covaAMais', titulo: 'Uma Cova a Mais', tipo: 'secundaria',
    texto: 'Eulália é coveira, filha de coveiro. Toda noite ela conta as covas: são cento e doze. Toda manhã são cento e treze, e a nova é sempre do tamanho de alguém que ela conhece.',
    fala: eulalia('— Ontem foi a medida do meu irmão. Hoje foi a minha.'),
    escolhas: [
      op('contarCovas', 'Passar a noite contando', 'estrategia', 'comum', 'night-sleep',
        ['Consome tempo', 'Para ver quem cava'], [
          d(1, 'Cento e dez, cento e onze, cento e doze. No escuro, uma pá começa a trabalhar. Quem cava não respira fundo nem uma vez.', [agendar('quemCava', 0)]),
        ]),
      op('deitarNaCova', 'Deitar na cova dela', 'sobrenatural', 'epica', 'coffin',
        ['Mais rápido', 'Custa coragem', 'A medida não vai bater'], [
          d(1, 'Visto de baixo, o céu é um retângulo. Depois de um tempo, alguém se inclina na borda com uma fita na mão, e a fita não dá certo.', [atr('todos', 'coragem', -7), rec('prata', 1), agendar('quemCava', 0)]),
        ]),
      op('levarEulalia', 'Tirar Eulália dali', 'destino', 'amaldicoada', 'old-wagon',
        ['Ela se salva hoje', 'Ninguém mais vai contar'], [
          d(1, 'Ela tranca o portão e não sabe a quem entregar a chave. Da estrada, vocês escutam a pá recomeçar. Agora ela tem a noite toda.', [rep('povo', 4), ameaca(8), mal('eulalia')]),
        ]),
    ] },
  { id: 'quemCava', titulo: 'O Homem da Fita', tipo: 'secundaria', hora: 2,
    texto: 'Quem cava é um homem de avental, sem rosto, com uma fita de medir no pescoço. Trabalha bem. A terra que ele joga para fora já sai com um nome escrito.',
    escolhas: [
      op('cortarFita', 'Cortar a fita de medir', 'estrategia', 'rara', 'bowie-knife',
        ['Pode evitar a batalha', 'Alguém tem que chegar perto'], [
          d(3, 'Sem a fita, ele olha a cova e já não sabe para quem é. Senta na beirada, com a pá no colo, e espera uma ordem que não vem.', [bem('eulalia'), agendar('centoEDoze', 0)], { com: ['guerrilheiro', 3] }),
          d(2, 'A fita se enrola no pulso de quem cortou e aperta, tirando a medida.', [atr('aleatorio', 'corrupcao', 7), bem('eulalia'), agendar('centoEDoze', 0), batalha('homemDaFita')]),
        ]),
      op('enfrentarOHomem', 'Mandar que ele pare', 'combate', 'incomum', 'crossed-swords',
        ['Batalha certa', 'Ele cavou a cova de muita gente'], [
          d(1, 'Ele larga a pá com cuidado, para não estragar. Depois puxa um sabre de dentro da terra.', [bem('eulalia'), agendar('centoEDoze', 0), batalha('homemDaFita')]),
        ]),
      op('pagarCoveiro', 'Pagar pelo serviço', 'narrativa', 'rara', 'metal-bar',
        ['Custa 1 de prata', 'Evita a batalha'], [
          d(1, 'Vocês põem a prata na borda da cova e dizem que o serviço está encerrado. Ele confere o peso, faz que sim com o rosto que não tem e tapa o buraco vazio.', [rec('prata', -1), bem('eulalia'), agendar('centoEDoze', 0)]),
        ], { tipo: 'recurso', recurso: 'prata', minimo: 1 }),
    ] },
  { id: 'centoEDoze', titulo: 'Cento e Doze', tipo: 'secundaria', hora: 7,
    texto: 'De manhã, Eulália conta em voz alta. Cento e doze. Conta de novo, só para ouvir. Depois senta na primeira lápide e ri até tossir.',
    fala: eulalia('— Levem alguma coisa. Os mortos não usam, e eu não tenho troco.'),
    escolhas: [
      op('levarTerra', 'Um punhado de terra', 'sobrevivencia', 'epica', 'tombstone',
        ['Ganha a Terra da Coveira', 'Uma carta de cura rara'], [
          d(1, '— Essa é da cova da minha avó. Ela benzia até formiga — diz Eulália, enchendo o lenço.', [carta('terraDaCoveira')]),
        ]),
      op('levarAPa', 'A pá dela', 'equipamento', 'epica', 'spade',
        ['Arma sagrada', 'Trinta anos de terra santa no ferro'], [
          d(1, '— Cuidado com o cabo, que ele escolhe o dono. — Eulália experimenta soltar. A pá fica em pé sozinha, esperando a tua mão.', [item('paDaEulalia')]),
        ]),
      op('perguntarDaCovaDeTomas', 'Perguntar da cova de Tomás', 'narrativa', 'rara', 'grave-flowers',
        ['Revela uma pista de Tomás'], [
          d(1, '— Essa eu conheço. Abre sozinha todo ano, no mesmo dia, e fica uma semana aberta. Meu pai dizia que não era para ele morrer. Era para ele descansar, e ele não vinha.', [pista('tomas')]),
        ]),
    ] },

  // -------------------------------------------------------------- passo do rio
  { id: 'lavadeirasDaNoite', titulo: 'As Lavadeiras da Noite', tipo: 'secundaria', hora: 4,
    texto: 'Três mulheres batem roupa na pedra do rio, muito antes de clarear. São fardas. A água desce vermelha, e a mancha não sai. Nenhuma levanta a cabeça quando vocês chegam.',
    fala: { quem: 'A mais velha', texto: '— Torce aqui comigo, que o dia está vindo. Mas torce para o mesmo lado que eu.' },
    escolhas: [
      op('torcerJunto', 'Torcer para o mesmo lado', 'sobrenatural', 'rara', 'water-drop',
        ['Precisa prestar atenção', 'Quem erra se machuca'], [
          d(3, 'Para o mesmo lado, para o mesmo lado. A água sai vermelha, depois rosa, depois água. A do meio quase sorri.', [atr('todos', 'energia', -6), agendar('camisaComNome', 0)], { com: ['benzedeira', 2] }),
          d(1, 'Por um instante tu torces ao contrário. O pano aperta os teus pulsos como se tivesse dedos.', [atr('todos', 'energia', -6), atr('aleatorio', 'vitalidade', -18), agendar('camisaComNome', 0)]),
        ]),
      op('perguntarDeQuem', 'Perguntar de quem é a roupa', 'narrativa', 'incomum', 'talk',
        ['Elas respondem o que se pergunta', 'Custa sanidade'], [
          d(1, '— De quem vai precisar — diz a do meio. A mais nova põe outra peça no cesto. Ela já está manchada, e ainda não aconteceu nada.', [atr('todos', 'sanidade', -5), agendar('camisaComNome', 0)]),
        ]),
      op('passarCalado', 'Passar de cabeça baixa', 'destino', 'comum', 'footprint',
        ['É o que os antigos mandam fazer', 'Elas vão continuar lavando'], [
          d(1, 'Vocês passam rente à outra margem. Atrás, as três param de bater ao mesmo tempo, e alguém conta vocês em voz baixa.', [atr('todos', 'coragem', -6), mal('lavadeiras')]),
        ]),
    ] },
  { id: 'camisaComNome', titulo: 'A Última Peça do Cesto', tipo: 'secundaria',
    texto: 'A última peça do cesto não é farda. É uma camisa como a que tu usas, com o teu nome bordado na gola. A mancha está no peito e ainda está úmida.',
    escolhas: [
      op('lavarACamisa', 'Lavar a tua camisa', 'narrativa', 'epica', 'water-drop',
        ['Evita a batalha', 'Alivia a corrupção', 'Custa sanidade'], [
          d(1, 'Tu esfregas até a pele das mãos abrir. A mancha sai devagar e leva junto alguma coisa que tu não vais saber dizer o que era.', [atr('todos', 'sanidade', -7), atr('todos', 'corrupcao', -9), bem('lavadeiras'), agendar('roupaSeca', 0)]),
        ]),
      op('arrancarONome', 'Arrancar o nome', 'combate', 'incomum', 'bowie-knife',
        ['Batalha certa', 'Esse nome é teu'], [
          d(1, 'A linha arrebenta. As três param de bater, e o rio também para. Os donos das fardas vieram buscar a roupa.', [bem('lavadeiras'), agendar('roupaSeca', 0), batalha('mortosDoCampo')]),
        ]),
      op('trocarDeCesto', 'Pôr no cesto do lado', 'destino', 'amaldicoada', 'cursed-star',
        ['A mancha passa para outra pessoa', 'Tu não vais saber quem'], [
          d(1, 'Tu empurras a camisa para a outra pilha. O bordado se desfaz e começa a escrever um nome que não é o teu. — Alguém veste — diz a mais velha.', [trauma, conf(-10), rec('ervasMedicinais', 2), mal('lavadeiras')]),
        ]),
    ] },
  { id: 'roupaSeca', titulo: 'Roupa Seca', tipo: 'secundaria', hora: 6,
    texto: 'Clareia, e o rio corre limpo. As três sumiram. Na pedra ficou uma pilha de roupa dobrada, seca e cheirando a sol, embora ainda não tenha feito sol.',
    escolhas: [
      op('levarAManta', 'Levar a manta de cima', 'equipamento', 'epica', 'rolled-cloth',
        ['Ganha a Manta das Lavadeiras', 'O melhor abrigo contra o medo'], [
          d(1, 'É pesada e morna. Quem se enrola nela escuta, bem baixinho, água correndo.', [item('mantaLavada')]),
        ]),
      op('vestirRoupaLimpa', 'Roupa limpa para todos', 'sobrevivencia', 'rara', 'robe',
        ['Recupera coragem e sanidade'], [
          d(1, 'Faz tanto tempo que ninguém usava uma camisa limpa que todos ficam sem jeito, se olhando, como em dia de festa.', [atr('todos', 'coragem', 16), atr('todos', 'sanidade', 16)]),
        ]),
      op('devolverRoupa', 'Devolver às famílias', 'narrativa', 'incomum', 'clothesline',
        ['Consome tempo', 'O povo agradece', 'A ameaça diminui'], [
          d(1, 'Cada farda tem um nome na gola. Vocês deixam uma em cada porteira. Nas seguintes, já tem gente esperando na estrada.', [tempo(4), rep('povo', 18), ameaca(-8)]),
        ]),
    ] },

  // -------------------------------------------------------------- a subida do Jarau
  { id: 'osQueVieram', titulo: 'Os que Vieram', tipo: 'secundaria',
    texto: 'Na subida do cerro há um fogo aceso. Vocês chegam de arma na mão e encontram gente. São os que a Ronda ajudou pelo caminho. Ninguém combinou nada. Cada um achou que vinha só.',
    fala: tomas('— Faz anos que eu rondo. Nunca ninguém tinha vindo.'),
    escolhas: [
      op('comerComEles', 'Sentar e comer com eles', 'sobrevivencia', 'epica', 'camp-cooking-pot',
        ['Cura a Ronda antes do fim'], [
          d(1, 'Come-se bem, fala-se pouco. Na hora de subir, alguém arruma a gola do teu poncho, e ninguém ri.', [atr('todos', 'vitalidade', 45), atr('todos', 'energia', 35), atr('todos', 'coragem', 15)]),
        ]),
      op('acenderVelas', 'Pedir que acendam velas', 'sobrenatural', 'epica', 'candles',
        ['A ameaça diminui muito', 'Alivia a corrupção'], [
          d(1, 'Uma vela para cada um que falta. A encosta inteira fica clara. Lá dentro da gruta, alguma coisa recua um passo.', [ameaca(-16), atr('todos', 'corrupcao', -10), atr('todos', 'coragem', 10)]),
        ]),
      op('repartirPolvora', 'Repartir a pólvora', 'recrutamento', 'epica', 'powder-bag',
        ['Ganha munição', 'Ganha a carta Vizinho Armado'], [
          d(1, 'Espingarda de caça, garrucha de avô, foice. — A gente não entra — eles dizem. — Mas daqui para fora não passa nada.', [rec('municao', 16), carta('vizinhoArmado'), atr('todos', 'coragem', 12)]),
        ]),
    ] },
]

/** Dar nome ao cachorro e escolher a recompensa não racha a Ronda. */
const SEM_BRIGA = [
  'nomeDoCachorro', 'anaNoPortao', 'assobioDeTaquara', 'cordaDoSino', 'quarentaCruzes', 'centoEDoze', 'roupaSeca', 'osQueVieram',
]
export const CENAS_SECUNDARIAS = cenas.map((e) => (SEM_BRIGA.includes(e.id) ? { ...e, escolhas: e.escolhas.map(semBriga) } : e))

const AJUDADOS: Record<MissaoId, { nome: string; bem: string; mal: string }> = {
  posteiro: { nome: 'Anselmo, o posteiro',
    bem: 'Anselmo manca, mas ainda sai a campo. Todo fim de tarde olha a estrada, assobia uma vez e fica contente por ninguém vir: quer dizer que o cachorro tem serviço.',
    mal: 'Encontraram Anselmo na sanga, encostado no salso. Em volta dele o capim estava amassado em círculo, como se um cachorro tivesse dado voltas ali até o fim.' },
  zulmira: { nome: 'Dona Zulmira',
    bem: 'Na vila do Umbu ainda se prega a porta em noite de vento, por costume. A de Zulmira fica aberta. Ana tem uma filha, que não atende quando chamam: vai ver primeiro quem é.',
    mal: 'Zulmira ainda põe o prato na mesa. De manhã, ele aparece vazio e lavado. Ela nunca perguntou por quem.' },
  valerio: { nome: 'Sargento Valério',
    bem: 'Na manhã em que chegou a última resposta, o sargento Valério leu a lista e ninguém respondeu. Ele chorou de alívio, dobrou o papel e foi para casa.',
    mal: 'O sargento Valério ainda faz a chamada. Agora ele também responde presente, e já não sabe de que lado da terra.' },
  nico: { nome: 'Nico e Tião',
    bem: 'Nico aprendeu violão e Tião aprendeu a dormir no escuro. Quando um se demora, o outro assobia quatro notas. A resposta sempre vem.',
    mal: 'Quem passa perto da mata à noite escuta dois irmãos assobiando. São sempre três notas. Falta a quarta.' },
  honorio: { nome: 'Padre Honório',
    bem: 'O sino da capela voltou a tocar com hora marcada. Honório ainda treme um pouco quando puxa a corda. Diz que é o braço.',
    mal: 'Padre Honório foi embora numa manhã de neblina. O sino continua tocando toda madrugada, sem badalo e sem padre.' },
  tregua: { nome: 'O soldado e o farrapo',
    bem: 'Depois da guerra, um soldado e um farrapo compraram juntos um pedaço de campo cheio de cruzes. Plantam milho em volta e não aram o meio.',
    mal: 'No campo de batalha ainda há uma pá fincada na terra. Duas mãos se revezam nela todas as noites. A cova não acaba nunca.' },
  eulalia: { nome: 'Eulália, a coveira',
    bem: 'Eulália contou cento e doze covas até o fim da vida. A cento e treze foi a dela, e quem cavou foi a filha, com calma e na medida certa.',
    mal: 'Ninguém mais conta as covas do cemitério antigo. Quem passa por ali apressa o passo ao ver uma do seu tamanho.' },
  lavadeiras: { nome: 'As lavadeiras',
    bem: 'No passo do rio, de madrugada, ainda se escuta roupa batendo na pedra. A água desce limpa. Quem perdeu alguém deixa ali uma peça e volta de manhã para buscar.',
    mal: 'Tem um varal no passo do rio que ninguém estende. De tempos em tempos aparece nele uma camisa nova, com o nome de alguém da região.' },
}

export const quantosAjudou = (c: Pick<Campanha, 'marcas'>) => c.marcas.filter((m) => m.startsWith('bem:')).length

/** O que aconteceu com cada pessoa das missões secundárias. */
export const epilogosDosAjudados = (c: Pick<Campanha, 'marcas'>) =>
  Object.entries(AJUDADOS).flatMap(([id, a]) => {
    const texto = c.marcas.includes(`bem:${id}`) ? a.bem : c.marcas.includes(`mal:${id}`) ? a.mal : null
    return texto ? [{ nome: a.nome, texto }] : []
  })
