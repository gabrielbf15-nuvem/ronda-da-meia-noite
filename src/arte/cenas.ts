import ARTE from 'virtual:arte'
import type { LocalId } from '../engine/tipos'

export interface Camada {
  img: string
  /** Distância da câmera. 10 é o plano do desenho; maior fica mais longe e se mexe menos. */
  prof: number
  cor?: [number, number, number]
  /** Força, altura da base (0 a 1, de baixo para cima) e altura até o topo do capim. */
  vento?: [number, number, number]
  /** Rola para o lado, em larguras por segundo. */
  corre?: number
  /** Desloca a camada, em pontos do desenho. */
  dx?: number
  dy?: number
  /** Pintura inteira, com céu e chão: altura do horizonte (0 a 1, de baixo para cima), para dar profundidade. */
  horizonte?: number
  /** Sobe a pintura, em alturas da tela. Embaixo o chão continua espelhado. */
  sobe?: number
  /** Oscila como luz de fogueira. */
  treme?: boolean
  /** Chama já pintada, que ondula: centro e base, meia largura e altura, de 0 a 1 e de baixo para cima. */
  chama?: [number, number, number, number]
}
type Depois = { depois: string }
export interface Cena {
  camadas: Camada[]
  fogos?: (Depois & { x: number; y: number; w: number; h: number; prof: number; brilho?: number; soLuz?: boolean })[]
  /** Gente sentada, com a medida em figuras.json. `vira` olha para a esquerda. */
  sentados?: (Depois & { img: string; x: number; y: number; s: number; vira: boolean; prof: number; cor: [number, number, number] })[]
  /** Lampiões acesos, pendurados pela alça. */
  lampioes?: (Depois & { x: number; y: number; h: number; prof: number })[]
  sol?: Depois & { x: number; y: number }
  nevoas?: (Depois & { y: number; h: number; prof: number; cor: string; forca: number })[]
  olhos?: (Depois & { x: number; y: number; s: number; fase: number })[]
  pontos?: (Depois & { tipo: 'faiscas' | 'vagalumes' | 'brasas'; n: number; x: number; y: number; w: number; h: number })[]
  tropa?: Depois & { x: number; y: number; passo: boolean; escala?: number; espaco?: number; cor?: [number, number, number] }
  /** Quinta silhueta ao fundo. Nenhum texto do jogo fala dela. */
  quinto?: Depois & { x: number; y: number; escala: number }
  luta?: Depois & { prof: number }
  chuva?: boolean
  raios?: boolean
  /** Mostra o desenho inteiro, sem cortar as bordas, e segura a câmera. */
  inteira?: boolean
  /** Câmera quase parada, para cenas com figuras em HTML por cima. */
  calma?: boolean
}
export interface OpcoesCena {
  noite?: boolean
  quinto?: boolean
  /** Só o fogo e quem está em volta, sem barraca nem mesa. */
  semPouso?: boolean
  cavaleiros?: number
  /** Quem são os cavaleiros, da frente para trás: `eu` ou a classe do companheiro. */
  tropa?: string[]
  /** Quem está em volta do fogo, pelo id. */
  sentados?: string[]
  /** O ovelheiro da Ronda monta guarda perto do fogo. */
  cachorro?: boolean
  fogo?: boolean
  chuva?: boolean
  /** Peças do acampamento já construídas. */
  campo?: string[]
}

export type Lugar = LocalId | 'campo'

const LUGAR: Record<Lugar, string> = {
  campo: 'lugar-campo',
  estancia: 'lugar-estancia',
  vila: 'lugar-vila',
  acampamentoFarroupilha: 'lugar-farroupilha',
  mata: 'lugar-mata',
  igreja: 'lugar-igreja',
  campoDeBatalha: 'lugar-batalha',
  cemiterio: 'lugar-cemiterio',
  passoDoRio: 'lugar-rio',
  cerro: 'lugar-cerro',
}

const OLHOS_ACAMPAMENTO = ARTE.includes('pintura-acampamento')
  ? [
      { x: 118, y: 462, s: 4, fase: 0 },
      { x: 1590, y: 300, s: 3.4, fase: 0.4 },
      { x: 1872, y: 470, s: 4.2, fase: 0.7 },
    ]
  : [
      { x: 365, y: 742, s: 5, fase: 0 },
      { x: 690, y: 764, s: 3.8, fase: 0.4 },
      { x: 1010, y: 752, s: 3.4, fase: 0.7 },
    ]

