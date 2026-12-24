import { describe, expect, it } from 'vitest'
import type { Efeito } from '../tipos'
import { CARTAS, CARTAS_DE_DESTINO, CARTAS_INICIAIS } from './cartas'
import { CRIATURAS, ENCONTROS } from './criaturas'
import { DUPLAS } from './duplas'
import { EVENTOS, EVENTOS_ALEATORIOS } from './eventos'
import { ITENS, REGIOES } from './mundo'
import { CLASSES, PERSONAGENS } from './personagens'

const criaturas = (tipo: string) => Object.values(CRIATURAS).filter((c) => c.tipo === tipo)
const todosOsEfeitos: Efeito[] = [
  ...Object.values(EVENTOS).flatMap((e) => e.escolhas.flatMap((o) => o.desfechos.flatMap((d) => d.efeitos))),
  ...Object.values(CARTAS).flatMap((c) => c.efeitos ?? []),
]

describe('quantidades da primeira versão (seção 14 do texto do jogo)', () => {
  it('tem o que foi pedido', () => {
    expect(Object.values(CARTAS).filter((c) => !c.secreta)).toHaveLength(52)
    expect(Object.keys(PERSONAGENS)).toHaveLength(9)
    expect(EVENTOS_ALEATORIOS).toHaveLength(22)
    expect(new Set(Object.values(REGIOES).map((r) => r.area)).size).toBe(3)
    expect(criaturas('criatura').length).toBeGreaterThanOrEqual(6)
    expect(criaturas('chefe').map((c) => c.id)).toEqual(expect.arrayContaining(['mula', 'general']))
    expect(Object.keys(CLASSES)).toHaveLength(12)
  })

  it('usa as oito categorias e as seis raridades', () => {
    expect(new Set(Object.values(CARTAS).map((c) => c.categoria)).size).toBe(8)
    expect(new Set(Object.values(CARTAS).map((c) => c.raridade)).size).toBe(6)
  })

  it('todo caminho do mapa passa por cinco missões e termina no Jarau', () => {
    const caminhos = (id: keyof typeof REGIOES): string[][] =>
      REGIOES[id].ligacoes.length ? REGIOES[id].ligacoes.flatMap((x) => caminhos(x).map((r) => [id, ...r])) : [[id]]
    const todos = caminhos('estancia')
    expect(todos).toHaveLength(3)
    for (const c of todos) {
      expect(c).toHaveLength(5)
      expect(c.at(-1)).toBe('cerro')
    }
  })
})

describe('referências entre os dados', () => {
  it('todo efeito aponta para algo que existe', () => {
    for (const e of todosOsEfeitos) {
      if (e.tipo === 'carta') expect(CARTAS, e.carta).toHaveProperty(e.carta)
      if (e.tipo === 'batalha') expect(ENCONTROS, e.encontro).toHaveProperty(e.encontro)
      if (e.tipo === 'agendar') expect(EVENTOS, e.evento).toHaveProperty(e.evento)
      if (e.tipo === 'item') expect(ITENS, e.item).toHaveProperty(e.item)
      if (e.tipo === 'recrutar' && e.personagem !== 'qualquer') expect(PERSONAGENS, e.personagem).toHaveProperty(e.personagem)
    }
    for (const r of Object.values(REGIOES)) expect(EVENTOS).toHaveProperty(r.missao)
    for (const id of CARTAS_INICIAIS) expect(CARTAS).toHaveProperty(id)
  })

  it('toda pessoa da Ronda pode ser encontrada na história, e o encontro some depois que ela entra', () => {
    const recrutados = new Set(todosOsEfeitos.flatMap((e) => (e.tipo === 'recrutar' ? [e.personagem] : [])))
    for (const id of Object.keys(PERSONAGENS)) expect(recrutados, id).toContain(id)
    const pessoas = [...EVENTOS_ALEATORIOS.map((id) => EVENTOS[id]!)].flatMap((e) => (e.se ?? []).flatMap((x) => (x.tipo === 'desconhecido' ? [x.personagem] : [])))
    expect(pessoas.sort()).toEqual(['cirilo', 'firmina', 'francisco', 'gumercindo', 'rosa'])
  })

  it('as dez cartas de destino podem ser ganhas e todas as consequências acontecem', () => {
    const dadas = new Set(todosOsEfeitos.flatMap((e) => (e.tipo === 'carta' ? [e.carta] : [])))
    expect(CARTAS_DE_DESTINO).toHaveLength(10)
    for (const id of CARTAS_DE_DESTINO) expect(dadas, id).toContain(id)
    const agendados = new Set([...todosOsEfeitos.flatMap((e) => (e.tipo === 'agendar' ? [e.evento] : [])), 'umRostoConhecido', 'umDosDois'])
    for (const e of Object.values(EVENTOS)) if (e.tipo === 'consequencia') expect(agendados, e.id).toContain(e.id)
  })

  it('todo encontro é usado, e as duplas apontam para cartas de batalha', () => {
    const usados = new Set(todosOsEfeitos.flatMap((e) => (e.tipo === 'batalha' ? [e.encontro] : [])))
    for (const id of Object.keys(ENCONTROS)) expect(usados, id).toContain(id)
    expect(DUPLAS).toHaveLength(8)
    for (const d of DUPLAS) for (const id of [d.primeira, d.segunda]) expect(CARTAS[id]?.efeitosBatalha, id).toBeDefined()
  })

  it('lenda do povo só entra com fonte; criação do jogo aparece como criação', () => {
    for (const c of Object.values(CRIATURAS)) if (c.tradicao) expect(c.tradicao.fonte.url).toMatch(/^https:/)
    for (const id of ['general', 'cavaleiroSemRosto', 'esquecido', 'transformado'] as const) expect(CRIATURAS[id].tradicao).toBeUndefined()
  })

  it('todo evento oferece três cartas mesmo sem nenhuma condição cumprida', () => {
    for (const e of Object.values(EVENTOS)) {
      expect(new Set(e.escolhas.map((o) => o.id)).size).toBe(e.escolhas.length)
      expect(e.escolhas.filter((o) => !o.se).length, e.id).toBeGreaterThanOrEqual(2)
      expect(e.escolhas.length, e.id).toBeGreaterThanOrEqual(3)
    }
  })
})
