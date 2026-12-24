import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { agir, novaCampanha } from './campanha'
import { apagar, carregar, carregarPerfil, descobrirSegredo, PERFIL_VAZIO, salvar } from './salvar'
import { jogarCampanha } from './simulador'

beforeEach(() => { globalThis.indexedDB = new IDBFactory() })

const estragarAtual = () => new Promise<void>((resolve) => {
  const pedido = indexedDB.open('ronda-da-meia-noite', 1)
  pedido.onsuccess = () => {
    const t = pedido.result.transaction('dados', 'readwrite')
    t.objectStore('dados').put({ quebrado: true }, 'campanha')
    t.oncomplete = () => { pedido.result.close(); resolve() }
  }
})

describe('salvamento', () => {
  it('sem nada salvo devolve null e perfil vazio', async () => {
    expect(await carregar()).toBeNull()
    expect(await carregarPerfil()).toEqual(PERFIL_VAZIO)
  })
  it('devolve a campanha igual', async () => {
    const c = novaCampanha({ semente: 1 })
    await salvar(c)
    expect(await carregar()).toEqual(c)
  })
  it('se a gravação atual se estragar, volta para a anterior', async () => {
    const primeira = novaCampanha({ semente: 1 })
    await salvar(primeira)
    await salvar(agir(primeira, { tipo: 'escolherCarta', cartaId: 'esconderCapim' }))
    await estragarAtual()
    expect(await carregar()).toEqual(primeira)
  })
  it('apagar tira a campanha e mantém o perfil', async () => {
    await salvar(jogarCampanha({ semente: 9 }))
    await apagar()
    expect(await carregar()).toBeNull()
    expect((await carregarPerfil()).finais).toHaveLength(1)
  })
  it('conta a campanha terminada uma vez só', async () => {
    const fim = jogarCampanha({ semente: 9 })
    await salvar(fim)
    await salvar(fim)
    const p = await carregarPerfil()
    expect(p.campanhas).toBe(1)
    expect(p.ultimoFinal).toBe(fim.final!.id)
    expect(novaCampanha({ semente: 2, perfil: p }).legado.eventosVistos).toEqual(p.eventos)
  })
  it('final sem derrota libera o próximo nível; derrota não', async () => {
    const c = novaCampanha({ semente: 1 })
    const final = (id: 'guardiao' | 'fogueiraApagada', n: number) => ({ ...c, id: n, final: { id, nome: '', texto: '', epilogos: [] } })
    await salvar(final('fogueiraApagada', 1))
    expect((await carregarPerfil()).nivelLiberado).toBe(1)
    await salvar(final('guardiao', 2))
    expect((await carregarPerfil()).nivelLiberado).toBe(2)
    await salvar(final('guardiao', 3))
    expect((await carregarPerfil()).nivelLiberado).toBe(2)
  })
  it('guarda a carta secreta descoberta', async () => {
    await descobrirSegredo('lugarVago')
    await descobrirSegredo('lugarVago')
    expect((await carregarPerfil()).segredos).toEqual(['lugarVago'])
    await expect(descobrirSegredo('golpeDeAdaga')).rejects.toThrow()
  })
})