/** Olhos no escuro do menu, em pontos do desenho. São um segredo: o toque neles vale. */
export const OLHOS_FOGUEIRA = OLHOS_ACAMPAMENTO

const fogueira = (tipo: 'menu' | 'criacao' | 'acampamento') => (o: OpcoesCena): Cena => {
  const noite = o.noite ?? true
  const cor: Camada['cor'] = noite ? undefined : [1.25, 1.08, 1]
  const peca = (nome: string, prof: number): Camada[] => (o.campo?.includes(nome) ? [{ img: `campo-${nome}`, prof, cor }] : [])
  const gente = tipo === 'criacao' ? 0 : tipo === 'menu' ? 4 : Math.min(4, o.cavaleiros ?? 4)
  const senta = (n: number, prof: number): Camada[] => (gente >= n ? [{ img: `campo-lugar-${n}`, prof, cor, treme: true }] : [])
  const fundo = tipo === 'criacao' ? 'criacao-fundo' : 'acampamento-fundo'
  const fogoX = tipo === 'criacao' ? 960 : 1240
  return {
    calma: tipo === 'criacao',
    camadas: [
      { img: noite ? 'ceu-noite' : 'ceu-dia', prof: 34 },
      { img: fundo, prof: 14, cor },
      ...peca('curral', 13),
      ...peca('barraca', 12),
      ...(tipo === 'acampamento' && !o.semPouso ? [{ img: 'campo-inicio', prof: 11, cor }] : []),
      ...peca('altar', 11),
      ...peca('paiol', 10.6),
      ...senta(3, 10.6),
      ...senta(2, 10.6),
      { img: 'campo-lenha', prof: 10.4, cor, treme: true, dx: fogoX - 1240 },
      ...peca('cozinha', 10),
      ...senta(1, 9),
      ...senta(4, 9),
      { img: 'campo-sombra', prof: 8.8 },
      { img: 'capim-frente', prof: 8, vento: [0.005, 0.02, 0.14] },
    ],
    fogos: [{ depois: 'campo-lenha', x: fogoX, y: 890, w: 230, h: 300, prof: 10.4 }],
    nevoas: [
      { depois: fundo, y: 770, h: 190, prof: 13, cor: noite ? '#8a7a96' : '#d9a06a', forca: 0.34 },
      { depois: 'campo-sombra', y: 960, h: 240, prof: 8.6, cor: '#5d5468', forca: 0.2 },
    ],
    olhos: noite ? OLHOS_ACAMPAMENTO.map((e) => ({ ...e, depois: fundo })) : [],
    pontos: [
      { depois: 'campo-lenha', tipo: 'faiscas', n: 46, x: fogoX, y: 760, w: 330, h: 620 },
      ...(noite ? [{ depois: 'capim-frente', tipo: 'vagalumes' as const, n: 38, x: 960, y: 830, w: 1850, h: 330 }] : []),
    ],
    quinto: o.quinto && tipo === 'acampamento' ? { depois: fundo, x: 1130, y: 792, escala: 0.42 } : undefined,
  }
}

/** Uma `pintura-<lugar>.webp` em public/arte, já com céu e chão, toma o lugar das camadas desenhadas. */
const pintada = (id: string) => ARTE.includes(`pintura-${id}`)
const DIA: Camada['cor'] = [1.7, 1.28, 1.02]
const pintura = (id: string, noite: boolean, chuva = false): Camada => ({
  img: `pintura-${id}`,
  prof: 13,
  horizonte: 0.62,
  cor: chuva ? [0.72, 0.8, 0.9] : noite ? undefined : DIA,
})

