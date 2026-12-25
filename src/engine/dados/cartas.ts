import type { Carta, CategoriaCarta, Efeito, EfeitoBatalha, Raridade, UsoCarta } from '../tipos'
import { CARTAS_DOS_LANCEIROS } from './lanceiros'

type Extra = Partial<Pick<Carta, 'custo' | 'efeitos' | 'efeitosBatalha' | 'consumivel' | 'secreta' | 'premio'>>

function carta(
  id: string, nome: string, categoria: CategoriaCarta, raridade: Raridade,
  icone: string, linhas: string[], extra: Extra,
): Carta {
  const usos: UsoCarta[] = []
  if (extra.efeitosBatalha) usos.push('batalha')
  if (extra.efeitos) usos.push('acampamento')
  if (usos.length === 0) usos.push('passiva')
  return { id, nome, categoria, raridade, icone, linhas, usos, ...extra }
}

const b = (...efeitosBatalha: EfeitoBatalha[]) => ({ efeitosBatalha })
const a = (...efeitos: Efeito[]) => ({ efeitos })

const lista: Carta[] = [
  // combate
  carta('cargaFarroupilha', 'Carga Farroupilha', 'combate', 'incomum', 'cavalry',
    ['Cavaleiros causam 50% mais dano', 'Dura oito segundos'],
    { custo: { energia: 15 }, ...b({ tipo: 'forca', alvo: 'aliados', vezes: 1.5, ms: 8000, so: 'montados' }) }),
  carta('balaDePrata', 'Bala de Prata', 'combate', 'rara', 'cannon-ball',
    ['Mais dano contra o sobrenatural', 'Fura a pele do Corpo-Seco'],
    { custo: { municao: 2 }, ...b(
      { tipo: 'converter', alvo: 'aliados', tipoDano: 'prata', ms: 12000 },
      { tipo: 'forca', alvo: 'aliados', vezes: 1.4, ms: 12000, so: 'contraSobrenatural' }) }),
  carta('lacoDeCouro', 'Laço de Couro', 'combate', 'comum', 'lasso',
    ['Imobiliza uma criatura', 'Dura dez segundos, ou cinco num chefe'],
    { custo: { energia: 12 }, ...b({ tipo: 'imobilizar', alvo: 'inimigoFoco', ms: 10000 }) }),
  carta('golpeDeAdaga', 'Golpe de Adaga', 'combate', 'comum', 'bowie-knife',
    ['Um corte certeiro no alvo', 'Causa 35 de dano'],
    { custo: { energia: 8 }, ...b({ tipo: 'dano', alvo: 'inimigoFoco', valor: 35, tipoDano: 'comum' }) }),
  carta('fogoCerrado', 'Fogo Cerrado', 'combate', 'incomum', 'musket',
    ['Todos atiram juntos', 'Fere todos os inimigos'],
    { custo: { municao: 4 }, ...b({ tipo: 'dano', alvo: 'inimigos', valor: 24, tipoDano: 'comum' }) }),
  carta('tochaAcesa', 'Tocha Acesa', 'combate', 'comum', 'torch',
    ['Queima o alvo', 'Nada feito de osso gosta de fogo'],
    { custo: { energia: 8 }, ...b({ tipo: 'dano', alvo: 'inimigoFoco', valor: 32, tipoDano: 'fogo' }) }),
  carta('boleadeiras', 'Boleadeiras', 'combate', 'incomum', 'bolas',
    ['Derruba todos os inimigos', 'Dura três segundos e meio'],
    { custo: { energia: 15 }, ...b({ tipo: 'imobilizar', alvo: 'inimigos', ms: 3500 }) }),
  carta('promessaDeVinganca', 'Promessa de Vingança', 'combate', 'rara', 'broken-heart',
    ['Mais dano por companheiro caído', 'Quem partiu não foi à toa'],
    b({ tipo: 'forca', alvo: 'aliados', vezes: 1.4, ms: 15000, so: 'porMorte' },
      { tipo: 'coragem', alvo: 'aliados', valor: 10 })),
  carta('cargaFinal', 'Carga Final', 'combate', 'epica', 'spears',
    ['Causa 85 de dano no alvo', 'Por cinco segundos, todos se expõem'],
    { custo: { energia: 25 }, ...b(
      { tipo: 'dano', alvo: 'inimigoFoco', valor: 85, tipoDano: 'comum' },
      { tipo: 'vulneravel', alvo: 'aliados', vezes: 1.2, ms: 5000 }) }),

  // estratégia
  carta('fecharOCirculo', 'Fechar o Círculo', 'estrategia', 'comum', 'shield-reflect',
    ['Todos ganham proteção', 'Absorve 16 de dano'],
    { custo: { energia: 10 }, ...b({ tipo: 'escudo', alvo: 'aliados', valor: 16 }) }),
  carta('tocaiaNoCapim', 'Tocaia no Capim', 'estrategia', 'incomum', 'high-grass',
    ['Inimigos recebem 30% mais dano', 'Dura nove segundos'],
    { custo: { energia: 12 }, ...b({ tipo: 'vulneravel', alvo: 'inimigos', vezes: 1.3, ms: 9000 }) }),
  carta('ninguemFicaPraTras', 'Ninguém Fica pra Trás', 'estrategia', 'rara', 'three-friends',
    ['Levanta um companheiro caído', 'Protege quem está mais ferido'],
    { custo: { energia: 20 }, ...b({ tipo: 'levantar' }, { tipo: 'escudo', alvo: 'aliadoMaisFerido', valor: 20 }) }),
  carta('recuarAtirando', 'Recuar Atirando', 'estrategia', 'incomum', 'blunderbuss',
    ['Fere os inimigos', 'E ganha um pouco de proteção'],
    { custo: { municao: 3 }, ...b(
      { tipo: 'dano', alvo: 'inimigos', valor: 14, tipoDano: 'comum' },
      { tipo: 'escudo', alvo: 'aliados', valor: 8 }) }),
  carta('ultimoGalope', 'Último Galope', 'estrategia', 'rara', 'horse-head',
    ['Escapa da batalha', 'Sacrifica uma montaria'],
    b({ tipo: 'fugir' })),
  carta('aceiro', 'Aceiro', 'estrategia', 'comum', 'spade',
    ['Apaga o fogo do chão', 'Todos ganham 8 de proteção'],
    { custo: { energia: 6 }, ...b({ tipo: 'apagarFogo' }, { tipo: 'escudo', alvo: 'aliados', valor: 8 }) }),
  carta('olhoNoAlvo', 'Olho no Alvo', 'estrategia', 'comum', 'targeting',
    ['Todos atacam o mesmo inimigo', 'Ele recebe 35% mais dano'],
    { custo: { energia: 8 }, ...b(
      { tipo: 'focar', ms: 7000 }, { tipo: 'vulneravel', alvo: 'inimigoFoco', vezes: 1.35, ms: 7000 }) }),

  // sobrevivência
  carta('mateCompartilhado', 'Mate Compartilhado', 'sobrevivencia', 'comum', 'coffee-mug',
    ['Recupera a coragem de todos', 'A cuia passa de mão em mão'],
    { ...b({ tipo: 'coragem', alvo: 'aliados', valor: 22 }),
      ...a({ tipo: 'atributo', alvo: 'todos', atributo: 'coragem', valor: 25 }) }),
  carta('fogoDeChao', 'Fogo de Chão', 'sobrevivencia', 'comum', 'campfire',
    ['Recupera a energia de todos', 'Só no acampamento'],
    a({ tipo: 'atributo', alvo: 'todos', atributo: 'energia', valor: 45 })),
  carta('charqueNaMala', 'Charque na Mala', 'sobrevivencia', 'comum', 'meat',
    ['Cura um pouco de cada um', 'Rende comida no acampamento'],
    { ...b({ tipo: 'curar', alvo: 'aliados', valor: 12 }), ...a({ tipo: 'recurso', recurso: 'comida', valor: 4 }) }),
  carta('emplastoDeErvas', 'Emplasto de Ervas', 'sobrevivencia', 'comum', 'herbs-bundle',
    ['Cura quem está mais ferido', 'Recupera 45 de vitalidade'],
    { ...b({ tipo: 'curar', alvo: 'aliadoMaisFerido', valor: 45 }),
      ...a({ tipo: 'atributo', alvo: 'maisFerido', atributo: 'vitalidade', valor: 45 }) }),
  carta('canhaForte', 'Canha Forte', 'sobrevivencia', 'incomum', 'square-bottle',
    ['Dá energia e coragem na hora', 'Cobra um pouco de sanidade'],
    b({ tipo: 'energia', alvo: 'aliados', valor: 25 }, { tipo: 'coragem', alvo: 'aliados', valor: 12 },
      { tipo: 'sanidade', alvo: 'aliados', valor: -6 })),
  carta('sonoSemSonho', 'Sono sem Sonho', 'sobrevivencia', 'incomum', 'night-sleep',
    ['Recupera a sanidade de todos', 'Só no acampamento'],
    a({ tipo: 'atributo', alvo: 'todos', atributo: 'sanidade', valor: 30 })),
  carta('caldoDeOssos', 'Caldo de Ossos', 'sobrevivencia', 'incomum', 'camp-cooking-pot',
    ['Cura 35 de vitalidade de todos', 'Só no acampamento'],
    a({ tipo: 'atributo', alvo: 'todos', atributo: 'vitalidade', valor: 35 })),

  // sobrenatural
  carta('rezaAntiga', 'Reza Antiga', 'sobrenatural', 'rara', 'prayer',
    ['Remove uma maldição', 'Reduz a corrupção de alguém'],
    { ...b({ tipo: 'corrupcao', alvo: 'aliados', valor: -10 }, { tipo: 'dano', alvo: 'inimigos', valor: 14, tipoDano: 'sagrado' }),
      ...a({ tipo: 'atributo', alvo: 'escolhido', atributo: 'corrupcao', valor: -30 },
        { tipo: 'curarTrauma', alvo: 'escolhido' }) }),
  carta('sangueDoJarau', 'Sangue do Jarau', 'sobrenatural', 'amaldicoada', 'bleeding-wound',
    ['Dobra o dano de todos', 'Mas acumula corrupção'],
    b({ tipo: 'forca', alvo: 'aliados', vezes: 2, ms: 10000 }, { tipo: 'corrupcao', alvo: 'aliados', valor: 9 })),
  carta('pactoComASalamanca', 'Pacto com a Salamanca', 'sobrenatural', 'amaldicoada', 'salamander',
    ['Ressuscita um companheiro', 'O preço vem depois'],
    { consumivel: true, ...a({ tipo: 'ressuscitar' }, { tipo: 'carta', carta: 'marcaDoJarau' },
      { tipo: 'agendar', evento: 'precoDaSalamanca', viagens: 1 }) }),
  carta('aguaBenta', 'Água Benta', 'sobrenatural', 'incomum', 'holy-water',
    ['Queima o que já morreu', 'Causa 42 de dano sagrado'],
    b({ tipo: 'dano', alvo: 'inimigoFoco', valor: 42, tipoDano: 'sagrado' })),
  carta('velaDoNegrinho', 'Vela do Negrinho', 'sobrenatural', 'rara', 'candle-light',
    ['O Negrinho acha o que se perdeu', 'Revela uma pista e afasta o mal'],
    { consumivel: true, ...a({ tipo: 'pista', sobre: 'general', valor: 1 }, { tipo: 'ameaca', valor: -8 }) }),
  carta('salmoDaMadrugada', 'Salmo da Madrugada', 'sobrenatural', 'lendaria', 'sun-priest',
    ['Luz sagrada em todos os inimigos', 'Cura e encoraja a Ronda'],
    { custo: { energia: 20 }, ...b(
      { tipo: 'dano', alvo: 'inimigos', valor: 36, tipoDano: 'sagrado' },
      { tipo: 'curar', alvo: 'aliados', valor: 15 }, { tipo: 'coragem', alvo: 'aliados', valor: 15 }) }),
  carta('olhoDeBoitata', 'Olho de Boitatá', 'sobrenatural', 'epica', 'snake-tongue',
    ['Fogo azul em todos os inimigos', 'Quem olha se corrompe'],
    b({ tipo: 'dano', alvo: 'inimigos', valor: 40, tipoDano: 'fogo' }, { tipo: 'corrupcao', alvo: 'aliados', valor: 4 })),
  carta('vozDosMortos', 'Voz dos Mortos', 'sobrenatural', 'amaldicoada', 'ghost',
    ['Conta um segredo de Tomás', 'Todos perdem sanidade'],
    { consumivel: true, ...a({ tipo: 'pista', sobre: 'tomas', valor: 1 },
      { tipo: 'atributo', alvo: 'todos', atributo: 'sanidade', valor: -15 }) }),
  carta('lugarVago', 'Lugar Vago', 'sobrenatural', 'amaldicoada', 'half-dead',
    ['Levanta um companheiro caído', 'Ele volta sem laços e sem lembrar de ti'],
    { consumivel: true, secreta: true, ...b({ tipo: 'lugarVago' }) }),

  // narrativa
  carta('palavraDeTomas', 'Palavra de Tomás', 'narrativa', 'comum', 'talk',
    ['Aumenta a confiança de todos', 'Só no acampamento'],
    { consumivel: true, ...a({ tipo: 'confianca', alvo: 'todos', valor: 10 }) }),
  carta('cartaExtraviada', 'Carta Extraviada', 'narrativa', 'rara', 'envelope',
    ['Uma ordem militar de 1828', 'Revela uma pista do General'],
    { consumivel: true, ...a({ tipo: 'pista', sobre: 'general', valor: 1 }) }),
  carta('historiaDeGalpao', 'História de Galpão', 'narrativa', 'incomum', 'open-book',
    ['Recupera coragem e sanidade', 'Só no acampamento'],
    a({ tipo: 'atributo', alvo: 'todos', atributo: 'coragem', valor: 15 },
      { tipo: 'atributo', alvo: 'todos', atributo: 'sanidade', valor: 12 })),
  carta('boatoNaVenda', 'Boato na Venda', 'narrativa', 'comum', 'conversation',
    ['O povo fala bem da Ronda', 'Rende algumas moedas'],
    { consumivel: true, ...a({ tipo: 'reputacao', faccao: 'povo', valor: 10 }, { tipo: 'recurso', recurso: 'moedas', valor: 15 }) }),

  // recrutamento
  carta('recadoNaEstrada', 'Recado na Estrada', 'recrutamento', 'rara', 'scroll-unfurled',
    ['Alguém novo chega à fogueira', 'Não custa nada'],
    { consumivel: true, ...a({ tipo: 'recrutar', personagem: 'qualquer' }) }),
  carta('vizinhoArmado', 'Vizinho Armado', 'recrutamento', 'incomum', 'musket',
    ['Um morador atira do escuro', 'Causa 45 de dano'],
    b({ tipo: 'dano', alvo: 'inimigoFoco', valor: 45, tipoDano: 'comum' })),
  carta('juramentoDaRonda', 'Juramento da Ronda', 'recrutamento', 'lendaria', 'hand-of-god',
    ['Todos lutam com mais força', 'Ninguém foge enquanto lembrar'],
    b({ tipo: 'forca', alvo: 'aliados', vezes: 1.35, ms: 15000 }, { tipo: 'coragem', alvo: 'aliados', valor: 40 })),

  // equipamento
  carta('adagaDePrata', 'Adaga de Prata', 'equipamento', 'rara', 'plain-dagger',
    ['Vira equipamento na barraca', 'Arma que fere o sobrenatural'],
    { consumivel: true, ...a({ tipo: 'item', item: 'adagaPrata' }) }),
  carta('ponchoBento', 'Poncho Bento', 'equipamento', 'incomum', 'poncho',
    ['Vira equipamento na barraca', 'Quem veste sente menos medo'],
    { consumivel: true, ...a({ tipo: 'item', item: 'poncho' }) }),
  carta('cavaloCrioulo', 'Cavalo Crioulo', 'equipamento', 'incomum', 'horse-head',
    ['Vira montaria no curral', 'Investida mais forte'],
    { consumivel: true, ...a({ tipo: 'item', item: 'crioulo' }) }),
  carta('polvoraSeca', 'Pólvora Seca', 'equipamento', 'comum', 'powder-bag',
    ['Ganha munição', 'Vale em batalha e no acampamento'],
    { consumivel: true, ...b({ tipo: 'municao', valor: 10 }), ...a({ tipo: 'recurso', recurso: 'municao', valor: 14 }) }),

  // prêmios das missões secundárias
  carta('latidoNoEscuro', 'Latido no Escuro', 'estrategia', 'rara', 'sitting-dog',
    ['O cachorro acha o ponto fraco', 'Todos atacam o mesmo inimigo'],
    { premio: true, ...b({ tipo: 'focar', ms: 8000 }, { tipo: 'vulneravel', alvo: 'inimigoFoco', vezes: 1.45, ms: 8000 }) }),
  carta('assobioDoNico', 'Assobio do Nico', 'estrategia', 'rara', 'whistle',
    ['Três notas e mais uma', 'Os inimigos param por quatro segundos'],
    { premio: true, custo: { energia: 10 }, ...b({ tipo: 'imobilizar', alvo: 'inimigos', ms: 4000 }, { tipo: 'coragem', alvo: 'aliados', valor: 8 }) }),
  carta('cartaDaViuva', 'Carta Lida em Voz Alta', 'narrativa', 'rara', 'open-book',
    ['Lembra por que se volta para casa', 'Vale em batalha e no acampamento'],
    { premio: true, ...b({ tipo: 'coragem', alvo: 'aliados', valor: 26 }, { tipo: 'sanidade', alvo: 'aliados', valor: 8 }),
      ...a({ tipo: 'atributo', alvo: 'todos', atributo: 'sanidade', valor: 18 }, { tipo: 'confianca', alvo: 'todos', valor: 4 }) }),
  carta('toqueDeFinados', 'Toque de Finados', 'sobrenatural', 'epica', 'ringing-bell',
    ['O sino da capela, de tão longe', 'Dano sagrado em todos os inimigos'],
    { premio: true, custo: { energia: 15 }, ...b({ tipo: 'dano', alvo: 'inimigos', valor: 34, tipoDano: 'sagrado' }) }),
  carta('toqueDeSilencio', 'Toque de Silêncio', 'estrategia', 'rara', 'bugle-call',
    ['Os dois lados baixam a cabeça', 'Protege e acalma a Ronda'],
    { premio: true, custo: { energia: 10 }, ...b({ tipo: 'escudo', alvo: 'aliados', valor: 18 }, { tipo: 'coragem', alvo: 'aliados', valor: 12 }) }),
  carta('terraDaCoveira', 'Terra da Coveira', 'sobrevivencia', 'rara', 'tombstone',
    ['Um punhado no bolso de cada um', 'Cura todos e alivia a corrupção'],
    { premio: true, ...b({ tipo: 'curar', alvo: 'aliados', valor: 20 }, { tipo: 'corrupcao', alvo: 'aliados', valor: -4 }) }),

  // destino: o baralho das decisões
  carta('dividaDeSangue', 'Dívida de Sangue', 'destino', 'epica', 'handcuffed',
    ['Um soldado te deve a vida', 'Uma patrulha vai te deixar passar'], {}),
  carta('covardia', 'Covardia', 'destino', 'amaldicoada', 'run',
    ['Alguém ficou para trás', 'A Ronda confia menos em ti'], {}),
  carta('gratidao', 'Gratidão', 'destino', 'rara', 'shaking-hands',
    ['Uma família foi salva', 'Descansar não gasta comida'], {}),
  carta('procurado', 'Procurado', 'destino', 'amaldicoada', 'wanted-reward',
    ['Há um preço pela tua cabeça', 'Contra gente armada, vem um caçador a mais'], {}),
  carta('misericordia', 'Misericórdia', 'destino', 'lendaria', 'paw',
    ['Uma criatura foi poupada', 'Ela ajuda quando alguém cair'], {}),
  carta('marcaDoJarau', 'Marca do Jarau', 'destino', 'amaldicoada', 'cursed-star',
    ['Mais 20% de dano para todos', 'Cada batalha corrompe um pouco'], {}),
  carta('independente', 'Independente', 'destino', 'epica', 'crossroad',
    ['Desobedeceste a Tomás', 'Abre caminhos que ele escondia'], {}),
  carta('cinzasDaEstancia', 'Cinzas da Estância', 'destino', 'amaldicoada', 'burning-embers',
    ['Tu queimaste uma casa com gente', 'O povo cobra mais caro'], {}),
  ...CARTAS_DOS_LANCEIROS,
]

