import type { Aparencia, ClasseInicial } from '../../engine/protagonista'
import {
  bola, brilho, caixa, em, girar, iluminar, linha, mancha, membro, novaTela, poligono, recortar, type Ctx, type P,
} from './traco'

/** Combate é a pose da batalha. Repouso é de pé, para a fogueira e os diálogos. */
export type Pose = 'combate' | 'repouso'
export interface Figura {
  canvas: HTMLCanvasElement
  w: number
  h: number
  /** Onde ficam os pés, em fração da largura. */
  pe: number
  escala: number
}

export interface Cor { nome: string; cor: string }
export const PELES: readonly Cor[] = [
  { nome: 'Pele muito clara', cor: '#e8b998' }, { nome: 'Pele clara', cor: '#d39b72' }, { nome: 'Pele morena clara', cor: '#b5794f' },
  { nome: 'Pele morena', cor: '#965d3a' }, { nome: 'Pele escura', cor: '#6f4229' }, { nome: 'Pele muito escura', cor: '#4b2b1d' },
]
export const CORES_CABELO: readonly Cor[] = [
  { nome: 'Preto', cor: '#1d1512' }, { nome: 'Castanho', cor: '#4b2a18' }, { nome: 'Ruivo', cor: '#8a3c1a' },
  { nome: 'Loiro', cor: '#b98a45' }, { nome: 'Grisalho', cor: '#a39c8e' },
]
export interface Pano extends Cor { escuro: string; barra: string }
export const ROUPAS: readonly Pano[] = [
  { nome: 'Vermelho farroupilha', cor: '#94291d', escuro: '#4a1511', barra: '#e0b96a' },
  { nome: 'Azul da noite', cor: '#3f5078', escuro: '#1f2942', barra: '#d8c7a4' },
  { nome: 'Verde de erva-mate', cor: '#4a6a4a', escuro: '#25382a', barra: '#cdbb8a' },
  { nome: 'Marrom de couro', cor: '#75502f', escuro: '#3a2617', barra: '#cbbd9c' },
  { nome: 'Cinza de lã', cor: '#6b6570', escuro: '#37333c', barra: '#a92b1c' },
  { nome: 'Amarelo de barro', cor: '#b1843a', escuro: '#5e421c', barra: '#5e1c14' },
]

export interface Tinta {
  a: Aparencia
  pele: string
  cabelo: string
  pano: Pano
}
const BOTA = '#241814', BOTA_LONGE = '#1c1310', CAMISA = '#d2c29c', MADEIRA = '#7a5836'

/** Mistura duas cores #rrggbb. */
export function tom(a: string, b: string, t: number) {
  const n = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16)
  return `#${[1, 3, 5].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, '0')).join('')}`
}

// ------------------------------------------------------------------ cabeça

