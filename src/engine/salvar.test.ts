import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { agir, novaCampanha } from './campanha'
import { apagar, carregar, carregarPerfil, descobrirSegredo, PERFIL_VAZIO, salvar } from './salvar'
import { criarIntegrante } from './integrantes'
import { APARENCIA_INICIAL } from './protagonista'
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
  it('campanha salva antes de existirem os bichos continua abrindo', async () => {
    const { bichos, ...antiga } = novaCampanha({ semente: 1 })
    await salvar(antiga as ReturnType<typeof novaCampanha>)
    expect((await carregar())!.bichos).toEqual(bichos)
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
  it('campanha salva com os personagens antigos volta com os de hoje', async () => {
    const c = novaCampanha({ semente: 1, personagem: { nome: 'Dona Cota', classe: 'payador', aparencia: APARENCIA_INICIAL.payador } })
    const antigo = (id: string, nome: string, novo: string) => ({ ...criarIntegrante(novo), id, nome })
    await salvar({
      ...c,
      integrantes: [...c.integrantes, antigo('chico', 'Chico Laço', 'firmina'), antigo('ibere', 'Iberê', 'sete'), criarIntegrante('bento')],
      lacos: [{ a: 'chico', b: 'ibere', motivo: '' }], juntos: { 'bento+chico': 2, 'chico+ibere': 1 },
      usadasHoje: ['conversa:chico'], caidos: [{ nome: 'Jango Trovador', classe: 'payador', causa: '' }],
      diario: [{ dia: 1, hora: 1, texto: 'Dona Cota viu Chico Laço chegar.' }],
      final: { id: 'guardiao', nome: '', texto: '', epilogos: [{ nome: 'Chico Laço', texto: 'Chico abriu uma mangueira de doma.' }, { nome: 'Os Lanceiros', texto: 'Ficam.' }] },
    })
    const lida = (await carregar())!
    expect(lida.integrantes.map((i) => [i.id, i.nome])).toEqual([['protagonista', 'Dona Cota'], ['firmina', 'Firmina'], ['sete', 'Sete'], ['bento', 'Bento Ferraz']])
    expect(lida.final!.epilogos).toEqual([{ nome: 'Firmina', texto: expect.stringMatching(/^Firmina abriu/) }, { nome: 'Os Lanceiros', texto: 'Ficam.' }])
    expect(lida.lacos[0]).toMatchObject({ a: 'firmina', b: 'sete' })
    expect(lida.juntos).toEqual({ 'bento+firmina': 2, 'firmina+sete': 1 })
    expect(lida.usadasHoje).toEqual(['conversa:firmina'])
    expect(lida.diario[0]!.texto).toBe('Dona Cota viu Firmina chegar.')
    expect((await carregarPerfil()).caidos[0]!.nome).toBe('Cirilo')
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
