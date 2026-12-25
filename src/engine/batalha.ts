import type {
  Batalha, Carta, Combatente, CriaturaId, EfeitoBatalha, Encontro, EstrategiaId, Fileira, FormacaoId,
  Integrante, TipoDano,
} from './tipos'
import { bonusDeEquipamento, embaralhar, ErroDeRegra, escolherPorPeso, escolherUm, limitar, sorte, vitalidadeTotal } from './base'
import { ID_PROTAGONISTA } from './protagonista'
import { CARTAS, TATICAS } from './dados/cartas'
import { DUPLAS, PRAZO_DA_DUPLA } from './dados/duplas'
import { CLASSES } from './dados/personagens'
import { CRIATURAS } from './dados/criaturas'
import { TEXTO_DO_CADERNO } from './dados/lanceiros'

const PASSO = 100
const INTERVALO_DE_ESCOLHA = 5000
const TEMPO_PARA_ESCOLHER = 12000
const CAMERA_LENTA = 0.1
/** A partir daqui todos batem cada vez mais forte, para nenhuma batalha travar. */
const CANSACO_MS = 150000
/*
 * Ritmo: a luta dura perto de 50 segundos, com umas seis cartas jogadas. Mais lenta para os dois lados,
 * com inimigos que aguentam mais e batem menos, para a chance de vencer ficar parecida.
 */
const PAUSA_ENTRE_ATAQUES = 1.25
const VIDA_DOS_INIMIGOS = 2
const DANO_DOS_INIMIGOS = 0.62

const X_DA_FILEIRA: Record<Fileira, number> = { frente: 0.32, meio: 0.2, retaguarda: 0.08 }

export interface PedidoDeBatalha {
  encontro: Encontro
  semente: number
  noite: boolean
  formacao: FormacaoId
  estrategia: EstrategiaId
  grupo: { integrante: Integrante; fileira: Fileira }[]
  cartas: string[]
  municao: number
  /** Multiplica a vida e o dano dos inimigos. */
  escala: number
  destino: string[]
  verdadeDoGeneral: boolean
  aceiro: boolean
  armadilha?: boolean
  lacos?: { a: string; b: string }[]
  rixas?: { a: string; b: string }[]
  /** Nomes de caídos de outras campanhas, dados aos primeiros Esquecidos. */
  nomesDosEsquecidos?: string[]
  /** Nível Sangue no Vento: um inimigo a mais, menos contra chefes. */
  inimigoAMais?: boolean
  /** Nível Hora Morta: mortos desta campanha que voltam como Esquecidos. */
  voltam?: string[]
  /** Nome do cachorro da Ronda: avisa antes e segura o primeiro inimigo. */
  cachorro?: string
  /** Quem volta como criatura no encontro "reencontro". */
  transformado?: Integrante
}

export function criarBatalha(p: PedidoDeBatalha): Batalha {
  // Quem vai em pouca gente encontra no máximo um inimigo a mais que o grupo.
  const inimigos = p.encontro.inimigos.slice(0, p.grupo.length + 1)
  const soHumanos = inimigos.every((id) => CRIATURAS[id].tipo === 'humano')
  if (soHumanos && p.destino.includes('procurado')) inimigos.push('cacador')
  if (p.inimigoAMais && !inimigos.some((id) => CRIATURAS[id].tipo === 'chefe')) inimigos.push(soHumanos ? 'soldado' : 'esquecido')
  const voltam = p.voltam ?? []
  inimigos.push(...voltam.map(() => 'esquecido' as const))

  const b: Batalha = {
    encontro: p.encontro.id, titulo: p.encontro.titulo, semente: p.semente, tempoMs: 0, noite: p.noite,
    formacao: p.formacao, estrategia: p.estrategia, combatentes: [], fogos: [], municao: p.municao,
    compra: [], descarte: [], gastas: [], escolha: null, proximaEscolha: 3000, fim: null, eventos: [], resto: 0,
    verdadeDoGeneral: p.verdadeDoGeneral, destino: [...p.destino], aceiro: p.aceiro, invocacoes: 0, cadernoUsado: false,
    escolhasFeitas: 0, jogadas: [], tiroCerteiro: null, esqueceram: [],
    lacos: (p.lacos ?? []).map(({ a, b }) => ({ a, b, usado: false })),
  }
  b.compra = embaralhar(b, p.cartas)

  p.grupo.forEach(({ integrante, fileira }, n) => {
    const aliado = criarAliado(integrante, fileira, n % 5, p.destino, p.noite)
    const comRixa = p.rixas?.some((r) => [r.a, r.b].includes(integrante.id) && [r.a, r.b].every((id) => p.grupo.some((g) => g.integrante.id === id)))
    if (comRixa) aliado.coragem = limitar(aliado.coragem - 10)
    b.combatentes.push(aliado)
  })
  const nomes = [...(p.nomesDosEsquecidos ?? [])]
  inimigos.forEach((id, n) => {
    const c = criarInimigo(id, `inimigo-${n}`, limitar(0.78 + 0.07 * n, 0, 0.98), inimigos.length === 1 ? 2 : n % 5, p.escala)
    if (id === 'transformado' && p.transformado) {
      c.nome = p.transformado.nome
      c.classe = p.transformado.classe
      c.integranteId = p.transformado.id
    }
    const nome = n >= inimigos.length - voltam.length ? voltam[n - inimigos.length + voltam.length] : id === 'esquecido' ? nomes.shift() : undefined
    if (nome) c.nome = nome
    if (p.formacao === 'emboscada') c.i.imobilizadoAte = 3000
    if (p.armadilha) {
      c.vida = Math.round(c.vida * 0.85)
      c.i.imobilizadoAte = Math.max(c.i.imobilizadoAte, 2000)
    }
    b.combatentes.push(c)
  })

  const primeiro = b.combatentes.find((c) => c.lado === 'inimigo')
  if (p.cachorro && primeiro) {
    primeiro.i.imobilizadoAte = Math.max(primeiro.i.imobilizadoAte, 3000)
    for (const c of b.combatentes) if (c.lado === 'ronda') c.coragem = limitar(c.coragem + 5)
    b.eventos.push({ tipo: 'destino', cartaId: 'latidoNoEscuro', texto: `${p.cachorro} avisou antes e segura o primeiro que aparece.` })
  }

  if (p.encontro.id === 'patrulha' && p.destino.includes('dividaDeSangue')) {
    b.fim = 'vitoria'
    b.eventos.push(
      { tipo: 'destino', cartaId: 'dividaDeSangue', texto: 'Um dos soldados baixa a arma. "Foi essa gente que me salvou a vida. Deixa passar."' },
      { tipo: 'fim', resultado: 'vitoria' })
  }
  return b
}

