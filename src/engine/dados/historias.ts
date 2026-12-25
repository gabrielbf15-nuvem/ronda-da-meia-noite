import type { Evento, Fala } from '../tipos'
import { ameaca, ateAHora, atr, conf, confDe, d, dizendo, marca, op, pista, rec, rep, semBriga, tempo } from './atalhos'

/*
 * Uma história para cada companheiro. Acontece na estrada, com quem já confia no jogador.
 * Quem é ouvido até o fim ganha outro epílogo (marca `honrou:<id>`).
 */
const historia = (id: string, titulo: string, texto: string, fala: Fala, escolhas: Evento['escolhas'], hora?: number): Evento =>
  ({
    id: `historia-${id}`, titulo, tipo: 'historia', se: [{ tipo: 'presente', personagem: id }], texto, fala,
    // Ouvir alguém até o fim não é motivo de briga.
    escolhas: escolhas.map((o) => (o.desfechos.some((x) => x.efeitos.some((e) => e.tipo === 'marca')) ? semBriga(o) : o)),
    ...(hora === undefined ? {} : { hora }),
  })
const honrou = (id: string) => [marca(`honrou:${id}`), confDe(id, 20)]

export const HISTORIAS: Evento[] = [
  historia('bento', 'Seis no Capim',
    'A estrada passa pelo campo queimado onde Tomás achou Bento. Ele desmonta sem avisar e anda direto até um ponto no capim, como quem entra na própria casa.',
    dizendo('Bento Ferraz', 'bento')('— Eram seis comigo. Eu larguei a tropa aqui. Eles não puderam largar.'), [
      op('virarParaONascente', 'Virar os seis para o nascente', 'narrativa', 'epica', 'sunrise',
        ['Consome tempo', 'É o que ele pediu para si'], [
          d(1, 'Vocês acham os seis e viram cada um para o lado onde nasce o sol. Bento diz os nomes. Depois crava a lança no meio deles, fica um tempo e arranca de novo. — Agora ela é minha — ele diz.', [tempo(3), ...honrou('bento'), atr('todos', 'coragem', 8)]),
        ]),
      op('ficarAoLado', 'Ficar ao lado dele', 'sobrevivencia', 'comum', 'coffee-mug',
        ['Sem dizer nada'], [
          d(1, 'O mate passa entre vocês dois até a água esfriar. Na volta, ele te oferece o lado do vento, que é o lado ruim, e tu entendes que é um elogio.', [tempo(1), confDe('bento', 10)]),
        ]),
      op('apressarBento', 'Dizer que não dá tempo', 'destino', 'comum', 'footprint',
        ['Não perde tempo', 'Ele vai obedecer'], [
          d(1, 'Bento monta na mesma hora, como soldado. Faz tempo que ele não montava como soldado.', [confDe('bento', -14)]),
        ]),
    ]),
  historia('sinha', 'A Cruz Pequena',
    'Numa encruzilhada há uma cruz pequena, de madeira ainda clara. Dona Sinhá manda parar a Ronda e fica olhando para dentro do próprio cesto.',
    dizendo('Dona Sinhá', 'sinha')('— Essa aí me trouxeram de noite. Eu estava cansada e mandei voltarem de manhã.'), [
      op('rezaAtrasada', 'Rezar com ela a reza atrasada', 'sobrenatural', 'epica', 'prayer',
        ['Consome tempo', 'Alivia a corrupção'], [
          d(1, 'Dona Sinhá reza inteira a reza que devia ter sido naquela noite, e tu respondes no lugar da mãe. No fim, ela olha para o cesto: a arruda, que era pó, tem uma folha verde.', [tempo(2), ...honrou('sinha'), atr('todos', 'corrupcao', -6)]),
        ]),
      op('naoFoiCulpa', 'Dizer que não foi culpa dela', 'narrativa', 'comum', 'talk',
        ['Alguém precisava dizer'], [
          d(1, '— Foi, sim — ela responde, sem zanga. — Mas é bom de ouvir. E te benze a testa com o polegar, como se fosses tu a criança.', [confDe('sinha', 8), atr('todos', 'sanidade', 5)]),
        ]),
      op('quemTrouxe', 'Perguntar quem trouxe a criança', 'estrategia', 'incomum', 'conversation',
        ['Revela uma pista do General', 'Ela preferia não lembrar'], [
          d(1, '— Um homem de farda, muito educado. Disse que tinha achado a menina na estrada e que ele não podia entrar em casa benta. Só depois eu entendi por quê.', [pista('general'), confDe('sinha', -4)]),
        ]),
    ]),
  historia('sete', 'O Lampião de Sete',
    'Hoje a lua vem cheia. Antes de escurecer, Sete te entrega a arma, a faca e o lampião. Pela primeira vez desde que vocês se conhecem, ele não faz piada.',
    dizendo('Sete', 'sete')('— Se eu não responder pelo nome, não vem atrás. Só deixa isso aceso, para eu saber onde é.'), [
      op('segurarOLampiao', 'Ficar com o lampião aceso', 'narrativa', 'epica', 'old-lantern',
        ['Uma noite inteira acordado', 'Exige coragem'], [
          d(1, 'Uma coisa grande anda em volta da luz até clarear e não chega perto. De manhã, Sete volta descalço, pergunta se falou dormindo e ri. Dessa vez é riso mesmo.', [ateAHora(6), ...honrou('sete'), atr('todos', 'coragem', -5), atr('todos', 'energia', -6)]),
        ]),
      op('amarrarSete', 'Amarrar Sete por precaução', 'estrategia', 'comum', 'rope-coil',
        ['Mais seguro para a Ronda', 'Ele deixa'], [
          d(1, 'De manhã, os nós estão inteiros e as cordas estão vazias. Sete aparece ao meio-dia, com capim no cabelo, e devolve a corda enrolada.', [ateAHora(12), confDe('sete', -8), atr('todos', 'coragem', -4)]),
        ]),
      op('vigiarArmado', 'Vigiar de arma na mão', 'combate', 'comum', 'musket',
        ['Ninguém dorme', 'Ele vai saber'], [
          d(1, 'Nada acontece. É o que vocês dizem a ele. Sete olha o chão em volta do acampamento, lê o que está escrito ali e agradece a mentira.', [ateAHora(6), atr('todos', 'energia', -8), confDe('sete', 4)]),
        ]),
    ], 18),
  historia('cirilo', 'A Milonga que Ele não Canta',
    'Cirilo afina o violão duas vezes e não toca. Depois pergunta se vocês querem ouvir a milonga que ele não canta. Pergunta como quem pede que digam que não.',
    dizendo('Cirilo', 'cirilo')('— Fiz para o meu irmão. Cantei na beira do poço, e ele cantou junto. Só que ele já tinha morrido.'), [
      op('ouvirAteOFim', 'Ouvir até o fim', 'narrativa', 'epica', 'guitar',
        ['Alguém pode responder', 'Custa sanidade'], [
          d(1, 'Ele canta. No último verso entra uma segunda voz, desafinada e feliz. Quando acaba, Cirilo tira do violão a corda manchada e põe uma nova.', [...honrou('cirilo'), atr('todos', 'sanidade', -4), atr('todos', 'coragem', 12)]),
        ]),
      op('pedirOutra', 'Pedir outra música', 'sobrevivencia', 'comum', 'square-bottle',
        ['Ele vai agradecer', 'A noite fica mais leve'], [
          d(1, 'Ele solta o ar e toca uma de baile, dessas que ninguém ouve parado. Mas olha para trás mais de uma vez, para o lado onde fica o poço.', [confDe('cirilo', 5), atr('todos', 'coragem', 8), atr('todos', 'sanidade', 4)]),
        ]),
      op('esconderOPoco', 'Perguntar onde fica o poço', 'estrategia', 'incomum', 'well',
        ['Resolver de uma vez', 'A ameaça diminui'], [
          d(1, 'Vocês vão até lá e tapam o poço com pedra e reza. Cirilo ajuda, calado. Era o último lugar onde ainda dava para ouvir o irmão.', [tempo(3), ameaca(-6), confDe('cirilo', -10)]),
        ]),
    ]),
  historia('firmina', 'A Mordida',
    'Firmina tira o couro do braço pela primeira vez. Embaixo há uma mordida antiga, de dente de gente. Ela diz que coça quando ele está perto, e hoje está coçando.',
    dizendo('Firmina', 'firmina')('— Achei ele guri, no mato, comendo com os cachorros. Criei como se cria potro. Eu não sabia o que era.'), [
      op('irAteEle', 'Ir com ela até ele', 'narrativa', 'epica', 'paw',
        ['Consome tempo', 'Pode ser a última vez'], [
          d(1, 'Ele está deitado num banhado, magro e quase cego, e abana a cabeça quando reconhece o cheiro. Firmina tira do pescoço dele um laço puído. — Vai, bicho. Já domei o que tinha para domar.', [tempo(3), ...honrou('firmina'), ameaca(-4)]),
        ]),
      op('cuidarDaMarca', 'Cuidar da ferida', 'sobrevivencia', 'incomum', 'herbs-bundle',
        ['Usa ervas medicinais', 'Ela não pediu'], [
          d(1, 'As ervas não fecham a marca, mas param a coceira. Firmina dorme a noite inteira e acorda brava por ter dormido.', [rec('ervasMedicinais', -1), confDe('firmina', 10)]),
        ], { tipo: 'recurso', recurso: 'ervasMedicinais', minimo: 1 }),
      op('atirarDeLonge', 'Acabar com ele de longe', 'combate', 'comum', 'musket',
        ['Consome munição', 'Uma criatura a menos'], [
          d(1, 'Um tiro limpo. A coceira para na mesma hora. Firmina põe o couro de volta no braço e não tira mais, nem para dormir.', [rec('municao', -3), ameaca(-5), confDe('firmina', -18)]),
        ]),
      op('mudarDeEstrada', 'Mudar de estrada', 'estrategia', 'comum', 'footprint',
        ['Consome tempo', 'Fica para outro dia'], [
          d(1, 'Vocês dão a volta. Atrás da coxilha, alguma coisa uiva uma vez, sem raiva, como quem chama para comer. Firmina não vira o rosto.', [tempo(2), confDe('firmina', 2), atr('todos', 'sanidade', -3)]),
        ]),
    ]),
  historia('inacio', 'Uma Pedra só',
    'No fundo da mala, embrulhada num pano de altar, Inácio carrega uma pedra da igreja dele. Hoje ele a põe no chão, senta ao lado e fica olhando o tamanho dela.',
    dizendo('Inácio', 'inacio')('— Eu prometi voltar com uma parede. Até agora, tenho uma pedra.'), [
      op('cadaUmUmaPedra', 'Cada um carrega uma', 'narrativa', 'epica', 'stone-pile',
        ['Cansa a Ronda', 'Uma parede começa assim'], [
          d(1, 'Cada um escolhe a sua no leito da sanga e põe na mala, sem perguntar o peso. Inácio escreve os nomes em guarani, para a parede saber quem é quem.', [atr('todos', 'energia', -9), ...honrou('inacio'), conf(3)]),
        ]),
      op('rezarComInacio', 'Rezar com ele', 'sobrenatural', 'comum', 'holy-symbol',
        ['Alivia a corrupção', 'Consome tempo'], [
          d(1, 'Ele reza em guarani e tu acompanhas errando. Inácio diz que Deus entende sotaque.', [tempo(1), atr('todos', 'corrupcao', -6), confDe('inacio', 7)]),
        ]),
      op('deixarAPedra', 'Dizer que ela pesa demais', 'destino', 'comum', 'footprint',
        ['Os cavalos agradecem', 'Ele também sabe disso'], [
          d(1, 'Inácio concorda. Deixa a pedra na beira da estrada e faz nela o sinal da cruz. Durante o dia, põe a mão na mala três vezes, procurando.', [atr('todos', 'energia', 8), confDe('inacio', -14)]),
        ]),
    ]),
  historia('gumercindo', 'Domingo de Manhã',
    'Numa venda de beira de estrada, entre a canha e o fumo, há um vidro com uma lembrança dentro. Gumercindo reconhece a própria letra na etiqueta: "Mãe, domingo de manhã".',
    dizendo('Gumercindo', 'gumercindo')('— Eu vendi barato. É isso que mais me ofende.'), [
      op('comprarLembranca', 'Comprar de volta', 'equipamento', 'epica', 'two-coins',
        ['Custa 25 moedas', 'Ele nunca pediria'], [
          d(1, 'Gumercindo abre o vidro, cheira e começa a rir com os olhos molhados. — Bolo de milho — ele diz. — Eu tinha vendido um bolo de milho.', [rec('moedas', -25), ...honrou('gumercindo')]),
        ], { tipo: 'recurso', recurso: 'moedas', minimo: 25 }),
      op('trocarLembranca', 'Trocar por outra lembrança', 'sobrenatural', 'rara', 'open-book',
        ['Alguém da Ronda vai esquecer', 'Não custa moedas'], [
          d(1, 'O vendeiro aceita na hora, e isso devia ter servido de aviso. Gumercindo recebe o vidro com as duas mãos. Atrás dele, alguém para no meio de uma frase e não acha o resto.', [{ tipo: 'esquecer' }, ...honrou('gumercindo')]),
        ]),
      op('deixarNaPrateleira', 'Deixar na prateleira', 'destino', 'comum', 'run',
        ['Negócio é negócio', 'Ele diz que não se importa'], [
          d(1, '— Mercadoria vendida — ele diz, e compra um pacote de erva. Paga sem conferir o peso, ele que confere tudo.', [rec('erva', 1), confDe('gumercindo', -12)]),
        ]),
      op('perguntarQuemVende', 'Perguntar quem trouxe', 'estrategia', 'incomum', 'old-lantern',
        ['Revela uma pista de Tomás'], [
          d(1, '— Um homem de lampião — diz o vendeiro. — Tem uma que ele não consegue comprar de jeito nenhum. É de um tal de Tomás. Diz que é a mais pesada do pampa.', [pista('tomas'), confDe('gumercindo', -2)]),
        ]),
    ]),
  historia('rosa', 'A Voz que Mandou',
    'Um fazendeiro bem vestido oferece água para os cavalos. Rosa fica parada, com o copo na mão. Ela conhece essa voz. Foi a que mandou acender o fogo.',
    dizendo('Rosa Guará', 'rosa')('— Ele não lembra de mim. Queimou tanta casa que não lembra.'), [
      op('dizerQuemEla', 'Fazer com que ele escute', 'narrativa', 'epica', 'conversation',
        ['Ninguém sai antes do fim', 'Sem um tiro'], [
          d(1, 'Rosa diz o nome dela, o lugar e o que havia em cada cômodo, até a cor da cortina. Ele escuta tudo, porque ninguém o deixa sair. No fim, é ele quem não consegue mais entrar na própria casa.', [tempo(1), ...honrou('rosa'), rep('povo', 10)]),
        ]),
      op('virarAsCostas', 'Virar as costas', 'destino', 'amaldicoada', 'burning-embers',
        ['Ela resolve do jeito dela', 'Depois não tem volta'], [
          d(1, 'Vocês vão olhar os cavalos. Quando Rosa volta, há fumaça atrás dela. — Achei que ia passar — ela diz. Não passou.', [confDe('rosa', 8), atr('todos', 'sanidade', -7), rep('imperiais', -10), rec('moedas', 20)]),
        ]),
      op('tirarRosaDali', 'Tirar Rosa dali', 'estrategia', 'comum', 'footprint',
        ['Evita problema', 'Ela vai junto, mas não vai'], [
          d(1, 'Rosa deixa o copo cheio em cima da cerca, com muito cuidado. Passa o resto do dia uma légua na frente de todos.', [confDe('rosa', -12), atr('todos', 'coragem', -3)]),
        ]),
    ]),
  historia('francisco', 'A Moeda que Volta',
    'Francisco joga uma moeda para cima, e ela demora demais para cair. É do pagamento de uma tropa que ele entregou no Jarau. Ele já gastou todas. Todas voltaram para o bolso.',
    dizendo('Francisco', 'francisco')('— Dinheiro que volta não é pagamento, vivente. É coleira.'), [
      op('devolverAMoeda', 'Devolver na estrada do Jarau', 'narrativa', 'epica', 'crossroad',
        ['Consome tempo', 'Revela uma pista do General'], [
          d(1, 'Ele põe a moeda no meio da estrada e diz que o gado estava magro e que o serviço foi mal feito. Do escuro, alguém responde: — Aceito a desculpa. Pela primeira vez, a moeda fica onde caiu.', [tempo(2), ...honrou('francisco'), pista('general')]),
        ]),
      op('derreterAMoeda', 'Derreter no fogo', 'equipamento', 'incomum', 'metal-bar',
        ['Ganha prata', 'Alguém pode se queimar'], [
          d(1, 'Dá uma boa quantidade de prata, mais do que uma moeda devia dar. Francisco confere o bolso, e o bolso está vazio. Quem segurou a colher é que não para de olhar a própria mão.', [rec('prata', 2), atr('aleatorio', 'corrupcao', 7), confDe('francisco', 4)]),
        ]),
      op('gastarDeNovo', 'Gastar mais uma vez', 'sobrevivencia', 'comum', 'meat',
        ['Ganha comida', 'Amanhã ela volta'], [
          d(1, 'O bolicheiro morde a moeda e entrega charque e farinha. De manhã, ela está no bolso de Francisco. E no teu bolso há outra.', [rec('comida', 7), atr('todos', 'coragem', -5), confDe('francisco', -6)]),
        ]),
    ]),
]