const lugarPintado = (id: Lugar) => (o: OpcoesCena): Cena => {
  const chuva = o.chuva ?? false
  const img = `pintura-${id}`
  return {
    // no acampamento, a pintura sobe um pouco para os cavalos pisarem na frente do canhão
    camadas: [{ ...pintura(id, !!o.noite, chuva), sobe: id === 'acampamentoFarroupilha' ? 0.07 : 0 }],
    nevoas: [
      { depois: img, y: 560, h: 200, prof: 12, cor: o.noite ? '#8fa3b6' : '#d9b48a', forca: 0.22 },
      { depois: img, y: 1000, h: 260, prof: 8.6, cor: o.noite ? '#4a5866' : '#a07a58', forca: 0.2 },
    ],
    tropa: { depois: img, x: id === 'acampamentoFarroupilha' ? 900 : 1590, y: 800, passo: false, escala: 0.82, espaco: 205, cor: o.noite ? [1.75, 1.78, 1.88] : [2, 1.78, 1.6] },
    olhos: o.noite ? [{ depois: img, x: 70, y: 690, s: 3.2, fase: 0.2 }, { depois: img, x: 1868, y: 664, s: 3.6, fase: 0.6 }] : [],
    pontos: o.noite && !chuva ? [{ depois: img, tipo: 'vagalumes', n: 16, x: 1200, y: 760, w: 1300, h: 240 }] : [],
    chuva,
    raios: chuva,
  }
}

/** Onde fogueira, lenha e barraca ficariam debaixo dos pés, a pintura sobe na batalha até sobrar chão livre. */
const SOBE: Partial<Record<Lugar, number>> = { acampamentoFarroupilha: 0.24, vila: 0.2, mata: 0.1, campoDeBatalha: 0.1 }

const batalhaPintada = (id: Lugar) => (o: OpcoesCena): Cena => {
  const img = `pintura-${id}`
  const chuva = !!o.chuva && !o.fogo
  return {
    camadas: [{ ...pintura(id, !!o.noite, chuva), sobe: SOBE[id], ...(o.fogo ? { cor: [1.9, 0.95, 0.7] as Camada['cor'] } : {}) }],
    nevoas: [{ depois: img, y: 560, h: 200, prof: 12, cor: o.fogo ? '#ff8a40' : '#8fa3b6', forca: 0.24 }],
    luta: { depois: img, prof: 10 },
    pontos: [{ depois: img, tipo: o.fogo ? 'brasas' : 'vagalumes', n: o.fogo ? 60 : 14, x: 960, y: 560, w: 1900, h: o.fogo ? 800 : 420 }],
    chuva,
    raios: chuva,
  }
}

/** A pintura já traz barraca, carreta e cavalos: cada melhoria comprada pendura um lampião no seu canto. O ponto é o da alça; o último número, a altura. */
const LAMPIOES: [string, number, number, number][] = [['barraca', 1352, 628, 78], ['curral', 1217, 527, 52], ['altar', 1020, 492, 70], ['paiol', 1696, 632, 78], ['cozinha', 1123, 520, 58]]

/** Base do fogo e chama já pintada: as duas pinturas são a mesma cena. Faísca, luz e assentos seguem daqui. */
const FOGO = { x: 1165, y: 837 }
const CHAMA: Camada['chama'] = [0.605, 0.72, 0.03, 0.14]

/** Lugares no chão em volta do fogo, medidos a partir dele, na ordem em que se ocupam. */
const BANCOS = [
  { x: -315, y: 138, s: 2.4, direita: false, prof: 11.6 },
  { x: 395, y: 128, s: 2.4, direita: true, prof: 11.6 },
  { x: -180, y: -47, s: 1.8, direita: false, prof: 12.2 },
  { x: 265, y: -37, s: 1.8, direita: true, prof: 12.2 },
]
/** À esquerda da roda, longe dos botões, olhando para o fogo. */
const CACHORRO = { x: -775, y: 95, s: 2.1, vira: false, prof: 11.7 }
/** Quem foi pintado para sentar à direita do fogo: a lança e a arma ficam do lado de fora da roda. Do outro lado, senta espelhado. */
const PINTADO_A_DIREITA = ['sete', 'firmina', 'tomas', 'bento', 'rosa']
const temAssento = (id: string) => ARTE.includes(`sentado-${id}`)

/** Cada um fica do lado em que foi pintado, se houver lugar; os da frente se ocupam primeiro. */
function sentar(ids: string[]) {
  const livres = [...BANCOS]
  return ids.filter(temAssento).slice(0, BANCOS.length).map((id) => {
    const direita = PINTADO_A_DIREITA.includes(id)
    const banco = livres.find((b) => b.direita === direita) ?? livres[0]!
    livres.splice(livres.indexOf(banco), 1)
    return { ...banco, img: `sentado-${id}`, x: FOGO.x + banco.x, y: FOGO.y + banco.y, vira: banco.direita !== direita }
  })
}