export const CARTAS: Record<string, Carta> = Object.fromEntries(lista.map((c) => [c.id, c]))
export const CARTAS_DE_DESTINO = lista.filter((c) => c.categoria === 'destino').map((c) => c.id)

/** Jogadas sempre disponíveis; não fazem parte da coleção. */
export const TATICAS: Record<string, Carta & { classes?: string[] }> = {
  interceptar: { ...carta('interceptar', 'Interceptar', 'estrategia', 'comum', 'shield-bash',
    ['O Lanceiro protege os outros', 'Recebe parte do dano'],
    { custo: { energia: 6 }, ...b({ tipo: 'proteger', ms: 6000 }) }), classes: ['lanceiro'] },
  lacar: { ...carta('lacar', 'Laçar', 'estrategia', 'comum', 'lasso',
    ['O Domador imobiliza a criatura', 'Consome energia'],
    { custo: { energia: 15 }, ...b({ tipo: 'imobilizar', alvo: 'inimigoFoco', ms: 5000 }) }), classes: ['domador'] },
  disparar: carta('disparar', 'Disparar', 'estrategia', 'comum', 'cannon-ball',
    ['Todos concentram os ataques', 'Consome munição'],
    { custo: { municao: 3 }, ...b({ tipo: 'dano', alvo: 'inimigoFoco', valor: 26, tipoDano: 'comum' }, { tipo: 'focar', ms: 5000 }) }),
  benzer: { ...carta('benzer', 'Benzer', 'estrategia', 'comum', 'healing',
    ['A Benzedeira cura um ferido', 'Consome energia'],
    { custo: { energia: 12 }, ...b({ tipo: 'curar', alvo: 'aliadoMaisFerido', valor: 24 }) }), classes: ['benzedeira'] },
  firmar: carta('firmar', 'Firmar o Pé', 'estrategia', 'comum', 'footprint',
    ['A Ronda respira fundo', 'Recupera coragem e energia'],
    b({ tipo: 'coragem', alvo: 'aliados', valor: 10 }, { tipo: 'energia', alvo: 'aliados', valor: 8 })),
}

export const CARTAS_INICIAIS = [
  'lacoDeCouro', 'golpeDeAdaga', 'golpeDeAdaga', 'tochaAcesa', 'fecharOCirculo',
  'mateCompartilhado', 'emplastoDeErvas', 'fogoDeChao', 'olhoNoAlvo',
]
