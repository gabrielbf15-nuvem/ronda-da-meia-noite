import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import { agir, apagar, carregar, carregarPerfil, descobrirSegredo, lerGuardado, novaCampanha, PERFIL_VAZIO, salvar, unirPerfis } from '../engine'
import { jogarCampanha } from '../engine/simulador'
import { Conta } from './conta'
import type { Registro, Servico, Usuario } from './servico'

/** Um serviço de mentira, partilhado por vários aparelhos. */
class Nuvem {
  contas = new Map<string, string>()
  fichas = new Map<string, Registro>()
  semRede = false
  antesDeGravar?: () => void
  aparelho(): Servico {
    let u: Usuario | null = null
    const rede = () => { if (this.semRede) throw Object.assign(new Error(), { code: 'unavailable' }) }
    return {
      atual: async () => u,
      criar: async (email, senha) => {
        rede()
        if (this.contas.has(email)) throw { code: 'auth/email-already-in-use' }
        this.contas.set(email, senha)
        return (u = { uid: email, email, confirmado: false })
      },
      entrar: async (email, senha) => {
        rede()
        if (this.contas.get(email) !== senha) throw { code: 'auth/invalid-credential' }
        return (u = { uid: email, email, confirmado: true })
      },
      recuperarSenha: async () => rede(),
      confirmarEmail: async () => rede(),
      sair: async () => { u = null },
      apagar: async (senha) => {
        rede()
        if (this.contas.get(u!.uid) !== senha) throw { code: 'auth/wrong-password' }
        this.fichas.delete(u!.uid)
        this.contas.delete(u!.uid)
        u = null
      },
      ler: async (uid) => { rede(); return this.fichas.get(uid) ?? null },
      gravar: async (uid, base, dados) => {
        rede()
        this.antesDeGravar?.()
        if ((this.fichas.get(uid)?.revisao ?? 0) !== base) return false
        this.fichas.set(uid, { ...dados, revisao: base + 1 })
        return true
      },
    }
  }
}

const cofreDe = (m: Map<string, string>) => ({
  getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k),
})

/** Cada aparelho tem seu IndexedDB; `usar` põe o dele no lugar. */
function novoAparelho(nuvem: Nuvem) {
  const banco = new IDBFactory()
  const cofre = new Map<string, string>()
  const servico = nuvem.aparelho()
  const conta = new Conta(async () => servico, cofreDe(cofre))
  /** Recarregar a página: conta nova na memória, mesmo cofre. `vencida` tira a sessão, como o Firebase faz. */
  const recarregar = async (vencida: boolean) => {
    if (vencida) await servico.sair()
    const nova = new Conta(async () => servico, cofreDe(cofre))
    await nova.abrir()
    return nova
  }
  return { conta, recarregar, usar: () => { globalThis.indexedDB = banco } }
}

const E = 'a@b.com', S = 'segredo-1'
let nuvem: Nuvem, pc: ReturnType<typeof novoAparelho>, celular: ReturnType<typeof novoAparelho>
beforeEach(() => {
  nuvem = new Nuvem()
  pc = novoAparelho(nuvem)
  celular = novoAparelho(nuvem)
  pc.usar()
})

const c1 = novaCampanha({ semente: 1 })
const c1b = agir(c1, { tipo: 'escolherCarta', cartaId: 'esconderCapim' })
const c2 = { ...novaCampanha({ semente: 2 }), id: c1.id + 1 }
const jogar = async (a: typeof pc, c: typeof c1) => { a.usar(); await salvar(c); a.conta.mudou() }

