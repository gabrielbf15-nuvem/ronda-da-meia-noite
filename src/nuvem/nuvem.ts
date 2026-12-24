import { campanhaValida, lerGuardado, PERFIL_VAZIO, trocarGuardado, unirPerfis, type Guardado } from '../engine'
import type { Campanha, Perfil } from '../engine/tipos'
import { lerCodigo, novoCodigo } from './codigo'
import { ErroDaNuvem, type Registro, type Servico } from './servico'

/*
 * O jogo sempre salva primeiro neste navegador. Quem cria um código guarda também uma cópia na
 * nuvem, que o código abre em qualquer aparelho. Cada gravação na nuvem tem um número de revisão:
 * se outro aparelho gravou antes, nada é sobrescrito. No menu, o progresso é juntado, e se houver
 * duas jornadas o jogador escolhe.
 */
const CHAVE = 'ronda.nuvem'
const ESPERA = 30_000

interface Vinculo {
  codigo: string
  /** Última revisão da nuvem que este navegador conhece. */
  revisao: number
  /** Há progresso aqui que ainda não foi para a nuvem. */
  pendente: boolean
}

export interface Conflito { daqui: Campanha; daNuvem: Campanha }

export interface EstadoDaNuvem {
  codigo: string | null
  progresso: 'guardado' | 'enviando' | 'pendente' | 'escolher'
  /** Por que o progresso ainda não foi para a nuvem. */
  erro: string | null
  conflito: Conflito | null
}

const SEM_CODIGO: EstadoDaNuvem = { codigo: null, progresso: 'guardado', erro: null, conflito: null }

const motivo = (e: unknown) => (e instanceof ErroDaNuvem ? e : new ErroDaNuvem('outro'))

export class Nuvem {
  estado: EstadoDaNuvem
  /** Chamado quando o progresso deste navegador é trocado pelo da nuvem. */
  aoTrocar: () => void = () => undefined
  /** No meio de uma jornada, o que está aberto na tela não pode ser trocado. */
  jogando = false

  private ouvintes = new Set<() => void>()
  private fila: Promise<unknown> = Promise.resolve()
  private relogio: ReturnType<typeof setTimeout> | undefined
  private mudancas = 0

  constructor(private readonly servico: Servico, private readonly cofre: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) {
    const v = this.vinculo()
    this.estado = v ? { ...SEM_CODIGO, codigo: v.codigo, progresso: v.pendente ? 'pendente' : 'guardado' } : SEM_CODIGO
  }

  ouvir = (f: () => void) => {
    this.ouvintes.add(f)
    return () => { this.ouvintes.delete(f) }
  }

  /** Guarda o progresso daqui na nuvem. O código só aparece depois que a cópia chegou lá. */
  criarCodigo(): Promise<void> {
    return this.enfileirar(async () => {
      if (this.vinculo()) return
      const codigo = novoCodigo()
      const { campanha, perfil } = await lerGuardado()
      if (!(await this.servico.gravar(codigo, 0, fechar({ campanha, perfil })))) throw new ErroDaNuvem('outro')
      this.guardarVinculo({ codigo, revisao: 1, pendente: false })
      this.mudar({ ...SEM_CODIGO, codigo })
    })
  }

  /** Liga este aparelho a uma jornada que já está na nuvem. */
  usarCodigo(texto: string): Promise<void> {
    return this.enfileirar(async () => {
      const codigo = lerCodigo(texto)
      if (!codigo) throw new ErroDaNuvem('codigo')
      const registro = await this.servico.ler(codigo)
      if (!registro) throw new ErroDaNuvem('naoAchei')
      abrirRegistro(registro)
      const { campanha, perfil } = await lerGuardado()
      this.guardarVinculo({ codigo, revisao: 0, pendente: campanha !== null || !igual(perfil, PERFIL_VAZIO) })
      this.mudar({ ...SEM_CODIGO, codigo, progresso: 'enviando' })
      await this.conferirOuAvisar(codigo)
    })
  }

  /** O progresso daqui mudou: vai para a nuvem daqui a pouco. */
  mudou(): void {
    const v = this.vinculo()
    if (!v) return
    this.mudancas++
    this.guardarVinculo({ ...v, pendente: true })
    if (this.estado.progresso !== 'escolher') this.mudar({ progresso: 'pendente' })
    this.relogio ??= setTimeout(() => void this.sincronizar(), ESPERA)
  }

  /** Manda o que falta e traz o que mudou em outro aparelho. Uma vez de cada vez. */
  sincronizar(): Promise<void> {
    this.pararRelogio()
    return this.enfileirar(async () => {
      if (this.estado.codigo) await this.conferirOuAvisar(this.estado.codigo)
    })
  }

  /** A resposta do jogador quando há uma jornada aqui e outra na nuvem. */
  escolher(qual: 'daqui' | 'daNuvem'): Promise<void> {
    return this.enfileirar(async () => {
      if (this.estado.codigo) await this.conferir(this.estado.codigo, qual)
    })
  }

  /** Esquece o código neste aparelho. O progresso daqui e o da nuvem continuam onde estão. */
  parar(): Promise<void> {
    return this.enfileirar(async () => this.esquecer())
  }