function criarAliado(m: Integrante, fileira: Fileira, faixa: number, destino: string[], noite: boolean): Combatente {
  const classe = CLASSES[m.classe]
  const eq = bonusDeEquipamento(m)
  return {
    id: m.id, nome: m.nome, lado: 'ronda', classe: m.classe, criatura: null, integranteId: m.id, chefe: false,
    vida: m.atributos.vitalidade, vidaMax: vitalidadeTotal(m), escudo: 0,
    energia: m.atributos.energia, sanidade: m.atributos.sanidade, corrupcao: m.atributos.corrupcao,
    coragem: limitar(m.atributos.coragem - (destino.includes('covardia') ? 10 : 0) - (noite && destino.includes('nomesCalados') ? 8 : 0)),
    x: X_DA_FILEIRA[fileira], faixa, estado: 'lutando', acao: 'parado', montado: m.equipamento.montaria !== null, alvoId: null,
    i: {
      dano: (classe.dano + eq.dano) * (destino.includes('marcaDoJarau') ? 1.2 : 1),
      alcance: classe.alcance, intervaloMs: classe.intervaloMs, velocidade: 0.1, tipoDano: eq.tipoDano ?? classe.tipoDano,
      medo: 0, firmeza: Math.min(0.7, eq.firmeza), investida: eq.investida, usaMunicao: classe.usaMunicao, sobrenatural: false,
      proximoAtaque: 300 + faixa * 150, proximaHabilidade: 3000 + faixa * 700, proximoPoder: 5000 + faixa * 900, imobilizadoAte: 0, protetorAte: 0, focoAte: 0,
      levantou: false, golpes: 0, traumas: [...m.traumas], fileira, recuando: false, ultimoFogo: 0, mods: [],
    },
  }
}

function criarInimigo(id: CriaturaId, uid: string, x: number, faixa: number, escala: number): Combatente {
  const k = CRIATURAS[id]
  const vida = Math.round(k.vitalidade * escala * VIDA_DOS_INIMIGOS)
  return {
    id: uid, nome: k.nome, lado: 'inimigo', classe: null, criatura: id, integranteId: null, chefe: k.tipo === 'chefe',
    vida, vidaMax: vida, escudo: 0, energia: 100, coragem: 100, sanidade: 100, corrupcao: 0,
    x, faixa, estado: 'lutando', acao: 'parado', montado: id === 'cavaleiroSemRosto', alvoId: null,
    i: {
      dano: k.dano * (1 + (escala - 1) * 0.6) * DANO_DOS_INIMIGOS, alcance: k.alcance, intervaloMs: k.intervaloMs, velocidade: k.velocidade,
      tipoDano: k.tipoDano, medo: k.medo, firmeza: 0, investida: 1, usaMunicao: false, sobrenatural: k.sobrenatural,
      proximoAtaque: 500 + faixa * 200, proximaHabilidade: 5000, proximoPoder: 0, imobilizadoAte: 0, protetorAte: 0, focoAte: 0,
      levantou: false, golpes: 0, traumas: [], fileira: 'frente', recuando: false, ultimoFogo: 0, mods: [],
    },
  }
}

// ---------------------------------------------------------------- tempo

/**
 * Avança a batalha e devolve uma nova. Chame a cada quadro com o tempo real passado.
 * `velocidade` acelera a luta, nunca o tempo que o jogador tem para escolher a carta.
 */
