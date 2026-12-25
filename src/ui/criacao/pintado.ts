import type { Aparencia, ClasseInicial } from '../../engine/protagonista'
import MEDIDAS from '../../arte/jogador.json'
import { CORES_CABELO, PELES, ROUPAS, type Figura } from './figura'

/**
 * O personagem do jogador em pintura. São duas peças: a cabeça (cabelo e cobertura) por trás e o corpo da classe por cima,
 * com o lenço escondendo a emenda. Corpo de gola aberta traz o próprio pescoço: ali a cabeça entra sem o dela, e por cima.
 * Cada peça tem uma máscara `-cor`: vermelho é pele, verde é cabelo e azul é pano. A transparência dela, de 255 (fora) a 128
 * (dentro), marca o pescoço da cabeça e, no corpo, a parte do pescoço que passa por trás do queixo.
 */
interface Peca {
  w: number
  h: number
  /** Claridade média de pele, cabelo e pano na pintura, de 0 a 255. A cor escolhida cai em cima dela. */
  luz: readonly number[]
  /** Base do pescoço, em pontos da peça. É por ela que cabeça e corpo se encaixam. */
  x: number
  y: number
}
interface Corpo extends Peca {
  pe: number
  /** Altura da pessoa em unidades do desenho, sem contar a arma que passa da cabeça. */
  altura: number
  /** Tamanho da cabeça neste corpo. */
  cabeca: number
  /** Gola aberta: o pescoço que aparece é o do corpo. */
  aberta?: boolean
}
interface Cabeca extends Peca {
  boca?: { x: number; y: number }
}
const CORPOS = MEDIDAS.corpos as unknown as Record<string, Corpo | undefined>
const CABECAS = MEDIDAS.cabecas as unknown as Record<string, Cabeca | undefined>
const BARBAS = MEDIDAS.barbas as unknown as Record<string, Peca | undefined>

type Rgb = readonly [number, number, number]
const rgb = (cor: string): Rgb => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16)) as unknown as Rgb

const PASTA = `${import.meta.env.BASE_URL}arte/jogador/`
const guardadas = new Map<string, Promise<ImageData>>()

async function pontos(arquivo: string): Promise<ImageData> {
  const img = new Image()
  img.src = `${PASTA}${arquivo}.webp`
  await img.decode()
  const tela = document.createElement('canvas')
  tela.width = img.naturalWidth
  tela.height = img.naturalHeight
  const c = tela.getContext('2d', { willReadFrequently: true })!
  c.drawImage(img, 0, 0)
  return c.getImageData(0, 0, tela.width, tela.height)
}
/** Baixa uma vez só. Se falhar, esquece, para a próxima tentativa baixar de novo. */
function baixar(arquivo: string) {
  let p = guardadas.get(arquivo)
  if (!p) {
    p = pontos(arquivo)
    guardadas.set(arquivo, p)
    p.catch(() => guardadas.delete(arquivo))
  }
  return p
}

/** Escurece a cor da lista até a luz da noite. Cor muito clara escurece mais, senão o brilho estoura em branco. */
const noite = (cor: Rgb) => Math.min(0.78, 168 / Math.max(...cor))
/** Uma cor por canal da máscara. Null deixa a cor da pintura. */
type Cores = readonly (Rgb | null)[]
/** O que tirar de uma peça: nada, o pescoço marcado na máscara, ou tudo menos a pele do rosto. */
type Corte = 'inteira' | 'semPescoco' | 'soRosto'
/** Troca as cores de uma peça e devolve a tela pronta. */
async function pintar(arquivo: string, { luz }: Peca, cores: Cores, corte: Corte = 'inteira'): Promise<HTMLCanvasElement> {
  const [base, mascara] = await Promise.all([baixar(arquivo), baixar(`${arquivo}-cor`)])
  const saida = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height)
  const d = saida.data, m = mascara.data, luzes = cores.map((c) => (c ? noite(c) : 0))
  for (let i = 0; i < d.length; i += 4) {
    if (corte !== 'inteira') d[i + 3]! *= Math.max(0, 1 - (255 - m[i + 3]!) / 127)
    if (corte === 'soRosto') d[i + 3]! *= m[i]! / 255
    if (!d[i + 3]) continue
    const r = d[i]!, g = d[i + 1]!, b = d[i + 2]!
    const claro = 0.3 * r + 0.59 * g + 0.11 * b
    let nr = r, ng = g, nb = b
    for (let k = 0; k < 3; k++) {
      const q = m[i + k]! / 255, cor = cores[k]
      if (q < 0.02 || !cor) continue
      const t = claro / luz[k]!
      // um pouco mais escuro que a cor da lista, que é a luz da noite; o que passa da média puxa para o branco e guarda o brilho
      const brilho = Math.max(0, t - 1.1) * 0.16, tom = Math.min(t, 1.5) * luzes[k]!
      nr += (cor[0] * tom + (255 - cor[0]) * brilho - nr) * q
      ng += (cor[1] * tom + (255 - cor[1]) * brilho - ng) * q
      nb += (cor[2] * tom + (255 - cor[2]) * brilho - nb) * q
    }
    d[i] = nr
    d[i + 1] = ng
    d[i + 2] = nb
  }
  const tela = document.createElement('canvas')
  tela.width = base.width
  tela.height = base.height
  tela.getContext('2d')!.putImageData(saida, 0, 0)
  return tela
}

