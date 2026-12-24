/** O mesmo traço de arte/lib.js, para desenhar na hora, dentro do jogo. */
export type Ctx = CanvasRenderingContext2D
export type P = readonly [number, number]
/** Ponto com largura, para braços e pernas. */
export type L = readonly [number, number, number]

const mix = (a: number, b: number, t: number) => a + (b - a) * t

function curva(c: Ctx, p: readonly P[], tensao: number, fechada: boolean) {
  const n = p.length
  const q = (i: number) => p[fechada ? (i + n) % n : Math.min(n - 1, Math.max(0, i))]!
  const k = tensao / 3
  c.moveTo(p[0]![0], p[0]![1])
  for (let i = 0; i < (fechada ? n : n - 1); i++) {
    const a = q(i - 1), b = q(i), d = q(i + 1), e = q(i + 2)
    c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1])
  }
  if (fechada) c.closePath()
}

export function mancha(c: Ctx, p: readonly P[], cor: string, tensao = 1) {
  c.beginPath()
  curva(c, p, tensao, true)
  c.fillStyle = cor
  c.fill()
}
export function recortar(c: Ctx, p: readonly P[], tensao = 1) {
  c.beginPath()
  curva(c, p, tensao, true)
  c.clip()
}
export function poligono(c: Ctx, p: readonly P[], cor: string) {
  c.beginPath()
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fillStyle = cor
  c.fill()
}
export function linha(c: Ctx, p: readonly P[], largura: number, cor: string) {
  c.beginPath()
  curva(c, p, 1, false)
  c.lineWidth = largura
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = cor
  c.stroke()
}
export function bola(c: Ctx, x: number, y: number, r: number, cor: string, ry = r, giro = 0) {
  c.fillStyle = cor
  c.beginPath()
  c.ellipse(x, y, r, ry, giro, 0, 7)
  c.fill()
}

/** Membro que afina de um ponto ao outro. */
export function membro(c: Ctx, p: readonly L[], cor: string) {
  const m: L[] = []
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i]!, b = p[i + 1]!
    for (let k = 0; k < 14; k++) {
      const t = k / 14
      m.push([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t * t * (3 - 2 * t))])
    }
  }
  m.push(p[p.length - 1]!)
  const ida: P[] = [], volta: P[] = []
  m.forEach((q, i) => {
    const a = m[Math.max(0, i - 2)]!, b = m[Math.min(m.length - 1, i + 2)]!
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, r = q[2] / 2
    ida.push([q[0] - (dy / l) * r, q[1] + (dx / l) * r])
    volta.unshift([q[0] + (dy / l) * r, q[1] - (dx / l) * r])
  })
  poligono(c, [...ida, ...volta], cor)
  bola(c, m[0]![0], m[0]![1], m[0]![2] / 2, cor)
}

export function em(c: Ctx, x: number, y: number, giro: number, desenhar: () => void) {
  c.save()
  c.translate(x, y)
  c.rotate(giro)
  desenhar()
  c.restore()
}
/** Gira o que for desenhado em volta de um ponto, sem mudar as coordenadas. */
export const girar = (c: Ctx, x: number, y: number, a: number, f: () => void) =>
  em(c, x, y, a, () => {
    c.translate(-x, -y)
    f()
  })

export function brilho(c: Ctx, x: number, y: number, r: number, cor: string, forca: number) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = forca
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${cor},1)`)
  g.addColorStop(0.25, `rgba(${cor},.5)`)
  g.addColorStop(0.55, `rgba(${cor},.14)`)
  g.addColorStop(1, `rgba(${cor},0)`)
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
  c.restore()
}

export function novaTela(w: number, h: number): Ctx {
  const t = document.createElement('canvas')
  t.width = Math.ceil(w)
  t.height = Math.ceil(h)
  return t.getContext('2d', { willReadFrequently: true })!
}

export interface Luz {
  /** Cor do lado escuro. */
  ambiente: string
  /** De onde vem o fogo, em pontos da tela, e até onde alcança. */
  x: number
  y: number
  alcance: number
  /** Largura da linha de luz no contorno. */
  contorno: number
  /** Cor do contorno e quanto o fogo aquece o desenho. O padrão é fogo perto. */
  cor?: string
  calor?: number
  brilho?: number
}

/** Escurece o desenho, aquece o lado do fogo e acende o contorno. */
export function iluminar(origem: HTMLCanvasElement, luz: Luz): Ctx {
  const { cor = '255,150,60', calor = 0.8, brilho: forca = 0.95 } = luz
  const w = origem.width, h = origem.height
  const sombra = novaTela(w, h)
  sombra.fillStyle = luz.ambiente
  sombra.fillRect(0, 0, w, h)
  brilho(sombra, luz.x, luz.y, luz.alcance, '255,165,95', calor)

  const o = novaTela(w, h)
  o.drawImage(origem, 0, 0)
  o.globalCompositeOperation = 'multiply'
  o.drawImage(sombra.canvas, 0, 0)
  o.globalCompositeOperation = 'destination-in'
  o.drawImage(origem, 0, 0)

  const r = novaTela(w, h)
  r.drawImage(origem, 0, 0)
  r.globalCompositeOperation = 'source-in'
  const g = r.createRadialGradient(luz.x, luz.y, 0, luz.x, luz.y, luz.alcance * 1.25)
  g.addColorStop(0, `rgba(${cor},1)`)
  g.addColorStop(0.5, `rgba(${cor},.75)`)
  g.addColorStop(1, `rgba(${cor},0)`)
  r.fillStyle = g
  r.fillRect(0, 0, w, h)
  r.globalCompositeOperation = 'destination-out'
  const dx = w / 2 - luz.x, dy = h * 0.6 - luz.y, l = Math.hypot(dx, dy) || 1
  r.drawImage(origem, (dx / l) * luz.contorno, (dy / l) * luz.contorno)

  o.globalCompositeOperation = 'lighter'
  o.globalAlpha = forca
  o.filter = 'blur(0.7px)'
  o.drawImage(r.canvas, 0, 0)
  o.filter = 'none'
  o.globalAlpha = 1
  o.globalCompositeOperation = 'source-over'
  return o
}

/** Caixa do que foi pintado: esquerda, topo, largura e altura. */
export function caixa(c: Ctx): [number, number, number, number] {
  const { width: w, height: h } = c.canvas
  const d = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer)
  let x0 = w, x1 = 0, y0 = h, y1 = 0
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++)
      if (d[i]! >>> 24 > 8) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  return x1 < x0 ? [0, 0, 1, 1] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1]
}