export function avancarBatalha(batalha: Batalha, dtMs: number, velocidade = 1): Batalha {
  if (batalha.fim) return batalha.eventos.length ? { ...batalha, eventos: [] } : batalha
  const dt = limitar(dtMs, 0, 1000)
  const resto = batalha.resto + dt * (batalha.escolha ? CAMERA_LENTA : velocidade)
  const escolha = batalha.escolha && { ...batalha.escolha, restanteMs: batalha.escolha.restanteMs - dt }

  // Quase todo quadro cai aqui: nada a simular, então nada a copiar.
  if (resto < PASSO && (!escolha || escolha.restanteMs > 0)) return { ...batalha, resto, escolha, eventos: [] }

  const b = structuredClone({ ...batalha, resto, escolha, eventos: [] }) as Batalha
  if (b.escolha && b.escolha.restanteMs <= 0) fecharEscolha(b)
  while (b.resto >= PASSO && !b.fim) {
    b.resto -= PASSO
    const abertaAntes = b.escolha !== null
    simularPasso(b)
    if (!abertaAntes && b.escolha) b.resto = 0
  }
  return b
}

function simularPasso(b: Batalha) {
  b.tempoMs += PASSO
  b.fogos = b.fogos.filter((f) => f.ate > b.tempoMs)
  for (const c of [...b.combatentes]) {
    if (c.estado !== 'lutando' || b.fim) continue
    c.i.mods = c.i.mods.filter((m) => m.ate > b.tempoMs)
    agirCombatente(b, c)
    verificarFim(b)
  }
  if (!b.fim && b.tempoMs >= 15000) abrirCaderno(b)
  if (!b.fim && !b.escolha && b.tempoMs >= b.proximaEscolha) abrirEscolha(b)
}

const ativos = (b: Batalha, lado: Combatente['lado']) =>
  b.combatentes.filter((c) => c.lado === lado && c.estado === 'lutando')
const inimigosDe = (b: Batalha, c: Combatente) => ativos(b, c.lado === 'ronda' ? 'inimigo' : 'ronda')
const distancia = (a: Combatente, c: Combatente) => Math.abs(a.x - c.x)

function agirCombatente(b: Batalha, c: Combatente) {
  c.energia = limitar(c.energia + 0.08)
  if (c.lado === 'ronda') sofrerFogo(b, c)
  if (c.estado !== 'lutando') return
  if (c.lado === 'ronda' && c.corrupcao >= 100) return transformar(b, c)
  if (c.criatura === 'lobisomem') c.vida = Math.min(c.vidaMax, c.vida + 0.25)

  if (c.i.imobilizadoAte > b.tempoMs) {
    c.acao = 'imobilizado'
    return
  }
  if (c.classe && c.lado === 'ronda') {
    usarHabilidade(b, c)
    if (c.corrupcao > 40) usarPoderSombrio(b, c)
  }
  if (c.criatura) mecanicaDaCriatura(b, c)
  if (c.i.recuando) return recuar(b, c)

  const alvo = escolherAlvo(b, c)
  c.alvoId = alvo?.id ?? null
  if (!alvo) {
    c.acao = 'parado'
    return
  }
  if (distancia(c, alvo) > c.i.alcance) {
    const passo = (c.i.velocidade * PASSO) / 1000
    c.x = limitar(c.x + Math.sign(alvo.x - c.x) * Math.min(passo, distancia(c, alvo) - c.i.alcance + 0.001), 0, 1)
    c.acao = 'andando'
    if (c.criatura === 'mula') deixarRastro(b, c)
    return
  }
  if (b.tempoMs >= c.i.proximoAtaque) atacar(b, c, alvo)
  else if (b.tempoMs > c.i.proximoAtaque - c.i.intervaloMs + 400) c.acao = 'parado'
}

function escolherAlvo(b: Batalha, c: Combatente): Combatente | undefined {
  const opcoes = inimigosDe(b, c)
  if (opcoes.length === 0) return undefined
  const menor = (valor: (o: Combatente) => number) => opcoes.reduce((m, o) => (valor(o) < valor(m) ? o : m))
  if (c.lado === 'ronda') return opcoes.find((o) => o.i.focoAte > b.tempoMs) ?? menor((o) => distancia(c, o))

  const protetor = opcoes.find((o) => o.i.protetorAte > b.tempoMs)
  if (protetor) return protetor
  if (c.criatura === 'lobisomem') {
    // Isolado é quem tem o companheiro mais próximo mais longe.
    const companhia = (o: Combatente) => Math.min(1, ...opcoes.filter((x) => x !== o).map((x) => distancia(x, o)))
    return menor((o) => -companhia(o) + o.vida / 10000)
  }
  if (c.criatura === 'cavaleiroSemRosto') return menor((o) => o.x)
  if (c.criatura === 'cacador') return menor((o) => o.vida)
  return menor((o) => distancia(c, o))
}

// ---------------------------------------------------------------- ataques e dano