/** Olha para a direita. A origem é o meio do rosto; o pescoço desce até y = 22. */
export function cabeca(c: Ctx, t: Tinta, lenco: string | null) {
  const { a, pele, cabelo } = t
  const mulher = a.corpo === 'mulher'
  const sombra = tom(pele, '#1a0c08', 0.32)
  const cabeloLongo = a.cabelo === 'longo' && a.cobertura !== 'xale'
  if (cabeloLongo) mancha(c, [[-8, -13], [-14, -4], [-16, 12], [-21, 30], [-10, 35], [1, 27], [-1, 8]], cabelo, 0.8)

  poligono(c, [[-8, 4], [5, 9], [6, 24], [-10, 24]], sombra)
  // perfil: testa, nariz, lábios, queixo, mandíbula e nuca
  const q = mulher ? 0 : 1
  const rosto: P[] = [
    [-10, -9], [-4, -14], [4, -14], [9, -10], [10, -5], [10, -2.5], [13, 1.2 + q * 0.4], [14 + q, 3], [11.4, 4.6], [12.6, 6.4], [11.4, 7.6],
    [12, 9.4], [10.4, 11], [10 + q, 13.6], [7, 15.6 + q], [1, 13.5 + q], [-5, 9], [-10, 4],
  ]
  mancha(c, rosto, pele, 0.45)
  c.save()
  recortar(c, rosto, 0.45)
  mancha(c, [[-14, -16], [-3, -16], [-1, -4], [1, 5], [5, 12], [3, 20], [-14, 20]], tom(pele, '#1a0c08', 0.2), 0.6)
  c.restore()

  // olho e sobrancelha
  poligono(c, [[4.6, -2], [7.2, -3.4], [9.4, -2.2], [7.2, -1.2]], '#efe2c8')
  bola(c, 7.7, -2.2, 1.15, '#1a0e0a')
  linha(c, [[4.2, -2.1], [6.8, -3.7], [9.5, -2.7]], mulher ? 1 : 0.8, '#1a0e0a')
  linha(c, [[3.6, -5.2], [6.6, -6.6], [9.8, -5.6]], mulher ? 1.2 : 1.9, a.corCabelo === 4 ? '#8d8578' : tom(cabelo, '#140c0a', 0.35))
  linha(c, [[8.6, 7.2], [12, 7]], 0.9, mulher ? '#7d2a20' : sombra)
  if (mulher) linha(c, [[9.8, 6.1], [12.1, 6.2]], 1.3, '#a34434')

  if (!mulher && a.barba !== 'nenhuma') {
    const pelo = tom(cabelo, '#140c0a', 0.12)
    if (a.barba === 'cheia')
      mancha(c, [[-5, 0], [-2.4, 4], [3, 6.4], [8, 4.4], [12.6, 5], [12.2, 6.6], [8, 7.4], [11.8, 9], [12.4, 15], [6, 22], [-2, 17], [-6, 9]], pelo, 0.6)
    else mancha(c, [[3.4, 9.4], [6, 5.4], [10, 4], [13.4, 5.2], [12, 6.8], [8.4, 7.4], [6, 10.6]], pelo, 0.7)
  }

  // cabelo por cima da cabeça
  if (a.cobertura !== 'xale') {
    if (a.cabelo === 'raspado') {
      c.save()
      recortar(c, rosto, 0.45)
      c.globalAlpha = 0.45
      mancha(c, [[-13, -18], [8, -18], [8, -10.5], [2, -9], [-1.6, -3], [-3, 3], [-13, 5]], cabelo, 0.5)
      c.restore()
    } else {
      mancha(c, [[-11, 5], [-13.4, -5], [-9, -15], [0, -18.4], [8, -15.4], [11, -9.6], [6, -10], [1.4, -8.4], [-0.6, -3], [-1.4, 2.4], [-5, 0], [-6, 8]], cabelo, 0.7)
      linha(c, [[-9, -9], [-2, -14.6], [6, -13]], 0.9, tom(cabelo, '#ffffff', 0.16))
      if (cabeloLongo) mancha(c, [[-3, -7], [0, -2], [-3, 10], [-5, 24], [-13, 26], [-12, 6]], cabelo, 0.7)
    }
    if (a.cabelo === 'tranca') {
      const claro = tom(cabelo, '#ffffff', 0.13)
      for (let i = 0; i < 6; i++) bola(c, -12.4 - Math.sin(i * 0.6) * 2.6, 7 + i * 6.2, 4.8 - i * 0.36, i % 2 ? claro : cabelo, 4.4, 0.5 - (i % 2))
      linha(c, [[-14.6, 41], [-11.6, 41.6]], 3, '#a92b1c')
      mancha(c, [[-15, 42], [-11, 42], [-11.6, 50], [-14.4, 50]], cabelo, 0.6)
    }
  }
  if (a.cobertura === 'nada' || a.cobertura === 'vincha' || a.cabelo === 'raspado' && a.cobertura === 'chapeu') bola(c, -2.6, 0.4, 2.5, pele, 3.5, 0.2), bola(c, -2.4, 0.6, 1.2, sombra, 2, 0.2)

  if (lenco && a.cobertura !== 'xale') {
    poligono(c, [[-11, 15.5], [8, 17], [6, 24], [-10, 25]], lenco)
    poligono(c, [[3, 20], [11, 34], [2, 31]], tom(lenco, '#1a0c08', 0.18))
  }

  if (a.cobertura === 'chapeu') chapeu(c, 0, -9.4)
  if (a.cobertura === 'vincha') {
    linha(c, [[-13, -5], [-3, -8.6], [9.8, -8.6]], 4, '#a92b1c')
    poligono(c, [[-12, -6], [-22, 4], [-17, 5]], '#a92b1c')
    poligono(c, [[-12, -5], [-18, 11], [-13.6, 9]], '#7e1a14')
  }
  if (a.cobertura === 'xale') {
    const pano = xaleCor(t)
    c.beginPath()
    c.moveTo(8.4, -13)
    c.bezierCurveTo(2, -23, -14, -20, -16, -6)
    c.bezierCurveTo(-18, 8, -23, 18, -26, 28)
    c.lineTo(12, 30)
    c.bezierCurveTo(9, 20, 1, 15, 0, 5)
    c.bezierCurveTo(-1, -4, 3, -9, 8.4, -13)
    c.fillStyle = pano
    c.fill()
    linha(c, [[-12, -4], [-11, 10], [-14, 25]], 1.6, tom(pano, '#1a0c08', 0.3))
    linha(c, [[-5, 8], [-3, 18], [4, 27]], 1.6, tom(pano, '#1a0c08', 0.3))
  }
}

