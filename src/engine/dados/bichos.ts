import type { BichoId, Evento } from '../tipos'
import { ameaca, atr, batalha, carta, conf, d, item, op, rec, rep, tempo } from './atalhos'

/*
 * Os bichos da Ronda e os cavalos raros.
 *
 * O cachorro é um ovelheiro, como o ovelheiro-gaúcho, animal símbolo do Rio Grande do Sul (Lei 15.531, de 22/09/2020, que veio do PL 536/2019).
 * A raça só foi reconhecida muito depois de 1835, então os textos dizem apenas "ovelheiro", cachorro de lida.
 * O cavalo crioulo é símbolo do estado pela Lei 11.826, de 2002.
 * O dito do gateado vem da resistência do pelo, contada por Emilio Solanet ("Gateado morre antes de cansar-se").
 */
export const BICHOS: Record<BichoId, { id: BichoId; especie: string; icone: string; descricao: string; epilogo: string }> = {
  ovelheiro: {
    id: 'ovelheiro', especie: 'Cachorro ovelheiro', icone: 'sitting-dog',
    descricao: 'Fareja como um rastreador nos encontros, atrasa o primeiro inimigo de cada batalha e deixa o descanso mais tranquilo',
    epilogo: 'O cachorro ainda faz a ronda. Sai quando escurece, dá a volta em todas as casas que têm luz e volta antes do mate. Se alguém falta, ele senta no portão e espera.',
  },
}
const comCachorro = { tipo: 'bicho', bicho: 'ovelheiro' } as const

