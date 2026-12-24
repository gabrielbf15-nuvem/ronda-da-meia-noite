import { campanhaValida, lerGuardado, PERFIL_VAZIO, trocarGuardado, unirPerfis, type Guardado } from '../engine'
import type { Campanha, Perfil } from '../engine/tipos'
import { ErroDeConta, traduzir, type Registro, type Servico, type Usuario } from './servico'

/*
 * O jogo sempre salva primeiro neste navegador; a conta é uma cópia que segue o jogador.
 * Cada gravação na conta tem um número de revisão. Se outro aparelho gravou antes, nada é
 * sobrescrito: no menu, o progresso é juntado, e se houver duas jornadas o jogador escolhe.
 */
const CHAVE = 'ronda.conta'
const ESPERA = 30_000

interface Vinculo {
  uid: string
  /** Última revisão da conta que este navegador conhece. */
  revisao: number
  /** Há progresso aqui que ainda não foi para a conta. */
  pendente: boolean
}

export interface Conflito { daqui: Campanha; daConta: Campanha }

export interface EstadoDaConta {
  usuario: Usuario | null
  /** Verdadeiro enquanto o jogo confere quem está conectado. */
  abrindo: boolean
  progresso: 'guardado' | 'enviando' | 'pendente' | 'escolher'
  /** Por que o progresso ainda não foi para a conta. */
  erro: string | null
  conflito: Conflito | null
  /** O progresso deste navegador veio de outra conta, e o jogador ainda não disse o que fazer com ele. */
  deOutraConta: boolean
}

const FORA: EstadoDaConta = { usuario: null, abrindo: false, progresso: 'guardado', erro: null, conflito: null, deOutraConta: false }

export class Conta {
  estado: EstadoDaConta = FORA
  /** Chamado quando o progresso deste navegador é trocado pelo da conta. */
  aoTrocar: () => void = () => undefined
  /** No meio de uma jornada, o que está aberto na tela não pode ser trocado. */
  jogando = false

  private servico: Promise<Servico> | null = null
  private ouvintes = new Set<() => void>()
  private fila: Promise<unknown> = Promise.resolve()
  private relogio: ReturnType<typeof setTimeout> | undefined
  private mudancas = 0

  constructor(private readonly abrirServico: () => Promise<Servico>, private readonly cofre: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) {}

  ouvir = (f: () => void) => {
    this.ouvintes.add(f)
    return () => { this.ouvintes.delete(f) }
  }

  /** Ao abrir o jogo. Quem nunca entrou numa conta não carrega nada nem fala com o serviço. */
  async abrir(): Promise<void> {
    if (!this.vinculo() || this.estado.usuario) return
    this.mudar({ abrindo: true })
    try {
      const usuario = await (await this.ligar()).atual()
      this.mudar({ usuario, abrindo: false })
      if (usuario) await this.sincronizar()
    } catch (e) {
      this.mudar({ abrindo: false, erro: traduzir(e).message })
    }
  }

  criar = (email: string, senha: string) => this.conectar((s) => s.criar(email, senha))
  entrar = (email: string, senha: string) => this.conectar((s) => s.entrar(email, senha))
  recuperarSenha = (email: string) => this.pedir((s) => s.recuperarSenha(email))
  confirmarEmail = () => this.pedir((s) => s.confirmarEmail())

  /** O progresso daqui mudou: vai para a conta daqui a pouco. */
  mudou(): void {
    const v = this.vinculo()
    if (!v) return
    this.mudancas++
    this.guardarVinculo({ ...v, pendente: true })
    if (!this.estado.usuario) return
    if (this.estado.progresso !== 'escolher') this.mudar({ progresso: 'pendente' })
    this.relogio ??= setTimeout(() => void this.sincronizar(), ESPERA)
  }

  /** Manda o que falta e traz o que mudou em outro aparelho. Uma vez de cada vez. */
  sincronizar(): Promise<void> {
    clearTimeout(this.relogio)
    this.relogio = undefined
    return this.enfileirar(async () => {
      const { usuario } = this.estado
      if (!usuario) return
      try {
        await this.conferir(usuario.uid)
      } catch (e) {
        this.mudar({ progresso: 'pendente', erro: traduzir(e).message })
      }
    })
  }