function atacar(b: Batalha, c: Combatente, alvoOriginal: Combatente) {
  c.i.proximoAtaque = b.tempoMs + c.i.intervaloMs * PAUSA_ENTRE_ATAQUES
  c.acao = 'atacando'
  let alvo = alvoOriginal
  if (c.lado === 'ronda') {
    const reacao = reagirAoMedo(b, c)
    if (reacao) {
      b.eventos.push({ tipo: 'medo', alvo: c.id, reacao })
      c.acao = 'apavorado'
      if (reacao === 'fugiu') {
        c.estado = 'fugiu'
        return
      }
      if (reacao !== 'atacouCompanheiro') return
      const outros = ativos(b, 'ronda').filter((o) => o !== c)
      if (outros.length === 0) return
      alvo = escolherUm(b, outros)
    }
  }

  const tipoDano = c.i.mods.find((m) => m.tipo === 'converter')?.tipoDano ?? c.i.tipoDano
  b.eventos.push({ tipo: 'ataque', de: c.id, para: alvo.id, tipoDano, aDistancia: c.i.alcance > 0.2 })

  const chanceDeErro = 0.07 + (c.i.traumas.includes('tremor') ? 0.12 : 0) + (b.noite && c.lado === 'ronda' ? 0.04 : 0)
  const certeiro = b.tiroCerteiro !== null && c.lado === 'ronda' && alvo.lado === 'inimigo' &&
    (c.i.alcance > 0.2 || !ativos(b, 'ronda').some((o) => o.i.alcance > 0.2))
  if (sorte(b) < chanceDeErro && !certeiro) {
    b.eventos.push({ tipo: 'errou', de: c.id, para: alvo.id })
  } else {
    let valor = c.i.dano * (0.85 + sorte(b) * 0.3)
    if (c.i.golpes === 0) valor *= c.i.investida * (c.lado === 'ronda' && b.formacao === 'cunha' ? 2 : 1)
    if (c.i.usaMunicao) {
      if (b.municao > 0) b.municao -= 1
      else valor *= 0.45
    }
    if (c.lado === 'ronda' && c.corrupcao > 60) valor *= 1.25
    valor *= forcaDe(c, alvo)
    if (certeiro) {
      valor *= b.tiroCerteiro!
      b.tiroCerteiro = null
    }
    c.i.golpes += 1
    causarDano(b, alvo, valor, tipoDano, sorte(b) < 0.08, c)
    if (alvo.lado === 'ronda' && c.i.medo > 0) assustar(b, alvo, c.i.medo)
    if (tipoDano === 'sombrio' && alvo.lado === 'ronda' && c.lado === 'inimigo') alvo.corrupcao = limitar(alvo.corrupcao + 4)
    if (c.criatura === 'bruxa' && alvo.lado === 'ronda') {
      alvo.corrupcao = limitar(alvo.corrupcao + 2.5)
      alvo.sanidade = limitar(alvo.sanidade - 3)
    }
  }
  if (c.criatura === 'mula' || c.criatura === 'cavaleiroSemRosto') c.i.recuando = true
}

function forcaDe(c: Combatente, alvo: Combatente) {
  return c.i.mods.reduce((total, m) => {
    if (m.tipo !== 'forca') return total
    if (m.so === 'montados' && !c.montado) return total
    if (m.so === 'contraSobrenatural' && !alvo.i.sobrenatural) return total
    return total * m.vezes
  }, 1)
}

function causarDano(b: Batalha, alvo: Combatente, bruto: number, tipoDano: TipoDano, critico: boolean, de?: Combatente) {
  if (alvo.estado !== 'lutando') return
  let valor = bruto * (critico ? 1.6 : 1)
  valor *= alvo.i.mods.reduce((t, m) => (m.tipo === 'vulneravel' ? t * m.vezes : t), 1)
  if (alvo.criatura) valor *= CRIATURAS[alvo.criatura].resistencias?.[tipoDano] ?? 1
  if (b.tempoMs > CANSACO_MS) valor *= 1 + (b.tempoMs - CANSACO_MS) / 30000

  if (alvo.lado === 'ronda') {
    if (b.formacao === 'linha') valor *= 0.85
    if (b.formacao === 'circulo' && alvo.i.fileira !== 'frente') valor *= 0.7
    if (b.formacao === 'fogueira' && de?.i.sobrenatural) valor *= 0.85
    if (alvo.i.protetorAte > b.tempoMs) valor *= 0.65
    if (b.estrategia === 'cautela') valor *= 0.85
    if (b.estrategia === 'furia') valor *= 1.15
  } else {
    if (b.estrategia === 'cautela') valor *= 0.88
    if (b.estrategia === 'furia') valor *= 1.18
  }

  const noEscudo = Math.min(alvo.escudo, valor)
  alvo.escudo -= noEscudo
  alvo.vida -= valor - noEscudo
  b.eventos.push({ tipo: 'dano', alvo: alvo.id, valor: Math.round(valor), tipoDano, critico })
  if (alvo.vida <= 0) derrubar(b, alvo)
  else if (alvo.lado === 'ronda' && alvo.vida < alvo.vidaMax * 0.3) protegerPorLaco(b, alvo)
}

