import type { FaixaCorrupcao, Integrante } from './tipos'
import { ITENS } from './dados/mundo'

/** Ação que as regras não permitem. A mensagem pode ser mostrada ao jogador. */
export class ErroDeRegra extends Error {
  constructor(mensagem: string) {
    super(mensagem)
    this.name = 'ErroDeRegra'
  }
}

/** Sorteia de 0 a 1 e avança a semente guardada no próprio estado (mulberry32). */
export function sorte(estado: { semente: number }): number {
  estado.semente = (estado.semente + 0x6d2b79f5) | 0
  let t = estado.semente
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function escolherUm<T>(estado: { semente: number }, lista: readonly T[]): T {
  if (lista.length === 0) throw new Error('Sorteio em lista vazia')
  return lista[Math.floor(sorte(estado) * lista.length)]!
}

export function escolherPorPeso<T>(estado: { semente: number }, lista: readonly T[], peso: (item: T) => number): T {
  let ponto = sorte(estado) * lista.reduce((soma, item) => soma + peso(item), 0)
  for (const item of lista) {
    ponto -= peso(item)
    if (ponto < 0) return item
  }
  return lista[lista.length - 1]!
}

export function embaralhar<T>(estado: { semente: number }, lista: readonly T[]): T[] {
  const copia = [...lista]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(sorte(estado) * (i + 1))
    ;[copia[i], copia[j]] = [copia[j]!, copia[i]!]
  }
  return copia
}

export const limitar = (valor: number, minimo = 0, maximo = 100) => Math.max(minimo, Math.min(maximo, valor))

/** No nível 3 em diante a noite começa às 17h. */
export const eNoite = (hora: number, nivel = 1) => hora >= (nivel >= 3 ? 17 : 19) || hora < 6

export function faixaDeCorrupcao(valor: number): FaixaCorrupcao {
  if (valor >= 100) return 'criatura'
  if (valor > 80) return 'descontrole'
  if (valor > 60) return 'alteracoes'
  if (valor > 40) return 'poderes'
  if (valor > 20) return 'sussurros'
  return 'normal'
}

const itensDe = (i: Integrante) =>
  Object.values(i.equipamento).flatMap((id) => (id && ITENS[id] ? [ITENS[id]] : []))

/** Vitalidade máxima contando o equipamento. */
export const vitalidadeTotal = (i: Integrante) =>
  i.vitalidadeMax + itensDe(i).reduce((soma, item) => soma + (item.vitalidade ?? 0), 0)

export function bonusDeEquipamento(i: Integrante) {
  const itens = itensDe(i)
  return {
    dano: itens.reduce((s, x) => s + (x.dano ?? 0), 0),
    firmeza: itens.reduce((s, x) => s + (x.firmeza ?? 0), 0),
    investida: itens.reduce((s, x) => s * (x.investida ?? 1), 1),
    tipoDano: itens.find((x) => x.tipoDano)?.tipoDano,
  }
}