  /** Apaga a cópia da nuvem. O progresso deste aparelho continua. */
  apagar(): Promise<void> {
    return this.enfileirar(async () => {
      if (!this.estado.codigo) return
      await this.servico.apagar(this.estado.codigo)
      this.esquecer()
    })
  }

  // ---------- por dentro

  private mudar(parte: Partial<EstadoDaNuvem>) {
    this.estado = { ...this.estado, ...parte }
    this.ouvintes.forEach((f) => f())
  }

  private enfileirar<T>(f: () => Promise<T>): Promise<T> {
    const vez = this.fila.then(f).catch((e) => { throw motivo(e) })
    this.fila = vez.catch(() => undefined)
    return vez
  }

  private async conferirOuAvisar(codigo: string): Promise<void> {
    try {
      await this.conferir(codigo)
    } catch (e) {
      this.mudar({ progresso: 'pendente', erro: motivo(e).message })
    }
  }

  private async conferir(codigo: string, escolha?: 'daqui' | 'daNuvem'): Promise<void> {
    const v = this.vinculo()
    if (v?.codigo !== codigo) return
    if (this.estado.progresso !== 'escolher') this.mudar({ progresso: 'enviando' })
    const marca = this.mudancas
    const registro = await this.servico.ler(codigo)
    // Apagado em outro aparelho: não volta para a nuvem, e o progresso daqui fica.
    if (!registro) return this.esquecer()

    const aqui = await lerGuardado()
    let novo: Guardado = aqui
    let enviar = v.pendente
    if (registro.revisao !== v.revisao) {
      if (this.jogando) return this.mudar({ progresso: 'pendente', erro: 'Outro aparelho jogou com este código. Volta ao menu para acertar as jornadas.' })
      const la = abrirRegistro(registro)
      const campanha = v.pendente ? juntarCampanhas(aqui, la, escolha) : la.campanha
      if (campanha === undefined) {
        return this.mudar({ progresso: 'escolher', erro: null, conflito: { daqui: aqui.campanha!, daNuvem: la.campanha! } })
      }
      novo = { campanha, perfil: v.pendente ? unirPerfis(la.perfil, aqui.perfil) : la.perfil }
      enviar = !igual(novo, la)
      // O jogador pode ter começado a jogar enquanto a resposta vinha.
      if (this.jogando || this.mudancas !== marca) return this.mudar({ progresso: 'pendente' })
      await trocarGuardado(novo)
      this.guardarVinculo({ codigo, revisao: registro.revisao, pendente: enviar })
      this.aoTrocar()
    }

    // Outro aparelho gravou neste instante: a próxima conferência resolve.
    if (enviar && !(await this.servico.gravar(codigo, registro.revisao, fechar(novo)))) return this.mudar({ progresso: 'pendente' })
    const pendente = this.mudancas !== marca
    this.guardarVinculo({ codigo, revisao: registro.revisao + (enviar ? 1 : 0), pendente })
    this.mudar({ progresso: pendente ? 'pendente' : 'guardado', erro: null, conflito: null })
  }

  private vinculo(): Vinculo | null {
    try {
      const v = JSON.parse(this.cofre.getItem(CHAVE) ?? 'null') as Partial<Vinculo> | null
      const codigo = lerCodigo(v?.codigo ?? '')
      return v && codigo && typeof v.revisao === 'number' ? { codigo, revisao: v.revisao, pendente: v.pendente !== false } : null
    } catch {
      return null
    }
  }

  private guardarVinculo(v: Vinculo) {
    this.cofre.setItem(CHAVE, JSON.stringify(v))
  }

  private pararRelogio() {
    clearTimeout(this.relogio)
    this.relogio = undefined
  }

  private esquecer() {
    this.pararRelogio()
    this.cofre.removeItem(CHAVE)
    this.mudar(SEM_CODIGO)
  }
}

const fechar = ({ campanha, perfil }: Guardado) => ({ campanha: campanha && JSON.stringify(campanha), perfil: JSON.stringify(perfil) })

function abrirRegistro(r: Registro): Guardado {
  let campanha: unknown, perfil: Partial<Perfil>
  try {
    campanha = r.campanha === null ? null : JSON.parse(r.campanha)
    perfil = JSON.parse(r.perfil)
  } catch {
    throw new ErroDaNuvem('outro')
  }
  // Melhor parar do que trocar por null uma jornada que esta versão do jogo não entende.
  if ((campanha !== null && !campanhaValida(campanha)) || (perfil.versao ?? 1) !== 1) throw new ErroDaNuvem('versao')
  return { campanha: campanha as Campanha | null, perfil: { ...PERFIL_VAZIO, ...perfil } }
}

/** A jornada que fica, ou undefined se o jogador precisa escolher. */
function juntarCampanhas(aqui: Guardado, la: Guardado, escolha?: 'daqui' | 'daNuvem'): Campanha | null | undefined {
  if (escolha) return escolha === 'daqui' ? aqui.campanha : la.campanha
  // Uma jornada que já terminou no outro aparelho não volta.
  const viva = (c: Campanha | null, outro: Perfil) => (c && c.fase !== 'final' && outro.ultimaCampanha === c.id ? null : c)
  const a = viva(aqui.campanha, la.perfil), b = viva(la.campanha, aqui.perfil)
  if (!a || !b) return a ?? b
  return igual(a, b) ? b : undefined
}

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
