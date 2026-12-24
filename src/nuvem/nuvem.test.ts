import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import { agir, apagar, carregar, carregarPerfil, descobrirSegredo, lerGuardado, novaCampanha, PERFIL_VAZIO, salvar, unirPerfis } from '../engine'
import { jogarCampanha } from '../engine/simulador'
import { lerCodigo, mostrarCodigo, novoCodigo } from './codigo'
import { Nuvem } from './nuvem'
import { ErroDaNuvem, type Registro, type Servico } from './servico'

/** Um banco de mentira, partilhado por vários aparelhos. */
class Banco implements Servico {
  fichas = new Map<string, Registro>()
  semRede = false
  antesDeGravar?: () => void
  private rede() { if (this.semRede) throw new ErroDaNuvem('semRede') }
  async ler(codigo: string) { this.rede(); return this.fichas.get(codigo) ?? null }
  async gravar(codigo: string, base: number, dados: Omit<Registro, 'revisao'>) {
    this.rede()
    this.antesDeGravar?.()
    if ((this.fichas.get(codigo)?.revisao ?? 0) !== base) return false
    this.fichas.set(codigo, { ...dados, revisao: base + 1 })
    return true
  }
  async apagar(codigo: string) { this.rede(); this.fichas.delete(codigo) }
}

/** Cada aparelho tem seu IndexedDB; `usar` põe o dele no lugar. */
function novoAparelho(banco: Banco) {
  const idb = new IDBFactory()
  const m = new Map<string, string>()
  const cofre = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
  return { nuvem: new Nuvem(banco, cofre), recarregar: () => new Nuvem(banco, cofre), usar: () => { globalThis.indexedDB = idb } }
}

let banco: Banco, pc: ReturnType<typeof novoAparelho>, celular: ReturnType<typeof novoAparelho>
beforeEach(() => {
  banco = new Banco()
  pc = novoAparelho(banco)
  celular = novoAparelho(banco)
  pc.usar()
})

const c1 = novaCampanha({ semente: 1 })
const c1b = agir(c1, { tipo: 'escolherCarta', cartaId: 'esconderCapim' })
const c2 = { ...novaCampanha({ semente: 2 }), id: c1.id + 1 }
const jogar = async (a: typeof pc, c: typeof c1) => { a.usar(); await salvar(c); a.nuvem.mudou() }
const naNuvem = () => JSON.parse([...banco.fichas.values()][0]!.campanha!)

/** PC com c1 guardada num código; devolve o código. */
const comCodigo = async () => {
  await salvar(c1)
  await pc.nuvem.criarCodigo()
  return pc.nuvem.estado.codigo!
}

describe('código', () => {
  it('lê o que mostra, com as trocas comuns de quem anota à mão', () => {
    for (let i = 0; i < 200; i++) {
      const c = novoCodigo()
      expect(c).toMatch(/^[0-9A-HJKMNP-TV-Z]{12}$/)
      expect(lerCodigo(mostrarCodigo(c))).toBe(c)
    }
    expect(lerCodigo(' abcd-o0il-23 45 ')).toBe('ABCD00112345')
    for (const ruim of ['', 'ABCD', 'ABCD-EFGH-JKMNP', 'UUUU-UUUU-UUUU', 'ABCD-EFGH-JKM/']) expect(lerCodigo(ruim)).toBeNull()
  })
})