  /** A resposta do jogador quando há uma jornada aqui e outra na conta. */
  escolher(qual: 'daqui' | 'daConta'): Promise<void> {
    return this.enfileirar(async () => {
      const { usuario } = this.estado
      if (!usuario) return
      try {
        await this.conferir(usuario.uid, qual)
      } catch (e) {
        throw traduzir(e)
      }
    })
  }

  /** A resposta do jogador quando o progresso daqui era de outra conta. */
  resolverOutraConta(levar: boolean): Promise<void> {
    return this.enfileirar(async () => {
      const { usuario, deOutraConta } = this.estado
      if (!usuario || !deOutraConta) return
      try {
        if (!levar) {
          await trocarGuardado({ campanha: null, perfil: PERFIL_VAZIO })
          this.aoTrocar()
        }
        this.guardarVinculo({ uid: usuario.uid, revisao: 0, pendente: true })
        this.mudar({ deOutraConta: false, progresso: 'enviando' })
        await this.conferir(usuario.uid)
      } catch (e) {
        this.mudar({ progresso: 'pendente', erro: traduzir(e).message })
      }
    })
  }

  /**
   * Sai e limpa o progresso deste navegador, para outra pessoa poder usar.
   * Devolve false, sem sair, se algo daqui ainda não chegou à conta.
   */
  async sair(mesmoAssim = false): Promise<boolean> {
    if (this.estado.deOutraConta) {
      // O que está aqui não é desta conta: sair não mexe nele.
      await this.pedir((s) => s.sair())
      this.mudar(FORA)
      return true
    }
    if (!mesmoAssim) {
      await this.sincronizar()
      if (this.vinculo()?.pendente) return false
    }
    return this.enfileirar(async () => {
      await this.pedir((s) => s.sair())
      // Primeiro o vínculo: se a página fechar no meio, este navegador não se passa por atualizado.
      this.soltarVinculo()
      await trocarGuardado({ campanha: null, perfil: PERFIL_VAZIO })
      this.aoTrocar()
      this.mudar(FORA)
      return true
    })
  }

  /** Apaga a conta e o progresso guardado nela. O deste navegador continua. */
  apagar(senha: string): Promise<void> {
    return this.enfileirar(async () => {
      await this.pedir((s) => s.apagar(senha))
      this.esquecer()
    })
  }

  // ---------- por dentro

  private mudar(parte: Partial<EstadoDaConta>) {
    this.estado = { ...this.estado, ...parte }
    this.ouvintes.forEach((f) => f())
  }

  private ligar(): Promise<Servico> {
    this.servico ??= this.abrirServico().catch((e) => {
      this.servico = null
      // O pedaço do jogo que fala com a conta não baixou.
      throw new ErroDeConta(typeof e?.code === 'string' ? e.code : 'unavailable')
    })
    return this.servico
  }

  private async pedir<T>(f: (s: Servico) => Promise<T>): Promise<T> {
    try {
      return await f(await this.ligar())
    } catch (e) {
      throw traduzir(e)
    }
  }

  private enfileirar<T>(f: () => Promise<T>): Promise<T> {
    const vez = this.fila.then(f)
    this.fila = vez.catch(() => undefined)
    return vez
  }

  private async conectar(f: (s: Servico) => Promise<Usuario>): Promise<void> {
    const usuario = await this.pedir(f)
    if (!this.vinculo()) this.guardarVinculo({ uid: usuario.uid, revisao: 0, pendente: true })
    this.mudar({ ...FORA, usuario, progresso: 'enviando' })
    await this.sincronizar()
  }

