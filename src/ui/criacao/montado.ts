import type { Aparencia, ClasseInicial } from '../../engine/protagonista'
import { cabeca, dobras, espingarda, lanca, mao, poncho, ramo, tinta, tom, violao, xaleCor, type Tinta } from './figura'
import { bola, em, iluminar, linha, mancha, membro, novaTela, poligono, type Ctx, type L, type P } from './traco'

/** Mesmas medidas das folhas tropa-*.webp: 8 quadros de passo, lado a lado, com os pés no mesmo lugar. */
export const QUADRO = { quadros: 8, w: 360, h: 400, escala: 1.42, pe: { x: 180, y: 380 } } as const

// ------------------------------------------------------------------ passo do cavalo

/** Perna de dois ossos que leva o casco até (px, py). `dobra` diz para que lado o joelho vai. */
function perna(x: number, y: number, l1: number, l2: number, px: number, py: number, dobra: number, [w0, w1, w2]: L): L[] {
  const dx = px - x, dy = py - y, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5), a = Math.atan2(dy, dx)
  const b = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * dobra
  return [[x, y, w0], [x + Math.cos(a + b) * l1, y + Math.sin(a + b) * l1, w1], [px, py - 6, w2], [px + 4, py - 2, w2 + 2.4]]
}
function casco(fase: number, centro: number): P {
  const f = ((fase % 1) + 1) % 1
  if (f < 0.6) return [centro + 17 - (f / 0.6) * 34, 0]
  const t = (f - 0.6) / 0.4
  return [centro - 17 + t * 34, -Math.sin(t * Math.PI) * 13]
}
function pernas(f: number) {
  const frente = (o: number) => perna(36, -66, 33, 36, ...casco(f + o, 38), -1, [19, 9.5, 5.6])
  const tras = (o: number): L[] => [[-40, -74, 31], ...perna(-36, -50, 22, 34, ...casco(f + o, -42), 1, [17, 9, 6])]
  return { frente: frente(0.25), frenteLonge: frente(0.75), tras: tras(0), trasLonge: tras(0.5) }
}

function cavalo(c: Ctx, f: number, cor: string, longe: string) {
  const p = pernas(f)
  membro(c, p.frenteLonge, longe)
  membro(c, p.trasLonge, longe)
  c.beginPath()
  c.moveTo(-50, -97)
  c.bezierCurveTo(-68, -98, -74, -70, -70, -34)
  c.bezierCurveTo(-66, -30, -64, -26, -61, -22)
  c.bezierCurveTo(-60, -50, -58, -70, -50, -82)
  c.fillStyle = longe
  c.fill()
  mancha(c, [
    [-57, -76], [-54, -91], [-41, -101], [-18, -97], [4, -94], [22, -100], [37, -116], [51, -139], [59, -145], [69, -140], [82, -122], [92, -110],
    [91, -103], [83, -102], [72, -110], [64, -112], [58, -104], [54, -92], [49, -78], [43, -62], [26, -54], [0, -52], [-24, -59], [-42, -54],
  ], cor)
  poligono(c, [[57, -142], [59, -156], [65, -142]], cor)
  poligono(c, [[61, -142], [66, -154], [69, -140]], cor)
  // crina em degraus, tosada à moda gaúcha
  const crina: P[] = [[62, -146]]
  for (let i = 0; i <= 9; i++) crina.push([56 - 4 * i - (i % 2 ? 3 : 0), -149 + (46 * i) / 9 + (i % 2 ? -2 : 2)])
  for (let i = 9; i >= 0; i--) crina.push([62 - (32 * i) / 9 + (i % 2 ? 4 : -1), -134 + (40 * i) / 9 + (i % 2 ? 4 : 0)])
  poligono(c, crina, longe)
  const couro = '#8a6236'
  linha(c, [[70, -139], [74, -112]], 1.6, couro)
  linha(c, [[67, -126], [79, -124]], 1.4, couro)
  linha(c, [[88, -107], [60, -104], [28, -104]], 1.3, couro)
  bola(c, 71.5, -130, 1.7, '#120b08')
  membro(c, p.tras, cor)
  membro(c, p.frente, cor)
  for (const l of [p.frente, p.tras]) {
    const [x, y] = l[l.length - 1]!
    poligono(c, [[x - 5, y + 2], [x - 3, y - 4], [x + 3, y - 4], [x + 6, y + 2]], '#0d0807')
  }
}

// ------------------------------------------------------------------ quem monta

const CALCA = '#4d443c'
/** Perna no estribo. O tronco vem por cima. */
function pernaMontada(c: Ctx, cor = CALCA) {
  membro(c, [[4, -104, 17], [17, -78, 13], [13, -56, 9]], cor)
  poligono(c, [[8, -48], [9, -60], [17, -60], [25, -50], [25, -47]], '#1c1310')
}
const PONCHO: P[] = [[-10, -160], [8, -160], [19, -150], [24, -122], [27, -98], [2, -92], [-29, -94], [-25, -122], [-18, -151]]
const TRONCO: P[] = [[-13, -158], [11, -158], [18, -143], [17, -112], [15, -90], [-16, -90], [-18, -112], [-18, -142]]
const TRONCO_MULHER: P[] = [[-10, -158], [9, -158], [16, -142], [13, -124], [10, -110], [16, -90], [-17, -90], [-11, -110], [-14, -126], [-15, -143]]

/** A mão da frente segura a rédea. */
function braco(c: Ctx, t: Tinta, cor: string, x = 34, y = -121) {
  membro(c, [[13, -147, 12], [25, -127, 9], [x - 1, y, 6]], cor)
  mao(c, x, y, t)
}
const cabecaMontada = (c: Ctx, t: Tinta, lenco: string | null) => em(c, 2, -173, 0, () => cabeca(c, t, lenco))