/** O laço vale uma vez por batalha: o companheiro se mete na frente. */
function protegerPorLaco(b: Batalha, ferido: Combatente) {
  const laco = b.lacos.find((l) => !l.usado && (l.a === ferido.id || l.b === ferido.id))
  const amigo = laco && ativos(b, 'ronda').find((o) => o.id !== ferido.id && (laco.a === o.id || laco.b === o.id))
  if (!laco || !amigo) return
  laco.usado = true
  ferido.escudo += 15
  amigo.i.protetorAte = b.tempoMs + 5000
  b.eventos.push({ tipo: 'laco', de: amigo.id, para: ferido.id })
}

function derrubar(b: Batalha, c: Combatente) {
  const voltaCom = c.criatura === 'esquecido' ? 0.4 : c.criatura === 'general' && !b.verdadeDoGeneral ? 0.45 : 0
  if (voltaCom > 0 && !c.i.levantou) {
    c.i.levantou = true
    c.vida = Math.round(c.vidaMax * voltaCom)
    c.i.imobilizadoAte = b.tempoMs + 1500
    b.eventos.push({ tipo: 'levantou', alvo: c.id })
    return
  }
  c.vida = 0
  c.estado = 'caido'
  c.acao = 'parado'
  b.eventos.push({ tipo: 'queda', alvo: c.id })
  if (c.lado !== 'ronda') return

  for (const o of ativos(b, 'ronda')) assustar(b, o, 9)
  abrirCaderno(b)
  if (b.destino.includes('misericordia')) {
    b.destino = b.destino.filter((d) => d !== 'misericordia')
    b.eventos.push({ tipo: 'destino', cartaId: 'misericordia', texto: 'Alguém salta do escuro e se põe na frente de vocês. É quem tu poupaste, e não esqueceu.' })
    for (const o of ativos(b, 'inimigo')) causarDano(b, o, 45, 'comum', false)
  }
}

/** Caderno dos Nomes: contra os Esquecidos, os lanceiros carregam uma vez por batalha. */
function abrirCaderno(b: Batalha) {
  if (b.cadernoUsado || !b.destino.includes('cadernoDosNomes') || !b.combatentes.some((c) => c.criatura === 'esquecido')) return
  b.cadernoUsado = true
  b.eventos.push({ tipo: 'destino', cartaId: 'cadernoDosNomes', texto: TEXTO_DO_CADERNO })
  for (const o of ativos(b, 'ronda')) o.coragem = limitar(o.coragem + 10)
  for (const o of ativos(b, 'inimigo')) causarDano(b, o, 60, 'sagrado', false)
  verificarFim(b)
}

function assustar(b: Batalha, c: Combatente, valor: number) {
  const fator = (1 - c.i.firmeza) * (b.formacao === 'fogueira' ? 0.5 : 1)
  c.coragem = limitar(c.coragem - valor * fator)
  c.sanidade = limitar(c.sanidade - valor * 0.25 * fator)
}

type Reacao = 'recusou' | 'fugiu' | 'alucinou' | 'atacouCompanheiro'
function reagirAoMedo(b: Batalha, c: Combatente): Reacao | null {
  if (c.corrupcao > 80 && sorte(b) < 0.08) return 'atacouCompanheiro'
  if (c.coragem >= 30 && c.sanidade >= 20) return null
  const chance = Math.max((30 - c.coragem) / 30, (20 - c.sanidade) / 20) * 0.45
  if (sorte(b) >= chance) return null
  const opcoes: [Reacao, number][] = [
    ['recusou', 5], ['alucinou', c.sanidade < 20 ? 6 : 2], ['atacouCompanheiro', c.sanidade < 20 ? 2 : 1],
    ['fugiu', c.coragem < 8 ? 2 : 0],
  ]
  return escolherPorPeso(b, opcoes, (o) => o[1])[0]
}

/** Cem por cento de corrupção: o companheiro troca de lado na hora. */
function transformar(b: Batalha, c: Combatente) {
  const k = CRIATURAS.transformado
  c.lado = 'inimigo'
  c.criatura = 'transformado'
  c.chefe = true
  c.vidaMax = Math.round(k.vitalidade * 0.6 * VIDA_DOS_INIMIGOS)
  c.vida = c.vidaMax
  Object.assign(c.i, { dano: k.dano * DANO_DOS_INIMIGOS, medo: k.medo, sobrenatural: true, tipoDano: k.tipoDano, usaMunicao: false, mods: [] })
  b.eventos.push({ tipo: 'transformou', alvo: c.id })
  for (const o of ativos(b, 'ronda')) assustar(b, o, 15)
}

// ---------------------------------------------------------------- criaturas

function mecanicaDaCriatura(b: Batalha, c: Combatente) {
  if (c.criatura === 'boitata' && b.tempoMs >= c.i.proximaHabilidade) {
    const alvos = ativos(b, 'ronda')
    if (alvos.length) acenderFogo(b, escolherUm(b, alvos).x, 6000)
    c.i.proximaHabilidade = b.tempoMs + 5000
  }
  if (c.criatura === 'general') {
    const parte = c.vida / c.vidaMax
    if ((b.invocacoes === 0 && parte < 0.7) || (b.invocacoes === 1 && parte < 0.35)) {
      b.invocacoes += 1
      const novo = criarInimigo('esquecido', `invocado-${b.invocacoes}`, 0.95, (b.invocacoes * 2) % 5, 1)
      b.combatentes.push(novo)
      b.eventos.push({ tipo: 'invocacao', id: novo.id })
    }
  }
}

