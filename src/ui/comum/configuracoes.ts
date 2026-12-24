import { useSyncExternalStore } from 'react'

export interface Configuracoes {
  /** 0 a 1. */
  volume: number
  tamanhoTexto: 'normal' | 'grande' | 'enorme'
  reduzirMovimento: boolean
}

export const ESCALAS: Record<Configuracoes['tamanhoTexto'], number> = { normal: 1, grande: 1.15, enorme: 1.3 }
const CHAVE = 'ronda.configuracoes'

function ler(): Configuracoes {
  const padrao: Configuracoes = {
    volume: 0.7,
    tamanhoTexto: 'normal',
    reduzirMovimento: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  }
  try {
    const g: Partial<Configuracoes> = JSON.parse(localStorage.getItem(CHAVE) ?? '{}')
    return {
      volume: typeof g.volume === 'number' ? Math.min(1, Math.max(0, g.volume)) : padrao.volume,
      tamanhoTexto: g.tamanhoTexto && g.tamanhoTexto in ESCALAS ? g.tamanhoTexto : padrao.tamanhoTexto,
      reduzirMovimento: typeof g.reduzirMovimento === 'boolean' ? g.reduzirMovimento : padrao.reduzirMovimento,
    }
  } catch {
    return padrao
  }
}

function aplicar(c: Configuracoes) {
  if (typeof document === 'undefined') return
  document.documentElement.style.setProperty('--escala-texto', String(ESCALAS[c.tamanhoTexto]))
  document.documentElement.classList.toggle('reduzir-movimento', c.reduzirMovimento)
}

let atual = ler()
aplicar(atual)
const ouvintes = new Set<() => void>()

/** Fora do React (som, cenário), use estas três. */
export const configuracoes = () => atual
export function mudarConfiguracoes(parte: Partial<Configuracoes>) {
  atual = { ...atual, ...parte }
  aplicar(atual)
  try {
    localStorage.setItem(CHAVE, JSON.stringify(atual))
  } catch {
    // Navegação privada: vale só até fechar a página.
  }
  ouvintes.forEach((f) => f())
}
export function aoMudarConfiguracoes(f: () => void) {
  ouvintes.add(f)
  return () => {
    ouvintes.delete(f)
  }
}

export const usarConfiguracoes = (): Configuracoes => useSyncExternalStore(aoMudarConfiguracoes, configuracoes)
