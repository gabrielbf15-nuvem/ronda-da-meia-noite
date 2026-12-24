import { describe, expect, it } from 'vitest'
import { avancarBatalha, criarBatalha, jogarCarta } from './batalha'
import { novaCampanha } from './campanha'
import { ENCONTROS } from './dados/criaturas'
import { EVENTOS } from './dados/eventos'
import { jogarCampanha } from './simulador'
import type { Batalha, EventoBatalha } from './tipos'

const pedido = (encontro: string, destino: string[], noite = false) => {
  const integrante = structuredClone(novaCampanha({ semente: 1 }).integrantes[0]!)
  return criarBatalha({
    encontro: ENCONTROS[encontro]!, semente: 7, noite, formacao: 'linha', estrategia: 'equilibrio',
    grupo: [{ integrante, fileira: 'frente' }], cartas: [], municao: 20, escala: 1, destino,
    verdadeDoGeneral: false, aceiro: false,
  })
}
const eventosAteOFim = (b: Batalha) => {
  const todos: EventoBatalha[] = []
  while (!b.fim) {
    b = b.escolha ? jogarCarta(b, null) : avancarBatalha(b, 100)
    todos.push(...b.eventos)
  }
  return todos.filter((e) => e.tipo === 'destino' && e.cartaId === 'cadernoDosNomes')
}

describe('história dos Lanceiros Negros', () => {
  it('o Caderno dos Nomes age uma vez contra os Esquecidos e contra o General, e em mais nenhuma batalha', () => {
    expect(eventosAteOFim(pedido('mortosDoCampo', ['cadernoDosNomes']))).toHaveLength(1)
    expect(eventosAteOFim(pedido('general', ['cadernoDosNomes']))).toHaveLength(1)
    expect(eventosAteOFim(pedido('patrulha', ['cadernoDosNomes']))).toHaveLength(0)
    expect(eventosAteOFim(pedido('mortosDoCampo', []))).toHaveLength(0)
  })

  it('Nomes Calados tira coragem só à noite', () => {
    const coragem = (destino: string[], noite: boolean) => pedido('lobisomem', destino, noite).combatentes[0]!.coragem
    expect(coragem(['nomesCalados'], true)).toBe(coragem([], true) - 8)
    expect(coragem(['nomesCalados'], false)).toBe(coragem([], false))
  })

  it('não depende de Tomás', () => {
    for (const id of ['acampamentoSemFogo', 'madrugadaDosLanceiros', 'osQueFicaram']) expect(JSON.stringify(EVENTOS[id])).not.toContain('Tomás')
  })

  it('quem se envolve chega ao fim da história, menos quando a campanha acaba antes', () => {
    let presos = 0, inteiras = 0
    for (let semente = 1; semente <= 120; semente++) {
      const c = jogarCampanha({ semente })
      if (!c.marcas.includes('encontrouLanceiros') || c.destino.includes('nomesCalados')) continue
      if (c.destino.includes('cadernoDosNomes')) {
        inteiras++
        expect(c.final!.epilogos.at(-1)!.nome).toBe('Os Lanceiros')
      } else if (!['fogueiraApagada'].includes(c.final!.id)) presos++
    }
    expect(inteiras).toBeGreaterThan(5)
    expect(presos).toBe(0)
  }, 20000)
})
