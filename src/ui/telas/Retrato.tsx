import RETRATOS from 'virtual:arte'
import { useEffect, useRef } from 'react'
import FIGURAS from '../../arte/figuras.json'
import type { Medida } from '../../arte/palco'
import type { Aparencia, ClasseInicial } from '../../engine/protagonista'
import type { ClasseId, Integrante } from '../../engine/tipos'
import { desenharRetrato } from '../criacao'

export const imagemArte = (n: string) => `${import.meta.env.BASE_URL}arte/${n}.webp`

/** Onde fica o rosto em cada pose, nas unidades do desenho, a partir dos pés. */
const ROSTO: Record<ClasseId, [number, number]> = {
  lanceiro: [19, 160], benzedeira: [6, 158], payador: [2, 130], rastreador: [5, 131], domador: [-20, 160], missioneiro: [2, 162],
  mascate: [2, 163], guerrilheiro: [32, 150], atirador: [5, 124], tropeiro: [2, 160], desertor: [2, 165], ocultista: [6, 162],
}
/** Lado do quadrado mostrado, nas mesmas unidades. */
const JANELA = 72

/** Companheiras cuja classe só tem desenho de homem: usam a figura de montar até a pintura delas chegar. */
export const FEICAO: Record<string, { classe: ClasseInicial; aparencia: Aparencia }> = {
  firmina: { classe: 'domador', aparencia: { corpo: 'mulher', cabelo: 'tranca', barba: 'nenhuma', cobertura: 'nada', pele: 4, corCabelo: 0, roupa: 5 } },
}

/** Um `retrato-<id>.webp` em public/arte, na proporção 5:7, entra no lugar do desenho sem mexer nas telas. */
export const retratoPintado = (id: string | undefined) => (id && RETRATOS.includes(`retrato-${id}`) ? imagemArte(`retrato-${id}`) : null)

/** Busto de alguém. O protagonista usa o rosto que o jogador montou; os outros, o retrato pintado se existir. */
export function Retrato({ classe, id, de, className = '' }: { classe: ClasseId; id?: string; de?: Pick<Integrante, 'aparencia' | 'classe'>; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const aparencia = de?.aparencia ?? (id ? FEICAO[id]?.aparencia : undefined)
  const chave = aparencia ? JSON.stringify(aparencia) : ''
  useEffect(() => {
    if (!chave || !ref.current) return
    ref.current.replaceChildren(desenharRetrato(classe as ClasseInicial, JSON.parse(chave), 320))
  }, [chave, classe])
  const pintado = retratoPintado(id)
  if (pintado) return <span className={`retrato retrato-pintado ${className}`} aria-hidden="true"><img src={pintado} alt="" /></span>
  if (chave) return <span ref={ref} className={`retrato ${className}`} aria-hidden="true" />
  const f = (FIGURAS as Record<string, Medida>)[`classe-${classe}`]!
  const [x, y] = ROSTO[classe], lado = JANELA * f.escala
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