describe('conta', () => {
  it('leva o que já foi jogado para a conta e traz igual no outro aparelho', async () => {
    await salvar(c1)
    await pc.conta.criar(E, S)
    expect(pc.conta.estado.progresso).toBe('guardado')
    const daqui = await lerGuardado()
    celular.usar()
    let trocou = 0
    celular.conta.aoTrocar = () => { trocou++ }
    await celular.conta.entrar(E, S)
    expect(await lerGuardado()).toEqual(daqui)
    expect(trocou).toBe(1)
  })

  it('segue a jornada de um aparelho para o outro e de volta', async () => {
    await salvar(c1)
    await pc.conta.criar(E, S)
    celular.usar()
    await celular.conta.entrar(E, S)
    await jogar(celular, c1b)
    await celular.conta.sincronizar()
    pc.usar()
    await pc.conta.sincronizar()
    expect(await carregar()).toEqual(c1b)
    expect(pc.conta.estado.conflito).toBeNull()
  })

  it.each(['daqui', 'daConta'] as const)('com duas jornadas, pergunta e fica com a escolhida (%s)', async (qual) => {
    await salvar(c1)
    await pc.conta.criar(E, S)
    celular.usar()
    await salvar(c2)
    await descobrirSegredo('lugarVago')
    await celular.conta.entrar(E, S)
    expect(celular.conta.estado.progresso).toBe('escolher')
    expect(await carregar()).toEqual(c2)
    expect(JSON.parse(nuvem.fichas.get(E)!.campanha!)).toEqual(c1)
    await celular.conta.escolher(qual)
    const fica = qual === 'daqui' ? c2 : c1
    expect(await carregar()).toEqual(fica)
    expect(JSON.parse(nuvem.fichas.get(E)!.campanha!)).toEqual(fica)
    expect((await carregarPerfil()).segredos).toEqual(['lugarVago'])
    expect(celular.conta.estado).toMatchObject({ progresso: 'guardado', conflito: null })
  })

  it('não troca a jornada aberta na tela; acerta ao voltar ao menu', async () => {
    await salvar(c1)
    await pc.conta.criar(E, S)
    celular.usar()
    await celular.conta.entrar(E, S)
    await jogar(celular, c1b)
    await celular.conta.sincronizar()
    await jogar(pc, c2)
    pc.conta.jogando = true
    await pc.conta.sincronizar()
    expect(await carregar()).toEqual(c2)
    expect(JSON.parse(nuvem.fichas.get(E)!.campanha!)).toEqual(c1b)
    expect(pc.conta.estado.progresso).toBe('pendente')
    pc.conta.jogando = false
    await pc.conta.sincronizar()
    expect(pc.conta.estado.progresso).toBe('escolher')
  })

  it('não sobrescreve quem gravou no mesmo instante', async () => {
    await salvar(c1)
    await pc.conta.criar(E, S)
    await jogar(pc, c1b)
    nuvem.antesDeGravar = () => {
      nuvem.antesDeGravar = undefined
      nuvem.fichas.set(E, { ...nuvem.fichas.get(E)!, campanha: JSON.stringify(c2), revisao: 2 })
    }
    await pc.conta.sincronizar()
    expect(JSON.parse(nuvem.fichas.get(E)!.campanha!)).toEqual(c2)
    expect(pc.conta.estado.progresso).toBe('pendente')
    await pc.conta.sincronizar()
    expect(pc.conta.estado.progresso).toBe('escolher')
  })

  it('jornada terminada num aparelho não volta pelo outro', async () => {
    const jogo = { ...jogarCampanha({ semente: 9 }) }
    const meio = { ...c1, id: jogo.id }
    await salvar(meio)
    await pc.conta.criar(E, S)
    celular.usar()
    await celular.conta.entrar(E, S)
    await jogar(celular, jogo)
    await apagar()
    celular.conta.mudou()
    await celular.conta.sincronizar()
    await jogar(pc, { ...c1b, id: jogo.id })
    await pc.conta.sincronizar()
    expect(await carregar()).toBeNull()
    expect((await carregarPerfil()).campanhas).toBe(1)
  })

  it('sem internet, joga e guarda depois; sair avisa que falta guardar', async () => {
    await salvar(c1)
    await pc.conta.criar(E, S)
    nuvem.semRede = true
    await jogar(pc, c1b)
    await pc.conta.sincronizar()
    expect(pc.conta.estado).toMatchObject({ progresso: 'pendente', erro: expect.stringContaining('Sem conexão') })
    expect(await pc.conta.sair()).toBe(false)
    expect(await carregar()).toEqual(c1b)
    nuvem.semRede = false
    expect(await pc.conta.sair()).toBe(true)
    expect(JSON.parse(nuvem.fichas.get(E)!.campanha!)).toEqual(c1b)
    expect(await lerGuardado()).toEqual({ campanha: null, perfil: PERFIL_VAZIO })
    expect(pc.conta.estado.usuario).toBeNull()
  })

  it('apagar a conta mantém o progresso daqui, e o outro aparelho não a recria', async () => {
    await salvar(c1)
    await pc.conta.criar(E, S)
    celular.usar()
    await celular.conta.entrar(E, S)
    pc.usar()
    await expect(pc.conta.apagar('errada')).rejects.toThrow('não conferem')
    await pc.conta.apagar(S)
    expect(nuvem.fichas.size).toBe(0)
    expect(await carregar()).toEqual(c1)
    await jogar(celular, c1b)
    await celular.conta.sincronizar()
    expect(nuvem.fichas.size).toBe(0)
    expect(celular.conta.estado.usuario).toBeNull()
    expect(await carregar()).toEqual(c1b)
  })

  describe('conta nova num navegador que ficou ligado a outra', () => {
    const outra = 'outra@b.com'
    const preparar = async () => {
      await salvar(c1)
      await pc.conta.criar(E, S)
      const conta = await pc.recarregar(true)
      expect(conta.estado.usuario).toBeNull()
      await conta.criar(outra, S)
      expect(conta.estado).toMatchObject({ progresso: 'escolher', deOutraConta: true })
      expect(await carregar()).toEqual(c1)
      expect(nuvem.fichas.has(outra)).toBe(false)
      return conta
    }
    it('leva o progresso se o jogador quiser', async () => {
      const conta = await preparar()
      await conta.resolverOutraConta(true)
      expect(await carregar()).toEqual(c1)
      expect(JSON.parse(nuvem.fichas.get(outra)!.campanha!)).toEqual(c1)
      expect(conta.estado).toMatchObject({ progresso: 'guardado', deOutraConta: false })
    })
    it('só apaga se o jogador mandar', async () => {
      const conta = await preparar()
      await conta.resolverOutraConta(false)
      expect(await carregar()).toBeNull()
      expect(nuvem.fichas.get(outra)!.campanha).toBeNull()
      expect(JSON.parse(nuvem.fichas.get(E)!.campanha!)).toEqual(c1)
    })
    it('pergunta de novo depois de recarregar, e sair não mexe em nada', async () => {
      await preparar()
      const conta = await pc.recarregar(false)
      expect(conta.estado.deOutraConta).toBe(true)
      expect(await conta.sair()).toBe(true)
      expect(await carregar()).toEqual(c1)
      await conta.entrar(E, S)
      expect(conta.estado).toMatchObject({ progresso: 'guardado', deOutraConta: false })
      expect(await carregar()).toEqual(c1)
    })
  })

  it('não apaga uma jornada de versão mais nova do jogo', async () => {
    await pc.conta.criar(E, S)
    nuvem.fichas.set(E, { revisao: 5, campanha: JSON.stringify({ ...c1, versao: 2 }), perfil: JSON.stringify(PERFIL_VAZIO) })
    await jogar(pc, c1)
    await pc.conta.sincronizar()
    expect(pc.conta.estado.erro).toContain('Recarrega')
    expect(nuvem.fichas.get(E)!.revisao).toBe(5)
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