const acampamentoPintado = (o: OpcoesCena): Cena => {
  const noite = o.noite ?? true
  const img = 'pintura-acampamento'
  const cor: [number, number, number] = noite ? [0.92, 0.9, 0.9] : [1.05, 0.95, 0.88]
  const sentados: NonNullable<Cena['sentados']> = sentar(o.sentados ?? []).map((p) => ({ ...p, depois: img, cor }))
  if (o.cachorro) sentados.push({ ...CACHORRO, x: FOGO.x + CACHORRO.x, y: FOGO.y + CACHORRO.y, img: 'bicho-ovelheiro', depois: img, cor })
  return {
    camadas: [{ ...pintura('acampamento', noite), chama: CHAMA }],
    lampioes: LAMPIOES.filter(([nome]) => o.campo?.includes(nome)).map(([, x, y, h]) => ({ depois: img, x, y, h, prof: 12.8 })),
    // os de trás primeiro
    sentados: sentados.sort((a, b) => b.prof - a.prof),
    quinto: o.quinto ? { depois: img, x: 300, y: 400, escala: 0.2 } : undefined,
    // de dia, a lua da pintura vira sol atrás das nuvens
    sol: noite ? undefined : { depois: img, x: 662, y: 140 },
    fogos: [{ depois: img, ...FOGO, w: 130, h: 210, prof: 13, soLuz: true }],
    nevoas: [{ depois: img, y: 470, h: 190, prof: 12.6, cor: noite ? '#8fa3b6' : '#d9b48a', forca: 0.24 }],
    olhos: noite ? OLHOS_ACAMPAMENTO.map((e) => ({ ...e, depois: img })) : [],
    pontos: [
      { depois: img, tipo: 'faiscas', n: 40, x: FOGO.x, y: FOGO.y - 190, w: 240, h: 520 },
      ...(noite ? [{ depois: img, tipo: 'vagalumes' as const, n: 30, x: 960, y: 830, w: 1850, h: 330 }] : []),
    ],
  }
}

/** A tela de início: gente e chama já vêm na pintura; o jogo faz a chama ondular e põe luz, faísca e névoa. */
const menuPintado = (): Cena => {
  const img = 'pintura-menu'
  return {
    camadas: [{ ...pintura('menu', true), chama: CHAMA }],
    fogos: [{ depois: img, ...FOGO, w: 130, h: 210, prof: 13, soLuz: true }],
    nevoas: [{ depois: img, y: 480, h: 150, prof: 13, cor: '#7f97b4', forca: 0.2 }],
    olhos: OLHOS_FOGUEIRA.map((e) => ({ ...e, depois: img })),
    pontos: [
      { depois: img, tipo: 'faiscas', n: 46, x: FOGO.x, y: FOGO.y - 210, w: 230, h: 560 },
      { depois: img, tipo: 'vagalumes', n: 26, x: 960, y: 850, w: 1850, h: 300 },
    ],
  }
}

const lugar = (id: Lugar) => (o: OpcoesCena): Cena => {
  const img = LUGAR[id]
  const chuva = o.chuva ?? false
  const ceu = !o.noite ? 'ceu-dia' : chuva ? 'ceu-tempestade' : 'ceu-noite'
  return {
    camadas: [
      { img: ceu, prof: 34 },
      { img, prof: 13, cor: o.noite ? undefined : [1.75, 1.1, 0.85] },
      { img: 'capim-frio', prof: 8.6, vento: [0.006, 0.06, 0.16], cor: o.noite ? undefined : [1.9, 1.1, 0.8] },
    ],
    nevoas: [{ depois: img, y: 640, h: 230, prof: 11, cor: o.noite ? '#8fb0b6' : '#e2a068', forca: 0.3 }],
    tropa: { depois: img, x: 900, y: 712, passo: false, escala: 0.8, espaco: 200 },
    olhos: o.noite ? [{ depois: img, x: 1190, y: 632, s: 3.4, fase: 0.2 }, { depois: img, x: 1800, y: 640, s: 3.8, fase: 0.6 }] : [],
    pontos: o.noite && !chuva ? [{ depois: img, tipo: 'vagalumes', n: 16, x: 1200, y: 690, w: 1300, h: 170 }] : [],
    chuva,
    raios: chuva,
  }
}