describe('nuvem', () => {
  it('leva a jornada igual para o outro aparelho', async () => {
    const codigo = await comCodigo()
    const daqui = await lerGuardado()
    celular.usar()
    let trocou = 0
    celular.nuvem.aoTrocar = () => { trocou++ }
    await celular.nuvem.usarCodigo(mostrarCodigo(codigo).toLowerCase())
    expect(await lerGuardado()).toEqual(daqui)
    expect(trocou).toBe(1)
    expect(celular.nuvem.estado).toMatchObject({ codigo, progresso: 'guardado' })
  })

  it('segue a jornada de um aparelho para o outro e de volta, mesmo recarregando', async () => {
    const codigo = await comCodigo()
    celular.usar()
    await celular.nuvem.usarCodigo(codigo)
    await jogar(celular, c1b)
    await celular.nuvem.sincronizar()
    pc.usar()
    const depois = pc.recarregar()
    await depois.sincronizar()
    expect(await carregar()).toEqual(c1b)
    expect(depois.estado).toMatchObject({ codigo, progresso: 'guardado', conflito: null })
  })

  it('código errado ou sem jornada não mexe em nada', async () => {
    await salvar(c1)
    await expect(pc.nuvem.usarCodigo('abc')).rejects.toThrow('12 letras')
    await expect(pc.nuvem.usarCodigo('AAAA-AAAA-AAAA')).rejects.toThrow('Não achei')
    expect(pc.nuvem.estado.codigo).toBeNull()
    expect(await carregar()).toEqual(c1)
  })

  it('sem internet não mostra um código que não funcionaria', async () => {
    banco.semRede = true
    await expect(pc.nuvem.criarCodigo()).rejects.toThrow('Sem conexão')
    expect(pc.nuvem.estado.codigo).toBeNull()
  })

  it.each(['daqui', 'daNuvem'] as const)('com duas jornadas, pergunta e fica com a escolhida (%s)', async (qual) => {
    const codigo = await comCodigo()
    celular.usar()
    await salvar(c2)
    await descobrirSegredo('lugarVago')
    await celular.nuvem.usarCodigo(codigo)
    expect(celular.nuvem.estado.progresso).toBe('escolher')
    expect(await carregar()).toEqual(c2)
    expect(naNuvem()).toEqual(c1)
    await celular.nuvem.escolher(qual)
    const fica = qual === 'daqui' ? c2 : c1
    expect(await carregar()).toEqual(fica)
    expect(naNuvem()).toEqual(fica)
    expect((await carregarPerfil()).segredos).toEqual(['lugarVago'])
    expect(celular.nuvem.estado).toMatchObject({ progresso: 'guardado', conflito: null })
  })

  it('desistir do código no meio da escolha deixa as duas jornadas como estavam', async () => {
    const codigo = await comCodigo()
    celular.usar()
    await salvar(c2)
    await celular.nuvem.usarCodigo(codigo)
    await celular.nuvem.parar()
    expect(await carregar()).toEqual(c2)
    expect(naNuvem()).toEqual(c1)
    expect(celular.nuvem.estado).toMatchObject({ codigo: null, conflito: null })
  })

  it('não troca a jornada aberta na tela; acerta ao voltar ao menu', async () => {
    const codigo = await comCodigo()
    celular.usar()
    await celular.nuvem.usarCodigo(codigo)
    await jogar(celular, c1b)
    await celular.nuvem.sincronizar()
    await jogar(pc, c2)
    pc.nuvem.jogando = true
    await pc.nuvem.sincronizar()
    expect(await carregar()).toEqual(c2)
    expect(naNuvem()).toEqual(c1b)
    expect(pc.nuvem.estado.progresso).toBe('pendente')
    pc.nuvem.jogando = false
    await pc.nuvem.sincronizar()
    expect(pc.nuvem.estado.progresso).toBe('escolher')
  })

  it('não sobrescreve quem gravou no mesmo instante', async () => {
    const codigo = await comCodigo()
    await jogar(pc, c1b)
    banco.antesDeGravar = () => {
      banco.antesDeGravar = undefined
      banco.fichas.set(codigo, { ...banco.fichas.get(codigo)!, campanha: JSON.stringify(c2), revisao: 2 })
    }
    await pc.nuvem.sincronizar()
    expect(naNuvem()).toEqual(c2)
    expect(pc.nuvem.estado.progresso).toBe('pendente')
    await pc.nuvem.sincronizar()
    expect(pc.nuvem.estado.progresso).toBe('escolher')
  })

  it('jornada terminada num aparelho não volta pelo outro', async () => {
    const fim = jogarCampanha({ semente: 9 })
    await salvar({ ...c1, id: fim.id })
    await pc.nuvem.criarCodigo()
    celular.usar()
    await celular.nuvem.usarCodigo(pc.nuvem.estado.codigo!)
    await jogar(celular, fim)
    await apagar()
    celular.nuvem.mudou()
    await celular.nuvem.sincronizar()
    await jogar(pc, { ...c1b, id: fim.id })
    await pc.nuvem.sincronizar()
    expect(await carregar()).toBeNull()
    expect((await carregarPerfil()).campanhas).toBe(1)
  })

  it('sem internet, joga e guarda depois', async () => {
    await comCodigo()
    banco.semRede = true
    await jogar(pc, c1b)
    await pc.nuvem.sincronizar()
    expect(pc.nuvem.estado).toMatchObject({ progresso: 'pendente', erro: expect.stringContaining('Sem conexão') })
    banco.semRede = false
    await pc.nuvem.sincronizar()
    expect(naNuvem()).toEqual(c1b)
  })

  it('apagar da internet mantém o progresso daqui, e o outro aparelho não a recria', async () => {
    const codigo = await comCodigo()
    celular.usar()
    await celular.nuvem.usarCodigo(codigo)
    pc.usar()
    await pc.nuvem.apagar()
    expect(await carregar()).toEqual(c1)
    await jogar(celular, c1b)
    await celular.nuvem.sincronizar()
    expect(banco.fichas.size).toBe(0)
    expect(celular.nuvem.estado.codigo).toBeNull()
    expect(await carregar()).toEqual(c1b)
  })

  it('não apaga uma jornada de versão mais nova do jogo', async () => {
    const codigo = await comCodigo()
    banco.fichas.set(codigo, { revisao: 5, campanha: JSON.stringify({ ...c1, versao: 2 }), perfil: JSON.stringify(PERFIL_VAZIO) })
    await jogar(pc, c1b)
    await pc.nuvem.sincronizar()
    expect(pc.nuvem.estado.erro).toContain('Recarrega')
    expect(banco.fichas.get(codigo)!.revisao).toBe(5)
  })

  it('uma campanha inteira passa por JSON sem mudar e cabe na ficha', () => {
    let maior = 0
    for (let semente = 1; semente <= 10; semente++) {
      jogarCampanha({ semente }, (c) => {
        const texto = JSON.stringify(c)
        maior = Math.max(maior, texto.length)
        expect(JSON.parse(texto)).toEqual(c)
      })
    }
    expect(maior).toBeLessThan(200_000)
  })
})

it('unirPerfis soma as descobertas e guarda o nível mais alto', () => {
  const a = { ...PERFIL_VAZIO, cartas: ['x', 'y'], nivelLiberado: 3 as const }
  const b = { ...PERFIL_VAZIO, cartas: ['y', 'z'], campanhas: 2, ultimaCampanha: 7 }
  expect(unirPerfis(a, b)).toMatchObject({ cartas: ['x', 'y', 'z'], nivelLiberado: 3, campanhas: 2, ultimaCampanha: 7 })
})