/** {cachorro} vira o nome que o jogador escolheu. */
export const EVENTOS_DOS_BICHOS: Evento[] = [
  { id: 'cachorroParou', titulo: 'O Cachorro Parou', tipo: 'aleatorio', se: [comCachorro], peso: 2,
    texto: '{cachorro} para no meio da estrada, com o pelo em pé. Na frente não há nada: só a estrada, a cerração e uma porteira aberta que ninguém lembra de ter visto antes.',
    escolhas: [
      op('confiarNoCachorro', 'Confiar no cachorro', 'estrategia', 'incomum', 'sitting-dog',
        ['Dá a volta por fora', 'Consome tempo'], [
          d(1, 'Vocês contornam pelo banhado. Do outro lado, olham para trás. A porteira está fechada e tem alguém do lado de dentro, segurando a tranca, com cara de quem quase conseguiu.', [tempo(2), conf(4), atr('todos', 'coragem', 6)]),
        ]),
      op('passarAPorteira', 'Passar pela porteira', 'combate', 'comum', 'wooden-door',
        ['Mais curto', 'Ele não quer ir'], [
          d(2, 'A porteira bate atrás de vocês. {cachorro} rosna para um lugar vazio, e o lugar vazio dá um passo.', [batalha('mortosDoCampo')]),
          d(1, 'Nada acontece. {cachorro} anda o resto do caminho encostado na tua perna, e mais adiante tu descobres que falta uma bota.', [tempo(-1), atr('todos', 'sanidade', -4)]),
        ]),
      op('mandarBuscar', 'Dizer "busca!"', 'narrativa', 'rara', 'paw',
        ['Ele resolve do jeito dele', 'Pode trazer alguma coisa'], [
          d(2, 'Ele some na cerração, late duas vezes e volta com uma sacola na boca. Está cheia de moedas velhas. {cachorro} abana o rabo, muito satisfeito com a caçada.', [rec('moedas', 28), atr('todos', 'coragem', 5)]),
          d(1, 'Ele volta uma hora depois, mancando e orgulhoso. A cerração foi embora. Vocês dividem com ele o melhor pedaço do charque.', [tempo(1), rec('comida', -1), ameaca(-6)]),
        ]),
    ] },
  { id: 'uivoDoCachorro', titulo: 'Quando Cachorro Uiva', tipo: 'aleatorio', se: [comCachorro, { tipo: 'noite', valor: true }], peso: 2,
    texto: 'Dizem os antigos que, quando cachorro uiva olhando para uma pessoa, é porque a morte já escolheu. {cachorro} está uivando. Olha para um lugar vazio na roda da fogueira.',
    escolhas: [
      op('sentarNoLugar', 'Sentar no lugar vazio', 'sobrenatural', 'rara', 'campfire',
        ['Alguém já estava sentado ali', 'Custa coragem'], [
          d(1, 'Está gelado e cheira a terra. Tu pedes licença e conversas um pouco. Quando {cachorro} para de uivar, a cuia que ninguém serviu está vazia.', [atr('todos', 'coragem', -6), atr('todos', 'corrupcao', -5), rec('prata', 1)]),
        ]),
      op('virarABota', 'Virar uma bota de sola para cima', 'narrativa', 'comum', 'boots',
        ['Simpatia de avó', 'Costuma funcionar'], [
          d(3, 'Ele cala na mesma hora, com cara de ofendido. Alguém ri, e o riso faz mais efeito que a simpatia.', [atr('todos', 'sanidade', 7), atr('todos', 'coragem', 4)]),
          d(1, 'Ele cala. No campo, bem longe, outra coisa continua o uivo de onde ele parou.', [atr('todos', 'coragem', -5)]),
        ]),
      op('seguirOUivo', 'Ver o que ele está vendo', 'combate', 'incomum', 'wolf-howl',
        ['Batalha provável', 'Melhor hoje do que dormindo'], [
          d(3, 'Atrás do lugar vazio, no limite da luz, dois olhos se abrem na altura dos teus.', [batalha('lobisomem')]),
          d(1, 'É só a lua num pedaço de espelho enterrado. {cachorro} cava até tirar e traz para ti.', [rec('prata', 1), atr('todos', 'coragem', 5)]),
        ]),
    ] },
  { id: 'tropilhaSemDono', titulo: 'A Tropilha sem Dono', tipo: 'aleatorio', areas: ['campos', 'ruinas'], peso: 2,
    texto: 'Uma tropilha pasta solta na coxilha, sem marca e sem dono. Na ponta vai um gateado, dourado como capim seco. Do outro lado, sempre sozinho, um lobuno cor de lobo olha para vocês sem piscar.',
    escolhas: [
      op('lacarOGateado', 'Ir atrás do gateado', 'equipamento', 'epica', 'lasso',
        ['Dizem que morre antes de cansar', 'Vocês também vão ter que não cansar'], [
          d(3, 'Três horas de galope. Quem cansa primeiro é o sol. O gateado para, sopra e vem cheirar a mão de quem não desistiu.', [tempo(3), atr('todos', 'energia', -14), item('gateado')], { com: ['domador', 3] }),
          d(2, 'Ele não cansa. Vocês, sim. Do alto da coxilha, a tropilha olha para trás como quem espera a próxima.', [tempo(3), atr('todos', 'energia', -18), atr('todos', 'coragem', 4)]),
        ]),
      op('esperarOLobuno', 'Esperar o lobuno', 'narrativa', 'epica', 'high-grass',
        ['Consome tempo', 'Ele é que escolhe'], [
          d(2, 'Vocês deitam no capim e fingem que não querem nada. Já é tarde quando um focinho escuro empurra o chapéu de alguém. O lobuno escolheu.', [tempo(4), item('lobuno')], { com: ['rastreador', 1] }),
          d(2, 'Ele chega a dez passos, a cinco, a dois. Uma coruja pia, e só fica o capim balançando.', [tempo(4), atr('todos', 'sanidade', 8)]),
        ]),
      op('soltarTropilha', 'Abrir a porteira para eles', 'sobrevivencia', 'incomum', 'horse-head',
        ['Mais adiante tem um cercado', 'Eles não esquecem'], [
          d(1, 'Alguém tinha armado um curral no fim da várzea, com a cerca coberta de pele. Vocês põem abaixo. À noite, a tropilha passa por fora do acampamento, em volta, fazendo guarda.', [tempo(1), ameaca(-6), atr('todos', 'coragem', 10), rep('povo', 5)]),
        ]),
    ] },
  { id: 'canchaReta', titulo: 'Carreira em Cancha Reta', tipo: 'aleatorio', areas: ['campos', 'ruinas'], se: [{ tipo: 'noite', valor: false }], peso: 2,
    texto: 'Duas raias riscadas na terra, meia vila gritando aposta. Um estancieiro alisa o pescoço de um tordilho claro como neblina. Faz dois anos que ninguém ganha dele. Ele olha o cavalo de vocês e tem a delicadeza de não rir.',
    fala: { quem: 'O estancieiro', texto: '— Se ganharem, levam o tordilho. Se perderem, me pagam o susto que dei nele à toa.' },
    escolhas: [
      op('correrACarreira', 'Correr valendo o cavalo', 'equipamento', 'epica', 'horseshoe',
        ['Custa 25 moedas se perder', 'Pode ganhar o tordilho'], [
          d(2, 'Cabeça com cabeça até o laço. No último palmo, o cavalo da Ronda estica o pescoço como quem espia por cima de um muro. O estancieiro entrega a rédea sem dizer palavra.', [item('tordilho'), atr('todos', 'coragem', 10)], { com: ['domador', 2] }),
          d(2, 'O tordilho chega, bebe água, e só então vocês chegam. A vila aplaude mesmo assim.', [rec('moedas', -25), atr('todos', 'sanidade', 5)]),
        ], { tipo: 'recurso', recurso: 'moedas', minimo: 25 }),
      op('apostarNoTordilho', 'Apostar no tordilho', 'estrategia', 'comum', 'two-coins',
        ['Contra outro cavalo', 'Dinheiro quase certo'], [
          d(3, 'Não foi corrida, foi passeio. Vocês dividem as moedas e a fama de quem entende.', [rec('moedas', 22)]),
          d(1, 'Na metade da raia o tordilho para, olha para o mato e não dá mais um passo. Ninguém devolve a aposta. Vai todo mundo embora depressa.', [rec('moedas', -10), atr('todos', 'coragem', -5)]),
        ]),
      op('olharAsRaias', 'Avisar que há rastro na raia', 'narrativa', 'incomum', 'deer-track',
        ['Alguém corre ali de noite', 'O povo escuta'], [
          d(1, 'Entre as marcas de casco há outras, de pé descalço, mais fundas e mais largas. A carreira acaba cedo. O estancieiro, que não é de agradecer, manda um quarto de rês.', [rec('comida', 6), rep('povo', 10)]),
        ]),
      op('soVerACarreira', 'Só assistir', 'sobrevivencia', 'comum', 'rocking-chair',
        ['Uma tarde normal', 'Faz tempo que não tinha uma'], [
          d(1, 'Alguém vende pastel. Alguém briga por meia cabeça de diferença. Por uma tarde inteira o assunto é cavalo.', [tempo(2), atr('todos', 'sanidade', 12), atr('todos', 'coragem', 6)]),
        ]),
    ] },
  { id: 'baioPerdido', titulo: 'O Baio na Madrugada', tipo: 'aleatorio', se: [{ tipo: 'noite', valor: true }], peso: 2,
    texto: 'Um cavalo baio pasta sozinho junto ao fogo de vocês. Não tem marca, nem freio, nem medo. Na crina há um pingo de cera ainda morno. Alguém deve estar procurando por ele.',
    escolhas: [
      op('acenderCotoco', 'Acender um cotoco de vela', 'narrativa', 'epica', 'candle-light',
        ['Avisa o Negrinho onde ele está', 'Consome tempo'], [
          d(3, 'Um guri aparece do outro lado do fogo, faz um carinho no baio e olha para vocês por um tempo. Depois põe a rédea na tua mão e sai a pé, assobiando. A vela não gasta mais.', [tempo(2), item('baioDoNegrinho'), atr('todos', 'sanidade', 5)]),
          d(2, 'Quando a vela apaga, o baio já foi. No lugar dele estão uma faca, um dedal e um anel que alguém da Ronda tinha perdido fazia anos.', [tempo(2), carta('velaDoNegrinho'), conf(6)]),
        ]),
      op('montarOBaio', 'Montar antes que ele fuja', 'equipamento', 'amaldicoada', 'horse-head',
        ['Fica com o cavalo', 'Ele tem dono'], [
          d(1, 'Ele deixa. No meio da noite, vocês escutam um guri chorando no campo, contando cavalos e parando sempre um antes do último.', [item('baioDoNegrinho'), atr('todos', 'corrupcao', 6), atr('todos', 'sanidade', -6), conf(-5)]),
        ]),
      op('soltarOBaio', 'Tocar ele de volta para o campo', 'sobrevivencia', 'comum', 'high-grass',
        ['Não é de vocês', 'Alguém vai saber'], [
          d(1, 'Ele trota até o escuro. De longe vem uma risada de criança, e depois um galope. No outro dia, todos os cavalos da Ronda amanhecem escovados.', [atr('todos', 'coragem', 8), atr('todos', 'energia', 12)]),
        ]),
    ] },
]
