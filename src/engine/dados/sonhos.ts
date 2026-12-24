import type { Evento } from '../tipos'
import { atr, conf, d, op, pista, semBriga } from './atalhos'

/*
 * Os sonhos de 1828. Em cada parada, na primeira noite de sono, o jogador sonha com as mãos de outra pessoa:
 * o estafeta que levava a ordem de paz. Nenhuma escolha muda o que ele fez. O nome dele nunca é dito aqui.
 */
const sonhos: Evento[] = [
  { id: 'sonhoDaOrdem', titulo: 'Sonho: a Ordem', tipo: 'sonho',
    texto: 'Tu dormes, e no sonho as tuas mãos são de outra pessoa. É noite, em 1828. Um oficial com febre fecha um papel com lacre e não olha para ti. Lá fora, um cavalo já está encilhado.',
    fala: { quem: 'O oficial', texto: '— Vai sem parar. Cada hora tua custa uma fileira deles.' },
    escolhas: [
      op('contraALuz', 'Olhar o papel contra a luz', 'estrategia', 'rara', 'envelope',
        ['Revela uma pista', 'Custa sanidade'], [
          d(1, 'Só dá para ler uma palavra antes de o sonho apagar: "Cessem". Tu acordas com lacre debaixo das unhas.', [pista('general'), atr('todos', 'sanidade', -4)]),
        ]),
      op('perguntarQuantoFalta', 'Perguntar quanto falta', 'narrativa', 'comum', 'talk',
        ['Ele sabe a distância', 'Dá coragem'], [
          d(1, '— Falta alguém que chegue — ele responde. E tu acordas com vontade de andar.', [atr('todos', 'coragem', 8)]),
        ]),
      op('montarDepressa', 'Montar e partir', 'combate', 'incomum', 'cavalry',
        ['O sonho anda mais depressa', 'Cansa como se fosse verdade'], [
          d(1, 'O vento, o casco, o papel batendo no peito. De manhã, as tuas pernas doem de uma cavalgada que tu não fizeste.', [atr('todos', 'energia', -6), atr('todos', 'coragem', 6), atr('todos', 'sanidade', 5)]),
        ]),
    ] },
  { id: 'sonhoDoCavalo', titulo: 'Sonho: o Cavalo', tipo: 'sonho',
    texto: 'A estrada outra vez, e as mãos que não são tuas. O cavalo tropeça e não levanta mais. Faltam nove léguas. De uma casa na beira do caminho vem cheiro de pão e uma luz na janela.',
    escolhas: [
      op('seguirAPe', 'Seguir a pé', 'sobrevivencia', 'rara', 'walking-boot',
        ['Revela uma pista de Tomás', 'Cansa a Ronda'], [
          d(1, 'Tu andas a noite inteira. Quando o sonho clareia, estás de novo na frente da casa. Quem viveu isso primeiro não seguiu a pé. Do outro lado da fogueira, Tomás está acordado, olhando para as botas.', [pista('tomas'), atr('todos', 'energia', -10)]),
        ]),
      op('baterNaCasa', 'Bater na porta', 'narrativa', 'comum', 'wooden-door',
        ['Descansa', 'Alguém vai perguntar da pressa'], [
          d(1, 'Dão pão, cama e uma pergunta: — O senhor não tem pressa? No sonho, alguém diz que não. Tu acordas com o gosto do pão e com vergonha.', [atr('todos', 'energia', 12), atr('todos', 'sanidade', -4)]),
        ]),
      op('ficarComOCavalo', 'Ficar com o cavalo', 'narrativa', 'incomum', 'horse-head',
        ['Ele não merecia morrer só'], [
          d(1, 'Ele morre com a cabeça no teu colo. De manhã, os cavalos da Ronda estão todos em volta de ti, parados, sem pastar.', [atr('todos', 'sanidade', 6), atr('todos', 'coragem', 4)]),
        ]),
    ] },
  { id: 'sonhoDaJanela', titulo: 'Sonho: a Janela', tipo: 'sonho',
    texto: 'Faz três dias que o papel está debaixo do travesseiro, numa casa que não é tua. Pela janela passa uma tropa a caminho do Jarau, cantando. Um dos soldados te vê e acena.',
    escolhas: [
      op('gritarQueAcabou', 'Gritar que acabou', 'narrativa', 'epica', 'human-ear',
        ['Revela uma pista de Tomás', 'Custa muita sanidade'], [
          d(1, 'A voz não sai. Nunca saiu. A tropa dobra a coxilha, e a cantoria vai ficando pequena. Quando tu acordas, Tomás está assobiando a mesma música, sem perceber.', [pista('tomas'), atr('todos', 'sanidade', -9)]),
        ]),
      op('fecharAJanela', 'Fechar a janela', 'destino', 'incomum', 'brick-wall',
        ['Foi o que ele fez', 'Pesa em quem vê'], [
          d(1, 'A mão que não é tua fecha a janela bem devagar, para não fazer barulho. É a coisa mais triste que tu já viste alguém fazer. De manhã, tu serves o mate de Tomás primeiro.', [atr('todos', 'coragem', -5), conf(7)]),
        ]),
      op('contarOsSoldados', 'Contar quantos são', 'estrategia', 'rara', 'spyglass',
        ['Revela uma pista do General', 'Custa sanidade'], [
          d(1, 'Tu perdes a conta em setecentos. Na frente vai um general a cavalo, de barba feita, que olha o relógio e depois a estrada. Ele está esperando alguém.', [pista('general'), atr('todos', 'sanidade', -5)]),
        ]),
    ] },
  { id: 'sonhoDoAmanhecer', titulo: 'Sonho: o Amanhecer', tipo: 'sonho',
    texto: 'O último sonho é curto. O campo está cheio, e ninguém está de pé. No meio, um general sentado numa cadeira de campanha olha para a estrada. Ele te vê chegar e não parece zangado.',
    fala: { quem: 'O General', texto: '— O senhor traz alguma coisa para mim?' },
    escolhas: [
      op('procurarOPapel', 'Procurar o papel', 'destino', 'epica', 'poncho',
        ['Revela uma pista de Tomás', 'Custa sanidade'], [
          d(1, 'As mãos procuram dentro do poncho e não acham. O papel ficou com o dono delas, e ele está acordado, do outro lado da fogueira, segurando a gola com força.', [pista('tomas'), atr('todos', 'sanidade', -7)]),
        ]),
      op('dizerQueNao', 'Dizer que não', 'narrativa', 'comum', 'talk',
        ['A verdade', 'Ele não vai gritar'], [
          d(1, '— Então eu espero mais um pouco — ele diz, com toda a educação, e cruza as pernas. Tu acordas sem medo dele. Quase com pena.', [atr('todos', 'coragem', 14)]),
        ]),
      op('esperarComEle', 'Sentar e esperar com ele', 'sobrenatural', 'rara', 'skull-crossed-bones',
        ['Revela uma pista do General', 'Alguma coisa fica em ti'], [
          d(1, 'Vocês olham a estrada juntos. Ele conta dos filhos. Quando amanhece de verdade, tu ainda sentes o frio da cadeira.', [pista('general'), atr('aleatorio', 'corrupcao', 6)]),
        ]),
    ] },
]

export const SONHOS = sonhos.map((e) => ({ ...e, escolhas: e.escolhas.map(semBriga) }))