export const xaleCor = (t: Tinta) => tom('#dccba8', t.pano.cor, 0.12)

function chapeu(c: Ctx, x: number, y: number) {
  em(c, x, y, 0, () => {
    const cor = '#2f2427'
    c.fillStyle = cor
    c.beginPath()
    c.moveTo(-13, -1)
    c.bezierCurveTo(-13, -14, -11, -19, -6, -19)
    c.quadraticCurveTo(0, -16.5, 6, -19)
    c.bezierCurveTo(11, -19, 13, -13, 13, -1)
    c.fill()
    c.fillStyle = '#8c2a1f'
    c.fillRect(-13, -6, 26, 4)
    c.fillStyle = cor
    c.beginPath()
    c.moveTo(-29, 0)
    c.bezierCurveTo(-18, -5, 18, -5, 29, 0)
    c.bezierCurveTo(20, 5, -20, 5, -29, 0)
    c.fill()
  })
}

// ------------------------------------------------------------------ corpo

export const mao = (c: Ctx, x: number, y: number, t: Tinta) => bola(c, x, y, 4.7, t.pele)

/** De pé: bombacha e botas. */
function pernas(c: Ctx, abertura: number, cor: string) {
  for (const [x, bota] of [[-9 - abertura, BOTA_LONGE], [10 + abertura, BOTA]] as const) {
    membro(c, [[x * 0.7, -82, 20], [x * 0.95, -54, 25], [x, -32, 13]], bota === BOTA ? cor : tom(cor, '#140c0a', 0.25))
    membro(c, [[x, -34, 12], [x, -10, 9.5], [x + 1, -4, 10]], bota)
    poligono(c, [[x - 6, 0], [x - 5, -9], [x + 5, -9], [x + 15, -3], [x + 15, 0]], bota)
  }
}
/** Um passo à frente: `tras` e `frente` dizem onde cai cada pé. */
function passada(c: Ctx, tras: number, frente: number, cor: string) {
  for (const [quadril, x, bota, k] of [[-8, tras, BOTA_LONGE, 0.55], [8, frente, BOTA, 0.5]] as const) {
    const joelho = quadril + (x - quadril) * k + (x > 0 ? 7 : 3)
    membro(c, [[quadril, -80, 21], [joelho, -44, 19], [joelho + (x - joelho) * 0.35, -30, 12]], bota === BOTA ? cor : tom(cor, '#140c0a', 0.25))
    membro(c, [[joelho + (x - joelho) * 0.3, -32, 12], [x, -9, 9.5], [x + 1, -4, 10]], bota)
    poligono(c, [[x - 6, 0], [x - 5, -9], [x + 5, -9], [x + 15, -3], [x + 15, 0]], bota)
  }
}
/** Um joelho no chão. O tronco, desenhado depois, desce 34. */
function ajoelhar(c: Ctx, cor: string) {
  membro(c, [[-4, -46, 24], [-20, -24, 24], [-24, -9, 15]], tom(cor, '#140c0a', 0.25))
  membro(c, [[-24, -8, 13], [-46, -6, 10], [-58, -6, 9]], BOTA_LONGE)
  membro(c, [[4, -46, 24], [34, -46, 22], [38, -34, 14]], cor)
  membro(c, [[38, -36, 12], [37, -12, 10], [38, -5, 10]], BOTA)
  poligono(c, [[31, 0], [32, -9], [42, -9], [53, -3], [53, 0]], BOTA)
}