const batalha = (id: Lugar) => (o: OpcoesCena): Cena => {
  const ceu = o.fogo ? 'ceu-fogo' : o.chuva ? 'ceu-tempestade' : o.noite ? 'ceu-noite' : 'ceu-dia'
  const cor: Camada['cor'] = o.fogo ? [2.1, 0.62, 0.42] : o.noite ? undefined : [1.75, 1.1, 0.85]
  return {
    camadas: [
      { img: ceu, prof: 34 },
      { img: LUGAR[id], prof: 15, cor },
      { img: 'chao-batalha', prof: 11, cor: o.fogo ? [2.1, 1.1, 0.9] : [1.2, 1.25, 1.3] },
      { img: 'capim-frente', prof: 8, vento: [0.005, 0.02, 0.14] },
    ],
    nevoas: [{ depois: LUGAR[id], y: 650, h: 220, prof: 13, cor: o.fogo ? '#ff8a40' : '#8fa6b6', forca: 0.28 }],
    luta: { depois: 'chao-batalha', prof: 10 },
    pontos: [{ depois: 'capim-frente', tipo: o.fogo ? 'brasas' : 'vagalumes', n: o.fogo ? 60 : 18, x: 960, y: 500, w: 1900, h: o.fogo ? 800 : 420 }],
    chuva: o.chuva && !o.fogo,
    raios: o.chuva && !o.fogo,
  }
}

const viagem = (o: OpcoesCena): Cena => ({
  camadas: [
    { img: o.noite ? 'pintura-viagem' : 'pintura-viagem-dia', prof: 34 },
    { img: 'viagem-chao', prof: 10.5, corre: 0.06, cor: o.noite ? undefined : [1.35, 1, 0.82] },
    { img: 'viagem-capim', prof: 8.6, corre: 0.12, vento: [0.004, 0.02, 0.16], cor: o.noite ? undefined : [1.35, 1, 0.82] },
  ],
  nevoas: [{ depois: 'viagem-chao', y: 800, h: 200, prof: 11, cor: o.noite ? '#a7a294' : '#f0b070', forca: 0.3 }],
  tropa: { depois: 'viagem-chao', x: 1420, y: 872, passo: true, escala: 1, espaco: 262 },
})

export type NomeCena = 'menu' | 'criacao' | 'acampamento' | 'mapa' | 'viagem' | `lugar:${Lugar}` | `batalha:${Lugar}`

export const CENAS = new Proxy({} as Record<NomeCena, (o: OpcoesCena) => Cena>, {
  get(_, nome: string) {
    const id = nome.split(':')[1] as Lugar
    if (nome.startsWith('lugar:')) return pintada(id) ? lugarPintado(id) : lugar(id)
    if (nome.startsWith('batalha:')) return pintada(id) ? batalhaPintada(id) : batalha(id)
    if (nome === 'viagem') return viagem
    if (nome === 'mapa')
      return (): Cena => ({
        inteira: true,
        camadas: [{ img: 'mapa', prof: 10 }],
        fogos: [{ depois: 'mapa', x: 90, y: 208, w: 46, h: 96, prof: 10, brilho: 13 }],
      })
    if (nome === 'menu' && pintada('menu')) return menuPintado
    if (nome === 'acampamento' && pintada('acampamento')) return acampamentoPintado
    if (nome === 'criacao' && pintada('criacao'))
      return (): Cena => ({
        calma: true,
        camadas: [{ ...pintura('criacao', true), chama: [0.507, 0.245, 0.04, 0.14] }],
        fogos: [{ depois: 'pintura-criacao', x: 974, y: 815, w: 150, h: 190, prof: 13, brilho: 7, soLuz: true }],
        nevoas: [{ depois: 'pintura-criacao', y: 620, h: 200, prof: 12, cor: '#8fa3b6', forca: 0.2 }],
        pontos: [{ depois: 'pintura-criacao', tipo: 'faiscas', n: 40, x: 974, y: 700, w: 260, h: 520 }],
      })
    return fogueira(nome === 'criacao' || nome === 'acampamento' ? nome : 'menu')
  },
})
