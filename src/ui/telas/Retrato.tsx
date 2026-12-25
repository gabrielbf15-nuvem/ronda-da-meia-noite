import RETRATOS from 'virtual:arte'
import { useEffect, useRef } from 'react'
import FIGURAS from '../../arte/figuras.json'
import type { Medida } from '../../arte/palco'
import type { ClasseInicial } from '../../engine/protagonista'
import type { ClasseId, Integrante } from '../../engine/tipos'
import { desenharRetrato } from '../criacao'
import { pintarRetrato } from '../criacao/pintado'

export const imagemArte = (n: string) => `${import.meta.env.BASE_URL}arte/${n}.webp`

/** Onde fica o rosto em cada pose, nas unidades do desenho, a partir dos pés. */
const ROSTO: Record<ClasseId, [number, number]> = {
  lanceiro: [-7, 181], benzedeira: [15, 172], payador: [-3, 179], rastreador: [-3, 181], domador: [2, 178], missioneiro: [-7, 182],
  mascate: [3, 181], guerrilheiro: [-1, 174], atirador: [5, 124], tropeiro: [-2, 183], desertor: [2, 165], ocultista: [6, 162],
}
/** Lado do quadrado mostrado, nas mesmas unidades. As figuras pintadas têm cabeça menor que as desenhadas. */
const janela = (f: Medida) => (f.h > 1000 ? 52 : 72)

/** Um `retrato-<id>.webp` em public/arte, na proporção 5:7, entra no lugar do desenho sem mexer nas telas. */
export const retratoPintado = (id: string | undefined) => (id && RETRATOS.includes(`retrato-${id}`) ? imagemArte(`retrato-${id}`) : null)

const LADO = 320
const pintados = new Map<string, Promise<HTMLCanvasElement | null>>()
/** O busto pintado de cada aparência é feito uma vez só; cada tela recebe uma cópia. */
async function bustoPintado(classe: ClasseInicial, chave: string) {
  const k = classe + chave
  let p = pintados.get(k)
  if (!p) {
    p = pintarRetrato(classe, JSON.parse(chave), LADO)
    pintados.set(k, p)
  }
  const pronto = await p
  if (!pronto) {
    // sem pintura ou sem rede: da próxima vez tenta de novo
    pintados.delete(k)
    return null
  }
  const copia = document.createElement('canvas')
  copia.width = copia.height = LADO
  copia.getContext('2d')!.drawImage(pronto, 0, 0)
  return copia
}

/** Busto de alguém. O protagonista usa o rosto que o jogador montou; os outros, o retrato pintado se existir. */
export function Retrato({ classe, id, de, className = '' }: { classe: ClasseId; id?: string; de?: Pick<Integrante, 'aparencia' | 'classe'>; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const aparencia = de?.aparencia
  const chave = aparencia ? JSON.stringify(aparencia) : ''
  useEffect(() => {
    const lugar = ref.current
    if (!chave || !lugar) return
    const c = classe as ClasseInicial
    lugar.replaceChildren(desenharRetrato(c, JSON.parse(chave), LADO))
    let vale = true
    void bustoPintado(c, chave).then((tela) => {
      if (vale && tela) lugar.replaceChildren(tela)
    })
    return () => {
      vale = false
    }
  }, [chave, classe])
  const pintado = retratoPintado(id)
  if (pintado) return <span className={`retrato retrato-pintado ${className}`} aria-hidden="true"><img src={pintado} alt="" /></span>
  if (chave) return <span ref={ref} className={`retrato ${className}`} aria-hidden="true" />
  const f = (FIGURAS as Record<string, Medida>)[`classe-${classe}`]!
  const [x, y] = ROSTO[classe], lado = janela(f) * f.escala
  return (
    <span className={`retrato ${className}`} aria-hidden="true">
      <img
        src={imagemArte(`classe-${classe}`)}
        alt=""
        style={{
          width: `${(f.w / lado) * 100}%`,
          left: `${50 - ((f.pe * f.w + x * f.escala) / lado) * 100}%`,
          top: `${50 - ((f.h - 6 - y * f.escala) / lado) * 100}%`,
        }}
      />
    </span>
  )
}