export function dobras(c: Ctx, de: number, ate: number, xs: readonly number[], abre: number) {
  c.strokeStyle = 'rgba(0,0,0,.28)'
  c.lineWidth = 2
  for (const x of xs) {
    c.beginPath()
    c.moveTo(x * 0.4, de)
    c.quadraticCurveTo(x * 0.9, (de + ate) / 2, x * abre, ate)
    c.stroke()
  }
}

export function poncho(c: Ctx, forma: readonly P[], pano: Pano, faixas = -92) {
  c.save()
  recortar(c, forma, 0.8)
  c.fillStyle = pano.cor
  c.fillRect(-90, -170, 180, 170)
  for (const [y, h, cor] of [[faixas, 5, pano.barra], [faixas + 10, 9, pano.escuro], [faixas + 24, 4, pano.barra]] as const) {
    c.fillStyle = cor
    c.beginPath()
    c.moveTo(-60, y + 6)
    c.quadraticCurveTo(0, y + h + 8, 60, y + 4)
    c.lineTo(60, y + h + 4)
    c.quadraticCurveTo(0, y + 2 * h + 8, -60, y + h + 6)
    c.fill()
  }
  dobras(c, -150, -50, [-18, -5, 9, 21], 1.25)
  c.restore()
}
const PONCHO: P[] = [[-10, -152], [8, -152], [20, -143], [27, -112], [33, -72], [14, -64], [-12, -62], [-31, -70], [-25, -110], [-19, -143]]
const PONCHO_JOELHO: P[] = [[-10, -152], [8, -152], [20, -143], [28, -112], [36, -78], [14, -70], [-12, -68], [-33, -76], [-25, -110], [-19, -143]]
const PONCHO_VENTO: P[] = [[-10, -152], [8, -152], [20, -143], [25, -112], [27, -76], [10, -66], [-18, -60], [-48, -72], [-34, -108], [-21, -143]]

const TRONCO: P[] = [[-14, -150], [12, -150], [19, -134], [17, -100], [16, -74], [-17, -74], [-19, -130]]
const TRONCO_MULHER: P[] = [[-11, -150], [10, -150], [17, -133], [15, -118], [11, -100], [18, -72], [-18, -72], [-12, -100], [-15, -118], [-16, -134]]
const tronco = (t: Tinta) => (t.a.corpo === 'mulher' ? TRONCO_MULHER : TRONCO)

/** Casaco ou colete aberto sobre a camisa, com faixa na cintura. */
function casaco(c: Ctx, t: Tinta, frente: string, fundo: string, faixa: string | null) {
  c.save()
  recortar(c, tronco(t), 1)
  c.fillStyle = fundo
  c.fillRect(-40, -160, 80, 100)
  poligono(c, [[-5, -152], [9, -152], [8, -70], [-4, -70]], frente)
  dobras(c, -146, -74, [-14, 14], 1)
  if (faixa) {
    c.fillStyle = faixa
    c.fillRect(-30, -84, 60, 9)
  }
  c.restore()
}