function recuar(b: Batalha, c: Combatente) {
  c.acao = 'andando'
  c.alvoId = null
  c.x = limitar(c.x + (c.i.velocidade * PASSO) / 1000, 0, 0.9)
  if (c.x >= 0.8) c.i.recuando = false
  if (c.criatura === 'mula') deixarRastro(b, c)
}

function deixarRastro(b: Batalha, c: Combatente) {
  if (b.tempoMs - c.i.ultimoFogo < 1100) return
  c.i.ultimoFogo = b.tempoMs
  acenderFogo(b, c.x, b.aceiro ? 1500 : 4000)
}

function acenderFogo(b: Batalha, x: number, ms: number) {
  b.fogos.push({ x, ate: b.tempoMs + ms })
  b.eventos.push({ tipo: 'fogo', x })
}

function sofrerFogo(b: Batalha, c: Combatente) {
  if (!b.fogos.some((f) => Math.abs(f.x - c.x) < 0.05)) return
  c.coragem = limitar(c.coragem - (c.i.traumas.includes('medoDoFogo') ? 0.3 : 0.15))
  // Um número na tela a cada meio segundo, não dez por segundo.
  if (b.tempoMs % 500 === 0) causarDano(b, c, 2, 'fogo', false)
}

// ---------------------------------------------------------------- efeitos

function usarHabilidade(b: Batalha, c: Combatente) {
  const h = CLASSES[c.classe!].habilidade
  if (b.tempoMs < c.i.proximaHabilidade || c.energia < h.energia) return
  const alvos = inimigosDe(b, c)
  if (alvos.length === 0) return
  const soCura = h.efeitos.every((e) => e.tipo === 'curar')
  if (soCura && !ativos(b, 'ronda').some((o) => o.vida < o.vidaMax * 0.75)) return
  const corpoACorpo = c.i.alcance < 0.2 && h.efeitos.some((e) => 'alvo' in e && e.alvo === 'inimigoFoco')
  if (corpoACorpo && Math.min(...alvos.map((o) => distancia(o, c))) > 0.35) return

  c.energia -= h.energia
  c.i.proximaHabilidade = b.tempoMs + h.recargaMs
  b.eventos.push({ tipo: 'habilidade', de: c.id, nome: h.nome })
  for (const e of h.efeitos) aplicarEfeito(b, e, { quem: c })
}

/** Acima de 40% de corrupção a entidade empresta força. E cobra um pouco mais a cada vez. */
function usarPoderSombrio(b: Batalha, c: Combatente) {
  if (b.tempoMs < c.i.proximoPoder || inimigosDe(b, c).length === 0) return
  c.i.proximoPoder = b.tempoMs + 9000
  b.eventos.push({ tipo: 'habilidade', de: c.id, nome: 'Garra do Jarau' })
  aplicarEfeito(b, { tipo: 'dano', alvo: 'inimigoFoco', valor: 28, tipoDano: 'sombrio' }, { quem: c })
  c.corrupcao = limitar(c.corrupcao + 2)
}

/** Sem alvo escolhido: quem está marcado, depois o chefe, depois o mais avançado. */
function alvoPadrao(b: Batalha): Combatente | undefined {
  const inimigos = ativos(b, 'inimigo')
  if (inimigos.length === 0) return undefined
  return inimigos.find((o) => o.i.focoAte > b.tempoMs) ??
    inimigos.reduce((m, o) => (o.chefe !== m.chefe ? (o.chefe ? o : m) : o.x < m.x ? o : m))
}