/** Epílogo de quem viveu e teve a história ouvida até o fim. */
export const EPILOGOS_HONRADOS: Record<string, string> = {
  bento: 'Todo ano, Bento volta ao campo queimado com seis cuias e serve o mate virado para o nascente. Ele conta as novidades aos outros. Diz que perguntam muito por ti.',
  sinha: 'Dona Sinhá atende a qualquer hora da noite. Tem uma cadeira ao lado da porta, para quem chegar com criança não esperar em pé. Na encruzilhada, a cruz pequena tem arruda em volta.',
  sete: 'Sete vive no oeste, numa casa cheia de sobrinhos. Em noite de lua, alguém deixa um lampião aceso na varanda. De manhã, ele volta para o café, e ninguém pergunta das botas.',
  cirilo: 'Cirilo canta a milonga do irmão em toda pulperia da fronteira. Ela sempre termina a duas vozes. Já ofereceram dinheiro para saber como ele faz.',
  firmina: 'Firmina guarda na parede um laço puído, que não empresta. Quando um potro novo chega com medo, ela tira o couro do braço e deixa ele cheirar a marca.',
  inacio: 'A parede que Inácio levantou tem pedras de rio no meio das antigas, cada uma com um nome. Quando a noite é ruim, o povo encosta a mão nela e lê todos em voz alta.',
  gumercindo: 'Na venda de Gumercindo há uma prateleira de vidros que não estão à venda. São lembranças que ele compra e devolve. No domingo de manhã, a casa cheira a bolo de milho.',
  rosa: 'Rosa reconstruiu a casa com a mesma cortina na janela. Quando passa alguém fugindo de um fogo, de qualquer lado que seja, ela já está na porta antes de baterem.',
  francisco: 'Francisco voltou para a estrada das tropas. Conta o gado uma vez só, e a conta fecha. Dorme na primeira noite, coisa que tropeiro nenhum faz.',
}