export function lanca(c: Ctx, x0: number, y0: number, x1: number, y1: number, bandeira: string) {
  linha(c, [[x0, y0], [x1, y1]], 3, MADEIRA)
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy)
  const bx = x1 - (dx / l) * 14, by = y1 - (dy / l) * 14
  em(c, bx, by, 0.02, () => {
    c.fillStyle = bandeira
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-13, -7, -23, 7, -38, 0)
    c.lineTo(-31, 9)
    c.lineTo(-38, 18)
    c.bezierCurveTo(-23, 25, -13, 11, 0, 18)
    c.fill()
  })
  em(c, x1, y1, Math.atan2(dy, dx), () => {
    // ponta com meia-lua, como a do vídeo
    c.strokeStyle = '#cfc6b4'
    c.lineWidth = 2.6
    c.beginPath()
    c.arc(9, 0, 9, 1.9, 4.38)
    c.stroke()
    poligono(c, [[0, -3.4], [10, -4.6], [25, 0], [10, 4.6], [0, 3.4]], '#cfc6b4')
  })
}

export function espingarda(c: Ctx, x: number, y: number, giro: number) {
  em(c, x, y, giro, () => {
    linha(c, [[4, -2], [104, -4]], 3.4, '#8b8b88')
    linha(c, [[-24, 9], [-14, 6], [4, 0], [60, -1]], 6, '#6a3f20')
    poligono(c, [[-30, 5], [-18, 3], [-16, 10], [-29, 17]], '#6a3f20')
    c.fillStyle = '#4a4a48'
    c.fillRect(2, -9, 7, 6)
  })
}

export function violao(c: Ctx, x: number, y: number, giro: number) {
  em(c, x, y, giro, () => {
    bola(c, -13, 0, 19, '#b8752f', 17)
    bola(c, 9, 0, 14, '#b8752f', 13)
    bola(c, 1, 0, 5.2, '#1b0f0a')
    c.fillStyle = '#4a2a16'
    c.fillRect(-22, -5, 3.5, 10)
    c.fillRect(16, -3, 49, 6)
    c.fillRect(63, -5, 12, 10)
    c.strokeStyle = 'rgba(240,225,190,.6)'
    c.lineWidth = 0.6
    for (const d of [-1.6, 0, 1.6]) {
      c.beginPath()
      c.moveTo(-20, d)
      c.lineTo(64, d)
      c.stroke()
    }
  })
}

