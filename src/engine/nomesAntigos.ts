/*
 * Em 24/12/2026 os personagens passaram a ser os da imagem do Gabriel.
 * Quem salvou antes disso tem os ids e nomes antigos gravados; aqui eles viram os novos.
 */
const IDS = new Map([
  ['cota', 'sinha'], ['ibere', 'sete'], ['jango', 'cirilo'], ['chico', 'firmina'], ['amaro', 'gumercindo'],
  ['sentarCota', 'sentarSinha'], ['sentarIbere', 'sentarSete'],
])
const NOMES = [
  ['Dona Cota', 'Dona Sinhá'], ['Iberê', 'Sete'], ['Jango Trovador', 'Cirilo'], ['Chico Laço', 'Firmina'],
  ['Amaro Mascate', 'Gumercindo'], ['Irmão Inácio', 'Inácio'],
] as const

const trocarId = (id: string) => IDS.get(id) ?? id

/** Devolve uma cópia com os ids e nomes de hoje. `doJogador` é o nome que o jogador inventou, e esse ninguém troca. */
export function trocarNomesAntigos<T>(valor: T, doJogador = ''): T {
  const nomes = NOMES.filter(([antigo]) => !doJogador.includes(antigo))
  const trocar = (v: unknown, campo?: string): unknown => {
    if (typeof v === 'string') {
      if (campo !== 'nome' && IDS.has(v)) return trocarId(v)
      if (v.startsWith('conversa:')) return `conversa:${trocarId(v.slice(9))}`
      return nomes.reduce((texto, [antigo, novo]) => texto.replaceAll(antigo, novo), v)
    }
    if (Array.isArray(v)) return v.map((x) => trocar(x))
    if (v === null || typeof v !== 'object') return v
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [
      // Os pares de `juntos` são ids em ordem, com "+".
      k.includes('+') ? k.split('+').map(trocarId).sort().join('+') : trocarId(k), trocar(x, k),
    ]))
  }
  return trocar(valor) as T
}