/** O xale cobre o cabelo, então há uma cabeça só para ele. Homem de xale, de campanha antiga, aparece de vincha. Raspado de chapéu usa a de cabelo curto. */
function nomeCabeca({ corpo, cabelo, cobertura: escolhida }: Aparencia) {
  const cobertura = corpo === 'homem' && escolhida === 'xale' ? 'vincha' : escolhida
  if (cobertura === 'xale') return `cabeca-${corpo}-xale`
  return `cabeca-${corpo}-${cabelo === 'raspado' && cobertura === 'chapeu' ? 'curto' : cabelo}-${cobertura}`
}

const coresDe = (a: Aparencia) => [PELES[a.pele]!.cor, CORES_CABELO[a.corCabelo]!.cor, ROUPAS[a.roupa]!.cor].map(rgb)

async function pecas(classe: ClasseInicial, a: Aparencia) {
  const nCorpo = `corpo-${classe}-${a.corpo}`, nCabeca = nomeCabeca(a), nBarba = `barba-${a.barba}`
  const corpo = CORPOS[nCorpo], cabeca = CABECAS[nCabeca]
  const barba = a.corpo === 'homem' && a.barba !== 'nenhuma' ? BARBAS[nBarba] : undefined
  if (!corpo || !cabeca) return null
  const cores = coresDe(a)
  // na gola aberta a cabeça volta por cima, sem o pescoço dela; o xale fica atrás da gola e só o rosto volta
  const xale = a.cobertura === 'xale' && a.corpo === 'mulher', { aberta } = corpo
  const [telaCorpo, telaCabeca, telaFrente, telaBarba] = await Promise.all([
    pintar(nCorpo, corpo, cores, aberta && xale ? 'semPescoco' : 'inteira'),
    pintar(nCabeca, cabeca, cores, aberta && !xale ? 'semPescoco' : 'inteira'),
    aberta && xale ? pintar(nCabeca, cabeca, cores, 'soRosto') : null,
    barba ? pintar(nBarba, barba, cores) : null,
  ])
  return { corpo, cabeca, barba, telaCorpo, telaCabeca, telaFrente: telaFrente ?? (aberta ? telaCabeca : null), telaBarba }
}
type Pecas = NonNullable<Awaited<ReturnType<typeof pecas>>>

/** Desenha cabeça, barba e corpo com o canto do corpo em (x, y). */
function juntar(c: CanvasRenderingContext2D, p: Pecas, x: number, y: number, k: number) {
  const kc = k * p.corpo.cabeca, cx = x + p.corpo.x * k - p.cabeca.x * kc, cy = y + p.corpo.y * k - p.cabeca.y * kc
  c.imageSmoothingQuality = 'high'
  const cabeca = (tela: HTMLCanvasElement) => c.drawImage(tela, cx, cy, p.cabeca.w * kc, p.cabeca.h * kc)
  const barba = () => {
    if (p.telaBarba && p.barba && p.cabeca.boca)
      c.drawImage(p.telaBarba, cx + (p.cabeca.boca.x - p.barba.x) * kc, cy + (p.cabeca.boca.y - p.barba.y) * kc, p.barba.w * kc, p.barba.h * kc)
  }
  cabeca(p.telaCabeca)
  if (!p.telaFrente) barba()
  c.drawImage(p.telaCorpo, x, y, p.corpo.w * k, p.corpo.h * k)
  if (p.telaFrente) {
    cabeca(p.telaFrente)
    barba()
  }
}