export function ramo(c: Ctx, x: number, y: number) {
  for (let i = 0; i < 13; i++) {
    const a = -1.5 + (i - 6) * 0.13, r = 24 + (i % 3) * 6
    linha(c, [[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 1.9, '#5f7a3a')
    bola(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 3.4, '#86a04c', 6.5, a + 1.57)
  }
}

/** Saia comprida até o chão. */
function saia(c: Ctx, cor: string) {
  mancha(c, [[-10, -108], [10, -108], [17, -84], [25, -46], [34, 0], [0, 3], [-34, 0], [-25, -46], [-17, -84]], cor, 0.7)
  dobras(c, -92, 0, [-18, -8, 3, 13], 1.4)
}

type Desenho = (c: Ctx, t: Tinta) => void

const lanceiro: Record<Pose, Desenho> = {
  combate(c, t) {
    passada(c, -44, 34, '#5b5148')
    girar(c, 0, -70, 0.2, () => {
      membro(c, [[-4, -136, 13], [-24, -116, 10], [-14, -98, 7]], t.pano.escuro)
      poncho(c, PONCHO_VENTO, t.pano)
    })
    lanca(c, -52, -96, 124, -124, '#c22a1b')
    girar(c, 0, -70, 0.2, () => {
      membro(c, [[14, -138, 13], [34, -122, 10], [42, -112, 7]], tom(t.pano.cor, t.pano.escuro, 0.35))
      em(c, 0, -165, -0.08, () => cabeca(c, t, '#b3261a'))
    })
    mao(c, 54, -113, t)
    mao(c, 2, -105, t)
  },
  repouso(c, t) {
    pernas(c, 5, '#5b5148')
    poncho(c, PONCHO, t.pano)
    lanca(c, 45, 0, 45, -222, '#c22a1b')
    membro(c, [[14, -138, 13], [30, -122, 10], [44, -132, 7]], tom(t.pano.cor, t.pano.escuro, 0.35))
    mao(c, 45, -132, t)
    em(c, 0, -165, 0, () => cabeca(c, t, '#b3261a'))
  },
}

const benzer = (baixo: number): Desenho => (c, t) => {
  const mulher = t.a.corpo === 'mulher', xale = xaleCor(t)
  if (mulher) saia(c, t.pano.cor)
  else {
    pernas(c, 4, '#4d443c')
    mancha(c, [[-15, -140], [13, -140], [21, -100], [25, -46], [2, -42], [-25, -46], [-20, -100]], t.pano.cor, 0.7)
    dobras(c, -120, -48, [-16, -5, 7, 17], 1.3)
  }
  mancha(c, [[-8, -152], [8, -152], [18, -138], [22, -106], [4, -90], [-22, -98], [-18, -140]], xale, 0.8)
  linha(c, [[5, -148], [3, -120], [7, -94]], 1.8, tom(xale, '#4a2414', 0.4))
  for (let i = 0; i < 7; i++) linha(c, [[-14 + i * 4.6, -95 + Math.sin((i / 6) * Math.PI) * 4], [-14 + i * 4.6, -85 + Math.sin((i / 6) * Math.PI) * 4]], 1.3, xale)
  membro(c, [[12, -134, 13], [30, -120 + baixo / 2, 10], [46, -132 + baixo, 6.5]], tom(xale, '#4a2414', 0.12))
  ramo(c, 46, -130 + baixo)
  mao(c, 46, -131 + baixo, t)
  em(c, 0, -165, 0, () => cabeca(c, t, null))
}
const benzedeira: Record<Pose, Desenho> = { combate: benzer(0), repouso: benzer(14) }

const payador: Record<Pose, Desenho> = {
  combate(c, t) {
    ajoelhar(c, '#6b5a3e')
    em(c, 0, 34, 0, () => {
      casaco(c, t, '#cbbd9c', t.pano.cor, null)
      violao(c, 12, -101, -0.55)
      membro(c, [[-15, -138, 12], [-24, -113, 10], [4, -98, 7]], t.pano.escuro)
      membro(c, [[15, -138, 12], [36, -122, 9], [48, -126, 7]], tom(t.pano.cor, t.pano.escuro, 0.45))
      mao(c, 5, -98, t)
      mao(c, 50, -126, t)
      em(c, 0, -165, 0, () => cabeca(c, t, '#e0dccb'))
    })
  },
  repouso(c, t) {
    pernas(c, 4, '#6b5a3e')
    casaco(c, t, '#cbbd9c', t.pano.cor, null)
    violao(c, 8, -100, -0.42)
    membro(c, [[-15, -138, 12], [-23, -113, 10], [2, -98, 7]], t.pano.escuro)
    membro(c, [[15, -138, 12], [34, -118, 9], [47, -119, 7]], tom(t.pano.cor, t.pano.escuro, 0.45))
    mao(c, 3, -98, t)
    mao(c, 49, -119, t)
    em(c, 0, -165, 0, () => cabeca(c, t, '#e0dccb'))
  },
}

const rastreador: Record<Pose, Desenho> = {
  combate(c, t) {
    ajoelhar(c, '#4a4636')
    em(c, 2, 34, 0, () => {
      poncho(c, PONCHO_JOELHO, t.pano, -98)
      espingarda(c, 0, -136, -0.02)
      membro(c, [[13, -138, 13], [30, -120, 10], [46, -134, 7]], tom(t.pano.cor, t.pano.escuro, 0.35))
      membro(c, [[-6, -138, 12], [2, -118, 10], [12, -132, 7]], t.pano.escuro)
      mao(c, 47, -135, t)
      mao(c, 12, -132, t)
      em(c, 2, -165, 0.1, () => cabeca(c, t, '#d9cba8'))
    })
  },
  repouso(c, t) {
    pernas(c, 5, '#4a4636')
    poncho(c, PONCHO, t.pano)
    espingarda(c, 40, -32, -1.52)
    membro(c, [[14, -138, 13], [32, -116, 10], [43, -112, 7]], tom(t.pano.cor, t.pano.escuro, 0.35))
    mao(c, 44, -112, t)
    em(c, 0, -165, 0, () => cabeca(c, t, '#d9cba8'))
  },
}

const CORDA = '#d6a662'
const domador: Record<Pose, Desenho> = {
  combate(c, t) {
    const calca = '#5b6470', longe = tom(calca, '#140c0a', 0.25)
    membro(c, [[-6, -78, 23], [-30, -48, 24], [-44, -30, 13]], longe)
    membro(c, [[-44, -32, 12], [-58, -12, 9.5], [-62, -4, 10]], BOTA_LONGE)
    poligono(c, [[-70, 1], [-67, -8], [-56, -8], [-45, 0], [-45, 2]], BOTA_LONGE)
    membro(c, [[6, -78, 23], [38, -62, 24], [48, -36, 13]], calca)
    membro(c, [[48, -38, 12], [50, -12, 9.5], [51, -4, 10]], BOTA)
    poligono(c, [[44, 1], [45, -8], [55, -8], [68, -2], [68, 1]], BOTA)
    em(c, 0, -76, -0.24, () => {
      c.translate(0, 76)
      casaco(c, t, CAMISA, t.pano.cor, t.pano.escuro)
      membro(c, [[-12, -138, 12], [2, -114, 9], [30, -112, 7]], tom(CAMISA, '#4a2414', 0.15))
      membro(c, [[12, -140, 12], [36, -138, 10], [58, -150, 7]], CAMISA)
      mao(c, 59, -150, t)
      mao(c, 31, -112, t)
      cabecaEm(c, t, '#b3261a')
    })
    c.strokeStyle = CORDA
    c.lineWidth = 2.8
    c.beginPath()
    c.ellipse(50, -190, 46, 13, -0.12, 0, 7)
    c.stroke()
    linha(c, [[39, -162], [34, -176], [22, -186]], 2.8, CORDA)
    linha(c, [[39, -160], [18, -132], [21, -118]], 2.4, CORDA)
  },
  repouso(c, t) {
    pernas(c, 7, '#5b6470')
    casaco(c, t, CAMISA, t.pano.cor, t.pano.escuro)
    membro(c, [[-13, -138, 12], [-24, -114, 10], [-15, -88, 7]], tom(CAMISA, '#4a2414', 0.15))
    mao(c, -15, -87, t)
    membro(c, [[13, -139, 12], [27, -116, 10], [40, -110, 7]], CAMISA)
    c.strokeStyle = CORDA
    c.lineWidth = 2.6
    for (const [dx, giro] of [[0, 0.1], [3, -0.12], [-3, 0.24]] as const) {
      c.beginPath()
      c.ellipse(43 + dx, -84, 13, 25, giro, 0, 7)
      c.stroke()
    }
    mao(c, 42, -109, t)
    cabecaEm(c, t, '#b3261a')
  },
}
const cabecaEm = (c: Ctx, t: Tinta, lenco: string | null) => em(c, 0, -165, 0, () => cabeca(c, t, lenco))

const rezar = (baixo: number): Desenho => (c, t) => {
  const { cor, escuro } = t.pano, largo = t.a.corpo === 'mulher' ? 0.9 : 1
  c.save()
  c.scale(largo, 1)
  mancha(c, [[-13, -150], [11, -150], [21, -128], [24, -70], [33, -4], [0, 0], [-32, -4], [-24, -70], [-21, -128]], cor, 0.7)
  dobras(c, -90, -4, [-16, -6, 6, 16], 1.5)
  linha(c, [[-21, -86], [0, -81], [22, -87]], 4, '#cdbb8a')
  linha(c, [[10, -84], [13, -58], [10, -40]], 3, '#cdbb8a')
  c.restore()
  // livro de reza debaixo do braço
  poligono(c, [[-14, -105], [5, -109], [8, -91], [-11, -87]], '#7d2115')
  linha(c, [[-11, -88.5], [7, -92.5]], 1.6, '#e0d6b8')
  membro(c, [[-12, -136, 13], [-22, -110, 11], [-3, -97, 7]], escuro)
  mao(c, -1, -97, t)
  membro(c, [[13, -136, 14], [34, -134 + baixo / 2, 10], [52, -152 + baixo, 7]], cor)
  c.fillStyle = '#d9a441'
  c.fillRect(49.5, -200 + baixo, 5, 54)
  // cruz de dois braços, como a do vídeo
  c.fillRect(43, -192 + baixo, 18, 5)
  c.fillRect(38, -181 + baixo, 28, 5)
  mao(c, 52, -151 + baixo, t)
  mancha(c, [[-12, -151], [0, -146], [12, -151], [15, -142], [2, -135], [-16, -141]], escuro, 0.8)
  cabecaEm(c, t, null)
}
const missioneiro: Record<Pose, Desenho> = { combate: rezar(0), repouso: rezar(20) }

const CLASSES: Record<ClasseInicial, Record<Pose, Desenho>> = { lanceiro, benzedeira, payador, rastreador, domador, missioneiro }

/** Brilho próprio, por cima da luz do fogo. */
const DEPOIS: Partial<Record<ClasseInicial, (c: Ctx, pose: Pose) => void>> = {
  missioneiro: (c, pose) => brilho(c, 52, pose === 'combate' ? -182 : -162, 34, '255,215,120', 0.45),
}

// ------------------------------------------------------------------ saída

export const tinta = (a: Aparencia): Tinta => ({
  a,
  pele: PELES[a.pele]!.cor,
  cabelo: CORES_CABELO[a.corCabelo]!.cor,
  pano: ROUPAS[a.roupa]!,
})
/** Campo é a luz das outras figuras do jogo. Clara mostra melhor as cores, para quem está escolhendo. */
const AMBIENTE = { campo: '#6a4a4c', clara: '#b3978f' }
export interface Opcoes {
  pose?: Pose
  luz?: keyof typeof AMBIENTE
  /** Pontos por unidade do desenho. As figuras do jogo usam 3,1. */
  escala?: number
}
/** Espaço em volta dos pés, em unidades do desenho, que cabe em qualquer pose. */
const FOLGA = { esquerda: 84, direita: 160, cima: 256, baixo: 8 }

/** A figura inteira, recortada, virada para a direita e com os pés na base. */
export function desenharPersonagem(classe: ClasseInicial, aparencia: Aparencia, { pose = 'combate', luz = 'campo', escala = 3.1 }: Opcoes = {}): Figura {
  const W = (FOLGA.esquerda + FOLGA.direita) * escala, H = (FOLGA.cima + FOLGA.baixo) * escala
  const px = FOLGA.esquerda * escala, py = FOLGA.cima * escala
  const c = novaTela(W, H)
  c.setTransform(escala, 0, 0, escala, px, py)
  CLASSES[classe][pose](c, tinta(aparencia))
  const o = iluminar(c.canvas, { ambiente: AMBIENTE[luz], x: px + 258 * escala, y: py - 187 * escala, alcance: 387 * escala, contorno: 1.6 * escala })
  o.setTransform(escala, 0, 0, escala, px, py)
  DEPOIS[classe]?.(o, pose)
  o.resetTransform()
  const [x, y, w, h] = caixa(o)
  const fim = novaTela(w, h)
  fim.drawImage(o.canvas, -x, -y)
  return { canvas: fim.canvas, w, h, pe: (px - x) / w, escala }
}

/** Só o rosto e os ombros, em um quadrado, para as listas da Ronda. */
export function desenharRetrato(classe: ClasseInicial, aparencia: Aparencia, tamanho: number): HTMLCanvasElement {
  const escala = tamanho / 74, borda = 6 * escala, lado = tamanho + borda * 2
  const c = novaTela(lado, lado)
  c.setTransform(escala, 0, 0, escala, lado * 0.5, lado * 0.5 + 161 * escala)
  CLASSES[classe].repouso(c, tinta(aparencia))
  // a borda extra evita um risco de luz onde o desenho é cortado
  const o = iluminar(c.canvas, { ambiente: AMBIENTE.clara, x: lado * 1.7, y: lado * 0.2, alcance: lado * 2.4, contorno: 1.2 * escala })
  const fim = novaTela(tamanho, tamanho)
  fim.drawImage(o.canvas, -borda, -borda)
  return fim.canvas
}