function aplicarEfeito(b: Batalha, e: EfeitoBatalha, por: { quem?: Combatente; alvoId?: string }) {
  const ronda = ativos(b, 'ronda')
  const inimigos = ativos(b, 'inimigo')
  const foco =
    inimigos.find((o) => o.id === por.alvoId) ??
    (por.quem && inimigos.length && !inimigos.some((o) => o.i.focoAte > b.tempoMs)
      ? inimigos.reduce((m, o) => (distancia(o, por.quem!) < distancia(m, por.quem!) ? o : m))
      : alvoPadrao(b))

  const alvos = (): Combatente[] => {
    if (!('alvo' in e)) return []
    switch (e.alvo) {
      case 'aliados': return ronda
      case 'inimigos': return inimigos
      case 'aliadoMaisFerido': return ronda.length ? [ronda.reduce((m, o) => (o.vida / o.vidaMax < m.vida / m.vidaMax ? o : m))] : []
      case 'inimigoFoco': return foco ? [foco] : []
      case 'quemUsa': return por.quem ? [por.quem] : []
    }
  }

  switch (e.tipo) {
    case 'dano':
      for (const o of alvos()) causarDano(b, o, e.valor * (por.quem ? forcaDe(por.quem, o) : 1), e.tipoDano, false, por.quem)
      return
    case 'curar':
      for (const o of alvos()) {
        const antes = o.vida
        o.vida = Math.min(o.vidaMax, o.vida + e.valor)
        if (o.vida > antes) b.eventos.push({ tipo: 'cura', alvo: o.id, valor: Math.round(o.vida - antes) })
      }
      return
    case 'coragem': case 'sanidade': case 'energia': case 'corrupcao':
      for (const o of alvos()) o[e.tipo] = limitar(o[e.tipo] + e.valor)
      return
    case 'escudo':
      for (const o of alvos()) o.escudo += e.valor
      return
    case 'imobilizar':
      for (const o of alvos()) {
        const ms = o.chefe ? e.ms * 0.5 : e.ms
        o.i.imobilizadoAte = Math.max(o.i.imobilizadoAte, b.tempoMs + ms)
        b.eventos.push({ tipo: 'imobilizado', alvo: o.id, ms })
      }
      return
    case 'forca': {
      const mortos = b.combatentes.filter((c) => c.lado === 'ronda' && c.estado === 'caido').length
      const vezes = e.so === 'porMorte' ? Math.min(e.maximo ?? Infinity, 1 + (e.vezes - 1) * mortos) : e.vezes
      for (const o of alvos()) o.i.mods.push({ tipo: 'forca', vezes, ate: b.tempoMs + e.ms, ...(e.so ? { so: e.so } : {}) })
      return
    }
    case 'vulneravel':
      for (const o of alvos()) o.i.mods.push({ tipo: 'vulneravel', vezes: e.vezes, ate: b.tempoMs + e.ms })
      return
    case 'converter':
      for (const o of alvos()) o.i.mods.push({ tipo: 'converter', vezes: 1, ate: b.tempoMs + e.ms, tipoDano: e.tipoDano })
      return
    case 'proteger': {
      const protetor = ronda.find((o) => o.classe === 'lanceiro') ?? ronda.reduce<Combatente | undefined>((m, o) => (!m || o.vida > m.vida ? o : m), undefined)
      if (protetor) protetor.i.protetorAte = b.tempoMs + e.ms
      return
    }
    case 'focar':
      if (foco) {
        for (const o of inimigos) o.i.focoAte = 0
        foco.i.focoAte = b.tempoMs + e.ms
      }
      return
    case 'apagarFogo': b.fogos = []; return
    case 'municao': b.municao += e.valor; return
    case 'tiroCerteiro': b.tiroCerteiro = e.vezes; return
    case 'lugarVago': {
      const caido = companheiroCaido(b)
      if (!caido) return
      caido.estado = 'lutando'
      caido.vida = Math.round(caido.vidaMax * 0.5)
      caido.corrupcao = limitar(caido.corrupcao + 15)
      caido.coragem = Math.max(caido.coragem, 50)
      b.lacos = b.lacos.filter((l) => l.a !== caido.id && l.b !== caido.id)
      b.esqueceram.push(caido.id)
      b.eventos.push({ tipo: 'levantou', alvo: caido.id })
      return
    }
    case 'levantar': {
      const caido = b.combatentes.find((c) => c.lado === 'ronda' && c.estado === 'caido')
      if (!caido) return
      caido.estado = 'lutando'
      caido.vida = Math.round(caido.vidaMax * 0.35)
      caido.coragem = Math.max(caido.coragem, 30)
      b.eventos.push({ tipo: 'levantou', alvo: caido.id })
      return
    }
    case 'fugir': encerrar(b, 'fuga'); return
  }
}

const companheiroCaido = (b: Batalha) =>
  b.combatentes.find((c) => c.lado === 'ronda' && c.estado === 'caido' && c.id !== ID_PROTAGONISTA)

// ---------------------------------------------------------------- escolha de cartas

/** Duplas que se fecham se `carta` for jogada na escolha atual. */
function duplasAbertas(b: Batalha, carta?: string) {
  return DUPLAS.flatMap((d) => {
    if (carta && d.segunda !== carta) return []
    const primeira = b.jogadas.findLast((j) => j.carta === d.primeira && b.escolhasFeitas - j.escolha <= PRAZO_DA_DUPLA)
    return primeira ? [{ dupla: d, primeira }] : []
  })
}

function abrirEscolha(b: Batalha) {
  const cartas: Carta[] = []
  // Quem abriu uma dupla recebe a segunda carta já na escolha seguinte, se ela estiver no baralho levado.
  const prometida = duplasAbertas(b).map((d) => d.dupla.segunda).find((id) => b.compra.includes(id) || b.descarte.includes(id))
  if (prometida) {
    for (const monte of [b.compra, b.descarte]) {
      const pos = monte.indexOf(prometida)
      if (pos < 0) continue
      monte.splice(pos, 1)
      cartas.push(CARTAS[prometida]!)
      break
    }
  }
  while (cartas.length < 2) {
    if (b.compra.length === 0) {
      b.compra = embaralhar(b, b.descarte)
      b.descarte = []
    }
    // Não oferece duas cópias da mesma carta na mesma mão.
    const pos = b.compra.findIndex((id) => !cartas.some((c) => c.id === id))
    if (pos < 0) break
    cartas.push(CARTAS[b.compra.splice(pos, 1)[0]!]!)
  }
  const classes = new Set(ativos(b, 'ronda').map((c) => c.classe))
  const taticas = Object.values(TATICAS).filter((t) => !t.classes || t.classes.some((k) => classes.has(k as never)))
  for (const t of embaralhar(b, taticas)) {
    if (cartas.length >= 3) break
    const ultimaVaga = cartas.length === 2
    if (ultimaVaga && !cartas.some((c) => !motivoParaNaoJogar(b, c)) && motivoParaNaoJogar(b, t)) continue
    const { classes: _, ...carta } = t
    cartas.push(carta)
  }
  const duplas: Record<string, string> = {}
  for (const c of cartas) {
    const [aberta] = duplasAbertas(b, c.id)
    if (aberta) duplas[c.id] = aberta.dupla.nome
  }
  b.escolha = { cartas, restanteMs: TEMPO_PARA_ESCOLHER, totalMs: TEMPO_PARA_ESCOLHER, duplas }
}

