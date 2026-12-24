import { createContext, useContext } from 'react'
import type { Palco } from '../../arte/palco'
import type { Acao, AtributoId, Campanha, Integrante } from '../../engine/tipos'
import { agir, eNoite } from '../../engine'

export interface Jogo {
  c: Campanha
  palco: Palco | null
  /** Faz a ação. Devolve false, com aviso na tela, se a regra não deixar. */
  fazer: (a: Acao) => boolean
  sair: () => void
}

export const JogoContexto = createContext<Jogo | null>(null)
export function usarJogo(): Jogo {
  const j = useContext(JogoContexto)
  if (!j) throw new Error('Tela fora do jogo')
  return j
}

/** Motivo pelo qual a ação não vale agora, ou null se vale. As regras são puras, então dá para testar sem efeito. */
export function impedimento(c: Campanha, a: Acao): string | null {
  try {
    agir(c, a)
    return null
  } catch (e) {
    return e instanceof Error ? e.message : 'Isso não dá para fazer agora.'
  }
}

export const ATRIBUTOS: AtributoId[] = ['vitalidade', 'energia', 'sanidade', 'coragem', 'corrupcao']

export const noite = eNoite
export const ativos = (c: Campanha): Integrante[] => c.integrantes.filter((i) => i.estado === 'ativo')

/** A mesma hora do mesmo dia no mesmo lugar tem sempre o mesmo tempo. */
export const chove = (c: Campanha) => {
  let h = c.semente
  for (const l of c.local + c.dia) h = (h * 31 + l.charCodeAt(0)) >>> 0
  return noite(c.hora) && h % 5 < 2
}