function comPoncho(c: Ctx, t: Tinta) {
  pernaMontada(c)
  poncho(c, PONCHO, t.pano, -112)
}
function comCasaco(c: Ctx, t: Tinta, camisa: string, manga: string, faixa: string | null) {
  pernaMontada(c, '#5b6470')
  const forma = t.a.corpo === 'mulher' ? TRONCO_MULHER : TRONCO
  mancha(c, forma, t.pano.cor)
  poligono(c, [[-1, -156], [9, -156], [9, -94], [1, -94]], camisa)
  if (faixa) linha(c, [[-14, -97], [0, -94], [13, -97]], 7, faixa)
  braco(c, t, manga)
}

const MONTADOS: Record<ClasseInicial, (c: Ctx, t: Tinta) => void> = {
  lanceiro(c, t) {
    comPoncho(c, t)
    lanca(c, 32, -78, 42, -238, '#c22a1b')
    braco(c, t, tom(t.pano.cor, t.pano.escuro, 0.35))
    cabecaMontada(c, t, '#b3261a')
  },
  rastreador(c, t) {
    // espingarda atravessada nas costas
    em(c, -4, -114, -2.15, () => espingarda(c, 0, 0, 0))
    comPoncho(c, t)
    linha(c, [[-14, -152], [4, -128], [22, -108]], 3, '#3a2417')
    braco(c, t, tom(t.pano.cor, t.pano.escuro, 0.35))
    cabecaMontada(c, t, '#d9cba8')
  },
  payador(c, t) {
    // violão nas costas, com o braço para cima
    violao(c, -20, -118, -2.05)
    comCasaco(c, t, '#cbbd9c', tom(t.pano.cor, t.pano.escuro, 0.45), null)
    linha(c, [[-13, -150], [2, -128], [14, -106]], 2.6, '#3a2417')
    cabecaMontada(c, t, '#e0dccb')
  },
  domador(c, t) {
    comCasaco(c, t, '#d2c29c', '#d2c29c', t.pano.escuro)
    // laço enrolado, preso na sela
    c.strokeStyle = '#d6a662'
    c.lineWidth = 2.4
    for (const [dx, giro] of [[0, 0.1], [3, -0.14], [-3, 0.24]] as const) {
      c.beginPath()
      c.ellipse(-25 + dx, -80, 9, 17, giro, 0, 7)
      c.stroke()
    }
    cabecaMontada(c, t, '#b3261a')
  },
  benzedeira(c, t) {
    if (t.a.corpo === 'mulher') {
      // monta de lado, com a saia caindo sobre o cavalo
      mancha(c, [[-20, -106], [10, -108], [27, -86], [30, -44], [6, -40], [-16, -50], [-24, -80]], t.pano.cor, 0.7)
      dobras(c, -100, -46, [-10, 2, 12, 21], 1.1)
      poligono(c, [[13, -34], [14, -44], [22, -44], [30, -36], [30, -33]], '#1c1310')
    } else {
      pernaMontada(c)
      mancha(c, [[-17, -130], [15, -130], [21, -98], [12, -84], [-20, -86]], t.pano.cor, 0.7)
    }
    const xale = xaleCor(t)
    mancha(c, [[-9, -160], [8, -160], [18, -146], [22, -116], [4, -100], [-22, -106], [-18, -148]], xale, 0.8)
    linha(c, [[5, -156], [3, -128], [7, -104]], 1.6, tom(xale, '#4a2414', 0.4))
    em(c, 37, -122, 0.25, () => {
      c.scale(0.72, 0.72)
      ramo(c, 0, 0)
    })
    braco(c, t, tom(xale, '#4a2414', 0.12), 37, -122)
    cabecaMontada(c, t, null)
  },
  missioneiro(c, t) {
    const { cor, escuro } = t.pano
    pernaMontada(c, escuro)
    mancha(c, [[-12, -158], [11, -158], [20, -138], [23, -104], [28, -66], [4, -60], [-26, -72], [-23, -108], [-19, -140]], cor, 0.7)
    dobras(c, -112, -70, [-14, -4, 8, 17], 1.3)
    linha(c, [[-20, -106], [0, -101], [21, -107]], 3.6, '#cdbb8a')
    c.fillStyle = '#d9a441'
    c.fillRect(37.8, -184, 4.4, 56)
    c.fillRect(32, -176, 16, 4.4)
    c.fillRect(28, -166, 24, 4.4)
    braco(c, t, tom(cor, escuro, 0.3), 40, -134)
    mancha(c, [[-12, -159], [0, -154], [12, -159], [15, -150], [2, -143], [-16, -149]], escuro, 0.8)
    cabecaMontada(c, t, null)
  },
}

/** O personagem a cavalo: 8 quadros de passo em uma folha de 2880 por 400, na luz da lua das outras tropas. */
export function desenharMontado(classe: ClasseInicial, aparencia: Aparencia): HTMLCanvasElement {
  const { quadros, w, h, escala, pe } = QUADRO
  const folha = novaTela(w * quadros, h)
  const t = tinta(aparencia)
  for (let i = 0; i < quadros; i++) {
    const c = novaTela(w, h)
    c.setTransform(escala, 0, 0, escala, pe.x, pe.y - Math.abs(Math.sin((i / quadros) * Math.PI * 2)) * 2.4)
    cavalo(c, i / quadros, '#5a3d29', '#33231a')
    MONTADOS[classe](c, t)
    const o = iluminar(c.canvas, {
      ambiente: '#5c5664', x: pe.x, y: -320, alcance: 1200, contorno: 3, cor: '200,200,190', calor: 0, brilho: 0.7,
    })
    folha.drawImage(o.canvas, i * w, 0)
  }
  return folha.canvas
}
