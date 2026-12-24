import { useSyncExternalStore } from 'react'
import { BANCO } from './config'
import { Nuvem, type EstadoDaNuvem } from './nuvem'
import { servicoFirestore } from './servico'

export { mostrarCodigo } from './codigo'
export { CONTATO } from './config'
export type { EstadoDaNuvem, Nuvem } from './nuvem'

/** A prévia dentro do Claude não deixa a página falar com outros endereços. */
const naPrevia = typeof location !== 'undefined' && /(^|\.)claude/.test(location.hostname)

/** null enquanto a nuvem estiver desligada em config.ts: o jogo segue salvando só no navegador. */
export const nuvem: Nuvem | null = BANCO && !naPrevia ? new Nuvem(servicoFirestore(BANCO), localStorage) : null

if (nuvem) {
  // Fechar a aba ou trocar de aplicativo é a última chance de mandar o que falta.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && nuvem.estado.progresso === 'pendente') void nuvem.sincronizar()
  })
  addEventListener('online', () => void nuvem.sincronizar())
}

const semNuvem = () => () => undefined
export const usarNuvem = (): EstadoDaNuvem | null => useSyncExternalStore(nuvem?.ouvir ?? semNuvem, () => nuvem?.estado ?? null)