function fecharEscolha(b: Batalha, usada?: string) {
  if (!b.escolha) return
  for (const c of b.escolha.cartas) if (!TATICAS[c.id] && c.id !== usada) b.descarte.push(c.id)
  b.escolha = null
  b.escolhasFeitas += 1
  b.resto = 0
  b.proximaEscolha = b.tempoMs + INTERVALO_DE_ESCOLHA
}

/** Devolve por que a carta não pode ser jogada agora, ou null se puder. */
export function motivoParaNaoJogar(b: Batalha, carta: Carta): string | null {
  const ronda = ativos(b, 'ronda')
  if ((carta.custo?.municao ?? 0) > b.municao) return 'Falta munição'
  if ((carta.custo?.energia ?? 0) > Math.max(0, ...ronda.map((c) => c.energia))) return 'Ninguém tem energia para isso'
  for (const e of carta.efeitosBatalha ?? []) {
    if (e.tipo === 'fugir' && b.encontro === 'general') return 'Não há para onde fugir dentro do Jarau'
    if (e.tipo === 'fugir' && !b.combatentes.some((c) => c.lado === 'ronda' && c.montado)) return 'Ninguém tem montaria'
    if (e.tipo === 'lugarVago' && !companheiroCaido(b)) return 'Nenhum companheiro caiu'
    if (e.tipo === 'levantar' && !b.combatentes.some((c) => c.lado === 'ronda' && c.estado === 'caido')) return 'Ninguém caiu'
  }
  return null
}

/** Joga uma das três cartas. `cartaId` null passa a vez. `alvoId` é um inimigo. */
export function jogarCarta(batalha: Batalha, cartaId: string | null, alvoId?: string): Batalha {
  if (batalha.fim) throw new ErroDeRegra('A batalha já acabou')
  if (!batalha.escolha) throw new ErroDeRegra('Ainda não é hora de jogar uma carta')
  const b = structuredClone({ ...batalha, eventos: [] }) as Batalha
  if (cartaId === null) {
    fecharEscolha(b)
    return b
  }
  const carta = b.escolha!.cartas.find((c) => c.id === cartaId)
  if (!carta) throw new ErroDeRegra('Essa carta não está na mão')
  const motivo = motivoParaNaoJogar(b, carta)
  if (motivo) throw new ErroDeRegra(motivo)

  b.municao -= carta.custo?.municao ?? 0
  if (carta.custo?.energia) {
    const quem = ativos(b, 'ronda').reduce((m, c) => (c.energia > m.energia ? c : m))
    quem.energia -= carta.custo.energia
  }
  if (carta.consumivel) b.gastas.push(carta.id)
  const duplas = duplasAbertas(b, carta.id)
  const alvo = alvoId ?? alvoPadrao(b)?.id ?? null
  b.jogadas.push({ carta: carta.id, escolha: b.escolhasFeitas, alvo })
  fecharEscolha(b, carta.id)
  if (!TATICAS[carta.id] && !carta.consumivel) b.descarte.push(carta.id)
  b.eventos.push({ tipo: 'carta', cartaId })
  for (const e of carta.efeitosBatalha ?? []) aplicarEfeito(b, e, alvo ? { alvoId: alvo } : {})
  for (const { dupla, primeira } of duplas) {
    b.eventos.push({ tipo: 'dupla', id: dupla.id, nome: dupla.nome })
    const noAlvo = dupla.noAlvoDaPrimeira ? primeira.alvo : alvo
    for (const e of dupla.efeitos) aplicarEfeito(b, e, noAlvo ? { alvoId: noAlvo } : {})
  }
  verificarFim(b)
  return b
}

function verificarFim(b: Batalha) {
  if (b.fim) return
  // Vitória só conta se sobrou alguém de pé para contar.
  if (ativos(b, 'ronda').length === 0) encerrar(b, 'derrota')
  else if (ativos(b, 'inimigo').length === 0) encerrar(b, 'vitoria')
}

function encerrar(b: Batalha, resultado: NonNullable<Batalha['fim']>) {
  b.fim = resultado
  b.escolha = null
  b.eventos.push({ tipo: 'fim', resultado })
}