/** A figura inteira, virada para a direita e com os pés na base. Null quando falta a pintura: aí vale o desenho de figura.ts. */
export async function pintarPersonagem(classe: ClasseInicial, aparencia: Aparencia): Promise<Figura | null> {
  try {
    const p = await pecas(classe, aparencia)
    if (!p) return null
    const { corpo, cabeca } = p, kc = corpo.cabeca
    const x0 = corpo.x - cabeca.x * kc, y0 = corpo.y - cabeca.y * kc
    const esq = Math.ceil(Math.max(0, -x0)), topo = Math.ceil(Math.max(0, -y0))
    const w = Math.ceil(Math.max(corpo.w, x0 + cabeca.w * kc)) + esq, h = corpo.h + topo
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    juntar(canvas.getContext('2d')!, p, esq, topo, 1)
    return { canvas, w, h, pe: (esq + corpo.pe * corpo.w) / w, escala: (corpo.h - y0) / corpo.altura }
  } catch {
    return null
  }
}

/** Só o rosto e os ombros, em um quadrado. */
export async function pintarRetrato(classe: ClasseInicial, aparencia: Aparencia, tamanho: number): Promise<HTMLCanvasElement | null> {
  try {
    const p = await pecas(classe, aparencia)
    if (!p) return null
    // a cabeça com chapéu e um pouco de ombro enchem o quadrado
    const { corpo, cabeca } = p, alto = cabeca.y * corpo.cabeca * 1.28, k = tamanho / alto
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = tamanho
    juntar(canvas.getContext('2d')!, p, tamanho / 2 - corpo.x * k, (cabeca.y * corpo.cabeca - corpo.y) * k + tamanho * 0.02, k)
    return canvas
  } catch {
    return null
  }
}

const MONTADO = MEDIDAS.montado as unknown as { montado: Peca; 'montado-lanca': Peca; sobe: readonly number[] }
const COMPANHEIROS = MEDIDAS.companheiros as Record<string, { w: number; h: number; x: number; y: number; k: number; pano: string; pele: string; cavalo?: string } | undefined>
/** Tamanho da cabeça do jogador em cima do cavalo. */
const CABECA_MONTADA = 0.228

/** Junta uma cabeça ao cavaleiro, quadro a quadro. `rosto` desenha a cabeça com a base do pescoço em (x, y). */
async function montarFolha(lanca: boolean, cores: Cores, rosto: (c: CanvasRenderingContext2D, x: number, y: number) => void) {
  const nome = lanca ? 'montado-lanca' : 'montado', p = MONTADO[nome]
  const folha = await pintar(nome, p, cores)
  const canvas = document.createElement('canvas')
  canvas.width = p.w
  canvas.height = p.h
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  MONTADO.sobe.forEach((sobe, i) => rosto(c, (i * p.w) / 8 + p.x, p.y + 8 - sobe))
  // a capa cobre a emenda do pescoço
  c.drawImage(folha, 0, 0)
  // a mesma luz de lua das outras tropas
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = 'rgba(8,12,30,0.16)'
  c.fillRect(0, 0, p.w, p.h)
  return canvas
}

/** O personagem a cavalo, em uma folha de 8 quadros de passo como a das outras tropas. Null quando falta a pintura. */
export async function pintarMontado(classe: ClasseInicial, a: Aparencia): Promise<HTMLCanvasElement | null> {
  try {
    const r = await pecas(classe, a)
    if (!r) return null
    const { cabeca, barba, telaBarba } = r, k = CABECA_MONTADA, cores = coresDe(a)
    const inteira = await pintar(nomeCabeca(a), cabeca, cores)
    return await montarFolha(classe === 'lanceiro', [cores[0]!, null, cores[2]!], (c, px, py) => {
      const x = px - cabeca.x * k, y = py - cabeca.y * k
      c.drawImage(inteira, x, y, cabeca.w * k, cabeca.h * k)
      if (telaBarba && barba && cabeca.boca)
        c.drawImage(telaBarba, x + (cabeca.boca.x - barba.x) * k, y + (cabeca.boca.y - barba.y) * k, barba.w * k, barba.h * k)
    })
  } catch {
    return null
  }
}

/** Um companheiro a cavalo, com o rosto da figura da classe dele. Null para classe sem pintura. */
export async function pintarCompanheiro(classe: string): Promise<HTMLCanvasElement | null> {
  const r = COMPANHEIROS[classe]
  if (!r) return null
  try {
    const img = new Image()
    img.src = `${PASTA}rosto-${classe}.webp`
    await img.decode()
    return await montarFolha(classe === 'lanceiro', [rgb(r.pele), r.cavalo ? rgb(r.cavalo) : null, rgb(r.pano)], (c, x, y) =>
      c.drawImage(img, x - r.x * r.k, y - r.y * r.k, r.w * r.k, r.h * r.k))
  } catch {
    return null
  }
}
