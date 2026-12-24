import { useSyncExternalStore } from 'react'
import { CONFIG, CONTATO, EMULADOR } from './config'
import { Conta, type EstadoDaConta } from './conta'

export { CONTATO } from './config'
export { ErroDeConta } from './servico'
export type { Conflito, EstadoDaConta } from './conta'

/** A prévia dentro do Claude não deixa a página falar com outros endereços. */
const naPrevia = typeof location !== 'undefined' && /(^|\.)claude/.test(location.hostname)

/** null enquanto o projeto não tiver Firebase e contato configurados: o jogo segue sem contas. */
export const conta: Conta | null = CONFIG && CONTATO && !naPrevia
  ? new Conta(async () => (await import('./firebase')).servicoFirebase(CONFIG!, EMULADOR), localStorage)
  : null

if (conta) {
  // Fechar a aba ou trocar de aplicativo é a última chance de mandar o que falta.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && conta.estado.progresso === 'pendente') void conta.sincronizar()
  })
  addEventListener('online', () => void conta.sincronizar())
}

const semConta = () => () => undefined
export const usarConta = (): EstadoDaConta | null => useSyncExternalStore(conta?.ouvir ?? semConta, () => conta?.estado ?? null)