  private async conferir(uid: string, escolha?: 'daqui' | 'daConta'): Promise<void> {
    let v = this.vinculo()
    if (!v) return
    if (v.uid !== uid) {
      // Outra conta usou este navegador e não saiu. Só o jogador decide o destino do que ela deixou.
      const { campanha, perfil } = await lerGuardado()
      if (campanha || !igual(perfil, PERFIL_VAZIO)) return this.mudar({ progresso: 'escolher', erro: null, deOutraConta: true })
      v = { uid, revisao: 0, pendente: true }
      this.guardarVinculo(v)
    }
    const s = await this.ligar()
    if (this.estado.progresso !== 'escolher') this.mudar({ progresso: 'enviando' })
    const marca = this.mudancas
    const registro = await s.ler(uid)

    if (!registro && v.revisao > 0) {
      // A conta foi apagada em outro aparelho. O progresso daqui fica com quem está jogando.
      await s.sair()
      this.esquecer()
      return
    }

    const aqui = await lerGuardado()
    let novo: Guardado = aqui
    let enviar = v.pendente
    if (registro && registro.revisao !== v.revisao) {
      if (this.jogando) return this.mudar({ progresso: 'pendente', erro: 'Outro aparelho jogou com esta conta. Volta ao menu para acertar as jornadas.' })
      const la = abrirRegistro(registro)
      const campanha = v.pendente ? juntarCampanhas(aqui, la, escolha) : la.campanha
      if (campanha === undefined) {
        return this.mudar({ progresso: 'escolher', erro: null, conflito: { daqui: aqui.campanha!, daConta: la.campanha! } })
      }
      novo = { campanha, perfil: v.pendente ? unirPerfis(la.perfil, aqui.perfil) : la.perfil }
      enviar = !igual(novo, la)
      // O jogador pode ter começado a jogar enquanto a resposta vinha.
      if (this.jogando || this.mudancas !== marca) return this.mudar({ progresso: 'pendente' })
      await trocarGuardado(novo)
      this.guardarVinculo({ uid, revisao: registro.revisao, pendente: enviar })
      this.aoTrocar()
    }

    const base = registro?.revisao ?? 0
    if (enviar) {
      const foi = await s.gravar(uid, base, { campanha: novo.campanha && JSON.stringify(novo.campanha), perfil: JSON.stringify(novo.perfil) })
      // Outro aparelho gravou neste instante: a próxima conferência resolve.
      if (!foi) return this.mudar({ progresso: 'pendente' })
    }
    const pendente = this.mudancas !== marca
    this.guardarVinculo({ uid, revisao: enviar ? base + 1 : base, pendente })
    this.mudar({ progresso: pendente ? 'pendente' : 'guardado', erro: null, conflito: null })
  }

  private vinculo(): Vinculo | null {
    try {
      const v = JSON.parse(this.cofre.getItem(CHAVE) ?? 'null') as Partial<Vinculo> | null
      return v && typeof v.uid === 'string' && typeof v.revisao === 'number' ? { uid: v.uid, revisao: v.revisao, pendente: v.pendente !== false } : null
    } catch {
      return null
    }
  }

  private guardarVinculo(v: Vinculo) {
    this.cofre.setItem(CHAVE, JSON.stringify(v))
  }

  private soltarVinculo() {
    clearTimeout(this.relogio)
    this.relogio = undefined
    this.cofre.removeItem(CHAVE)
  }

  private esquecer() {
    this.soltarVinculo()
    this.mudar(FORA)
  }
}

function abrirRegistro(r: Registro): Guardado {
  let campanha: unknown, perfil: Partial<Perfil>
  try {
    campanha = r.campanha === null ? null : JSON.parse(r.campanha)
    perfil = JSON.parse(r.perfil)
  } catch {
    throw new ErroDeConta('desconhecido')
  }
  // Melhor parar do que trocar por null uma jornada que esta versão do jogo não entende.
  if ((campanha !== null && !campanhaValida(campanha)) || (perfil.versao ?? 1) !== 1) throw new ErroDeConta('versao')
  return { campanha: campanha as Campanha | null, perfil: { ...PERFIL_VAZIO, ...perfil } }
}

/** A jornada que fica, ou undefined se o jogador precisa escolher. */
function juntarCampanhas(aqui: Guardado, la: Guardado, escolha?: 'daqui' | 'daConta'): Campanha | null | undefined {
  if (escolha) return escolha === 'daqui' ? aqui.campanha : la.campanha
  // Uma jornada que já terminou no outro aparelho não volta.
  const viva = (c: Campanha | null, outro: Perfil) => (c && c.fase !== 'final' && outro.ultimaCampanha === c.id ? null : c)
  const a = viva(aqui.campanha, la.perfil), b = viva(la.campanha, aqui.perfil)
  if (!a || !b) return a ?? b
  return igual(a, b) ? b : undefined
}

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
