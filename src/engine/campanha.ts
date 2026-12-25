import type {
  Acao, Batalha, Campanha, Carta, EventoAberto, FinalId, Integrante, LocalId, NivelId, Perfil, Raridade, RecursoId,
} from './tipos'
import { APARENCIA_INICIAL, ID_PROTAGONISTA, type NovoPersonagem, problemaDoPersonagem } from './protagonista'
import {
  embaralhar, eNoite, ErroDeRegra, escolherPorPeso, escolherUm, limitar, sorte, vitalidadeTotal,
} from './base'
import { criarBatalha } from './batalha'
import { CARTAS, CARTAS_INICIAIS } from './dados/cartas'
import { BICHOS } from './dados/bichos'
import { ENCONTROS } from './dados/criaturas'
import { EVENTOS, EVENTOS_ALEATORIOS } from './dados/eventos'
import { EPILOGOS_HONRADOS, HISTORIAS } from './dados/historias'
import { EPILOGO_DO_CADERNO } from './dados/lanceiros'
import { FINAIS, ITENS, MELHORIAS, RECURSOS, REGIOES } from './dados/mundo'
import { CLASSES, PERSONAGENS, TRAUMAS } from './dados/personagens'
import { epilogosDosAjudados, quantosAjudou, SECUNDARIAS } from './dados/secundarias'
import { SONHOS } from './dados/sonhos'
import { anotar, aplicar, ganharCarta, irAteAHora, type Mudancas, motivoDoBloqueio, partir, passarHoras, subirAmeaca, valeCondicao } from './efeitos'
import {
  acharAtivo, ativosDe, companheirosDe, criarProtagonista, desequipar, mudarAtributo, mudarConfianca, traumatizar,
} from './integrantes'
import { chorarLaco, discutirEscolha, esquecerRelacoes, criarRixa, lutaramJuntos, matear, quemDiscorda, salvarNoEvento } from './relacoes'

export const MAXIMO_DE_CARTAS_NA_BATALHA = 12
export const MAXIMO_NA_BATALHA = 5
const EVENTOS_POR_VIAGEM = 3
/** Quanto alguém precisa confiar no jogador para contar a própria história. */
const CONFIANCA_PARA_A_HISTORIA = 58

export interface OpcoesDeCampanha {
  semente?: number
  personagem?: NovoPersonagem
  /** De 1 a 5; o perfil diz até onde já foi liberado. */
  nivel?: NivelId
  perfil?: Perfil
}

const FORASTEIRO: NovoPersonagem = { nome: 'Forasteiro', classe: 'lanceiro', aparencia: APARENCIA_INICIAL.lanceiro }

/** O jogador começa sozinho na estrada, antes de encontrar Tomás e a Ronda. */
export function novaCampanha(opcoes: OpcoesDeCampanha = {}): Campanha {
  const { personagem = FORASTEIRO, nivel = 1, perfil } = opcoes
  if (nivel > (perfil?.nivelLiberado ?? 5)) throw new ErroDeRegra('Essa noite ainda não foi liberada')
  const problema = problemaDoPersonagem(personagem)
  if (problema) throw new ErroDeRegra(problema)
  const semente = (opcoes.semente ?? Math.floor(Math.random() * 2 ** 31)) | 0
  const c: Campanha = {
    versao: 1, id: semente, semente, nivel,
    fase: 'evento', dia: 1, hora: 20, ameaca: 0,
    local: 'estancia', percurso: [],
    integrantes: [criarProtagonista(personagem)], bichos: [],
    recursos: { moedas: 45, comida: nivel >= 2 ? 8 : 16, erva: nivel >= 2 ? 2 : 4, municao: 26, prata: 2, ervasMedicinais: 2 },
    reputacao: { povo: 0, imperiais: 0, farroupilhas: 0 },
    colecao: [...CARTAS_INICIAIS, ...(perfil?.segredos ?? [])], destino: [], itens: ['matungo'],
    melhorias: { barraca: 0, curral: 0, altar: 0, paiol: 0, cozinha: 0 },
    marcas: [], pistas: { tomas: 0, general: 0 }, agendados: [], fila: ['sozinhoNaEstrada'], vistos: [], criaturasVistas: [],
    evento: null, consequencia: null, encontro: null, batalha: null, recompensa: null, final: null,
    diario: [], quintoCavaleiro: false, usadasHoje: [], caidos: [], lacos: [], rixas: [], juntos: {}, batalhas: 0,
    legado: {
      eventosVistos: [...(perfil?.eventos ?? [])], caidos: [...(perfil?.caidos ?? [])], ultimoFinal: perfil?.ultimoFinal ?? null,
    },
  }
  anotar(c, 'Terceira noite na estrada, sem ver ninguém. Tem alguma coisa andando no mesmo passo que eu.')
  abrirProximo(c)
  return c
}

/** Aplica uma ação e devolve uma nova campanha. Lança ErroDeRegra se a ação não vale. */
export function agir(anterior: Campanha, acao: Acao): Campanha {
  const c = structuredClone(anterior) as Campanha
  executar(c, acao)
  return c
}

const FASES: Record<Acao['tipo'], Campanha['fase'][]> = {
  descansar: ['acampamento'], tomarMate: ['acampamento'], conversar: ['acampamento'], rezar: ['acampamento'],
  recrutar: ['acampamento'], comprarItem: ['acampamento'], comprarRecurso: ['acampamento'], equipar: ['acampamento', 'preparacao'],
  desequipar: ['acampamento', 'preparacao'], melhorar: ['acampamento'], usarCarta: ['acampamento'], prepararArmadilha: ['acampamento'], abrirMapa: ['acampamento'],
  fecharMapa: ['mapa'], viajar: ['mapa', 'acampamento'], escolherCarta: ['evento', 'recompensa'], iniciarBatalha: ['preparacao'],
  terminarBatalha: ['batalha'], continuar: ['consequencia', 'recompensa'],
}

function executar(c: Campanha, acao: Acao) {
  if (!FASES[acao.tipo].includes(c.fase)) throw new ErroDeRegra('Isso não pode ser feito agora')
  switch (acao.tipo) {
    case 'descansar': return descansar(c)
    case 'tomarMate': return tomarMate(c)
    case 'conversar': return conversar(c, acao.personagemId)
    case 'rezar': return rezar(c, acao.personagemId)
    case 'recrutar': return recrutar(c, acao.personagemId)
    case 'comprarItem': return comprarItem(c, acao.itemId)
    case 'comprarRecurso': return comprarRecurso(c, acao.recurso)
    case 'equipar': return equipar(c, acao.personagemId, acao.itemId)
    case 'desequipar': return desequipar(c, acharAtivo(c, acao.personagemId), acao.encaixe)
    case 'melhorar': return melhorar(c, acao.melhoria)
    case 'usarCarta': return usarCarta(c, acao.cartaId, acao.personagemId)
    case 'prepararArmadilha': return prepararArmadilha(c)
    case 'abrirMapa': return abrirMapa(c)
    case 'fecharMapa': c.fase = 'acampamento'; return
    case 'viajar': return viajar(c, acao.regiaoId)
    case 'escolherCarta': return c.fase === 'evento' ? decidir(c, acao.cartaId) : receberCarta(c, acao.cartaId)
    case 'iniciarBatalha': return iniciarBatalha(c, acao)
    case 'terminarBatalha': return terminarBatalha(c, acao.batalha)
    case 'continuar': return continuar(c)
  }
}

// ---------------------------------------------------------------- acampamento

function cobrar(c: Campanha, recurso: RecursoId, valor: number) {
  if (c.recursos[recurso] < valor) throw new ErroDeRegra(`Falta ${RECURSOS[recurso].nome.toLowerCase()}`)
  c.recursos[recurso] -= valor
}

/** Preço final, já com a reputação e as cartas de destino. */
export function precoAtual(c: Campanha, base: number): number {
  const fama = 1 - limitar(c.reputacao.povo, -40, 40) / 200
  return Math.ceil(base * fama * (c.destino.includes('cinzasDaEstancia') ? 1.25 : 1))
}
export const precoDoRecurso = (c: Campanha, recurso: RecursoId) => precoAtual(c, RECURSOS[recurso].preco)
export const precoDoItem = (c: Campanha, itemId: string) => precoAtual(c, ITENS[itemId]?.preco ?? 0)
export const precoDeRecrutar = (c: Campanha, personagemId: string) => precoAtual(c, PERSONAGENS[personagemId]?.custo || 30)

function exigirDia(c: Campanha) {
  if (eNoite(c.hora, c.nivel)) throw new ErroDeRegra('De noite ninguém abre a porta. Volta de dia.')
}

function descansar(c: Campanha) {
  const gente = ativosDe(c)
  const fome = c.destino.includes('gratidao') ? 0 : Math.max(1, gente.length - c.melhorias.cozinha * 2)
  const comeu = c.recursos.comida >= fome
  c.recursos.comida = Math.max(0, c.recursos.comida - fome)
  passarHoras(c, 8)
  subirAmeaca(c, 1)
  c.recursos.municao += c.melhorias.paiol * 4
  c.usadasHoje = []
  for (const i of gente) {
    mudarAtributo(i, 'energia', comeu ? 65 : 25)
    mudarAtributo(i, 'coragem', (comeu ? 18 : 5) + (temCachorro(c) ? 5 : 0))
    // Dos 21% em diante, os sussurros não deixam dormir direito.
    mudarAtributo(i, 'sanidade', i.traumas.includes('pesadelos') ? 5 : i.atributos.corrupcao > 20 ? 8 : 12)
    if (temCachorro(c)) mudarAtributo(i, 'sanidade', 3)
    if (comeu) mudarAtributo(i, 'vitalidade', 28 + c.melhorias.barraca * 12)
    else mudarConfianca(c, i, -6)
  }
  anotar(c, comeu ? 'Dormimos perto do fogo.' : 'Dormimos de barriga vazia.')
  verificarCompanheiros(c)
  sonhar(c)
}

const temCachorro = (c: Campanha) => c.bichos.some((x) => x.id === 'ovelheiro')

/** Um sonho de 1828 por parada, sempre em ordem. */
function sonhar(c: Campanha) {
  const vistos = SONHOS.filter((s) => c.vistos.includes(s.id)).length
  const proximo = SONHOS[vistos]
  if (!proximo || vistos >= c.percurso.length || c.marcas.includes(`sonhou:${c.local}`)) return
  c.marcas.push(`sonhou:${c.local}`)
  c.fila = [proximo.id]
  abrirProximo(c)
}

/** Na hora de partir, quem precisa de ajuda chama. É uma vez por lugar. */
function abrirMapa(c: Campanha) {
  const missao = c.percurso.length ? SECUNDARIAS[c.local] : undefined
  if (!missao || c.vistos.includes(missao) || !(EVENTOS[missao]!.se ?? []).every((x) => valeCondicao(c, x))) {
    c.fase = 'mapa'
    return
  }
  c.fila = [missao]
  abrirProximo(c)
}

function tomarMate(c: Campanha) {
  cobrar(c, 'erva', 1)
  passarHoras(c, 1)
  for (const i of ativosDe(c)) {
    mudarAtributo(i, 'coragem', 12)
    mudarAtributo(i, 'sanidade', 3)
    mudarConfianca(c, i, 6)
  }
  matear(c)
}

/** Vale para a próxima batalha: fere e atrasa os inimigos. */
function prepararArmadilha(c: Campanha) {
  if (c.marcas.includes('armadilha')) throw new ErroDeRegra('Já tem uma armadilha pronta')
  cobrar(c, 'municao', 4)
  passarHoras(c, 2)
  c.marcas.push('armadilha')
  anotar(c, 'Preparamos uma armadilha para a próxima batalha.')
}

/** Falas que contam algo sobre Tomás ou o General. */
const FALA_COM_PISTA: Record<string, { fala: number; sobre: 'tomas' | 'general' }> = {
  sete: { fala: 2, sobre: 'tomas' }, inacio: { fala: 2, sobre: 'tomas' },
  sinha: { fala: 2, sobre: 'general' }, francisco: { fala: 2, sobre: 'general' },
}
const CONFIANCA_PARA_FALAR = [0, 55, 65]

function conversar(c: Campanha, id: string) {
  const i = acharAtivo(c, id)
  const p = PERSONAGENS[id]
  if (!p) throw new ErroDeRegra('Falar sozinho, só depois da terceira noite')
  if (c.usadasHoje.includes(`conversa:${id}`)) throw new ErroDeRegra(`${i.nome} já contou o que tinha para hoje`)
  const texto = p.falas[i.conversas]
  if (!texto) throw new ErroDeRegra(`${i.nome} já te contou tudo`)
  if (i.confianca < CONFIANCA_PARA_FALAR[i.conversas]!) throw new ErroDeRegra(`${i.nome} ainda não confia em ti para isso`)
  c.usadasHoje.push(`conversa:${id}`)
  passarHoras(c, 1)
  const mudancas: Mudancas = []
  const pista = FALA_COM_PISTA[id]
  if (pista?.fala === i.conversas) aplicar(c, { tipo: 'pista', sobre: pista.sobre, valor: 1 }, mudancas)
  i.conversas += 1
  mudarConfianca(c, i, 5)
  mudancas.push({ texto: `${i.nome} confia mais em ti`, bom: true })
  c.evento = null
  c.consequencia = { titulo: i.nome, texto, mudancas }
  c.fase = 'consequencia'
}

function rezar(c: Campanha, id: string) {
  const i = acharAtivo(c, id)
  if (i.atributos.corrupcao <= 0) throw new ErroDeRegra(`${i.nome} está em paz`)
  cobrar(c, 'prata', 1)
  passarHoras(c, 2)
  mudarAtributo(i, 'corrupcao', -(14 + c.melhorias.altar * 8))
}

function recrutar(c: Campanha, id: string) {
  exigirDia(c)
  if (!PERSONAGENS[id]) throw new ErroDeRegra('Ninguém conhece essa pessoa')
  if (c.integrantes.some((i) => i.id === id)) throw new ErroDeRegra('Essa pessoa já passou pela Ronda')
  cobrar(c, 'moedas', precoDeRecrutar(c, id))
  aplicar(c, { tipo: 'recrutar', personagem: id }, [])
}

function comprarItem(c: Campanha, id: string) {
  exigirDia(c)
  if (!ITENS[id] || ITENS[id].raro) throw new ErroDeRegra('Ninguém vende isso')
  cobrar(c, 'moedas', precoDoItem(c, id))
  c.itens.push(id)
}

function comprarRecurso(c: Campanha, recurso: Exclude<RecursoId, 'moedas'>) {
  exigirDia(c)
  cobrar(c, 'moedas', precoDoRecurso(c, recurso))
  c.recursos[recurso] += RECURSOS[recurso].lote
}

function equipar(c: Campanha, pessoaId: string, itemId: string) {
  const i = acharAtivo(c, pessoaId)
  const pos = c.itens.indexOf(itemId)
  const item = ITENS[itemId]
  if (pos < 0 || !item) throw new ErroDeRegra('Esse equipamento não está na barraca')
  c.itens.splice(pos, 1)
  desequipar(c, i, item.encaixe)
  i.equipamento[item.encaixe] = itemId
}

function melhorar(c: Campanha, id: keyof Campanha['melhorias']) {
  const preco = MELHORIAS[id]?.precos[c.melhorias[id]]
  if (preco === undefined) throw new ErroDeRegra('Já está no melhor que dá')
  cobrar(c, 'moedas', preco)
  c.melhorias[id] += 1
  passarHoras(c, 2)
}

function usarCarta(c: Campanha, id: string, pessoaId?: string) {
  const pos = c.colecao.indexOf(id)
  const carta = CARTAS[id]
  if (pos < 0 || !carta) throw new ErroDeRegra('A Ronda não tem essa carta')
  if (!carta.efeitos) throw new ErroDeRegra('Essa carta só serve em batalha')
  if (!carta.consumivel) {
    const usos = c.usadasHoje.filter((x) => x === id).length
    if (usos >= c.colecao.filter((x) => x === id).length) throw new ErroDeRegra('Essa carta já foi usada. Descansa para usar de novo.')
    c.usadasHoje.push(id)
  }
  if (carta.efeitos.some((e) => e.tipo === 'ressuscitar') && !c.integrantes.some((i) => i.estado === 'morto' && !i.protagonista)) {
    throw new ErroDeRegra('Ninguém para trazer de volta')
  }
  if (carta.consumivel) c.colecao.splice(pos, 1)
  const mudancas: Mudancas = []
  for (const e of carta.efeitos) aplicar(c, e, mudancas, pessoaId)
  c.evento = null
  c.consequencia = { titulo: carta.nome, texto: carta.linhas.join('. ') + '.', mudancas }
  c.fase = 'consequencia'
}

// ---------------------------------------------------------------- viagem e eventos

/** Lugares para onde a Ronda pode ir agora. */
export function destinosPossiveis(c: Campanha): LocalId[] {
  const ultimo = c.percurso.at(-1)
  return ultimo ? REGIOES[ultimo].ligacoes : ['estancia']
}

const FEMININOS: LocalId[] = ['estancia', 'vila', 'mata', 'igreja']

function viajar(c: Campanha, destino: LocalId) {
  if (!destinosPossiveis(c).includes(destino)) throw new ErroDeRegra('Não há caminho direto até lá')
  const regiao = REGIOES[destino]
  c.local = destino
  c.percurso.push(destino)
  c.usadasHoje = []
  subirAmeaca(c, 4)
  passarHoras(c, Math.max(2, regiao.horasDeViagem - c.melhorias.curral))

  const fome = Math.ceil(ativosDe(c).length / 2)
  if (c.recursos.comida < fome) for (const i of ativosDe(c)) mudarAtributo(i, 'energia', -15)
  c.recursos.comida = Math.max(0, c.recursos.comida - fome)
  c.quintoCavaleiro = ativosDe(c).length === 4 && sorte(c) < 0.6
  anotar(c, `Partimos para ${FEMININOS.includes(destino) ? 'a' : 'o'} ${regiao.nome}.`)

  // No Jarau tudo o que ficou para depois chega de uma vez.
  for (const a of c.agendados) a.viagens -= destino === 'cerro' ? 99 : 1
  const vencidos = c.agendados.filter((a) => a.viagens <= 0).map((a) => a.evento)
  c.agendados = c.agendados.filter((a) => a.viagens > 0)
  c.fila = [
    ...vencidos, ...sortearEventos(c, Math.max(0, EVENTOS_POR_VIAGEM - vencidos.length)), ...historiaDeAlguem(c),
    ...(destino === 'cerro' && quantosAjudou(c) >= 2 ? ['osQueVieram'] : []), regiao.missao,
  ]
  abrirProximo(c)
}

/** Da segunda viagem em diante, quem mais confia no jogador conta a própria história. Uma por viagem. */
function historiaDeAlguem(c: Campanha): string[] {
  if (c.percurso.length < 2) return []
  const [quem] = companheirosDe(c)
    .filter((i) => i.confianca >= CONFIANCA_PARA_A_HISTORIA && !c.vistos.includes(`historia-${i.id}`) && HISTORIAS.some((h) => h.id === `historia-${i.id}`))
    .sort((a, z) => z.confianca - a.confianca)
  return quem ? [`historia-${quem.id}`] : []
}

/** Primeiro os que nunca saíram em campanha nenhuma, depois os menos recentes. */
function sortearEventos(c: Campanha, quantos: number): string[] {
  const area = REGIOES[c.local].area
  const saiu: string[] = []
  while (saiu.length < quantos) {
    const possiveis = EVENTOS_ALEATORIOS.map((id) => EVENTOS[id]!).filter((e) =>
      !c.vistos.includes(e.id) && !saiu.includes(e.id) &&
      (!e.areas || e.areas.includes(area)) && (e.se ?? []).every((x) => valeCondicao(c, x)))
    if (possiveis.length === 0) break
    const ineditos = possiveis.filter((e) => !c.legado.eventosVistos.includes(e.id))
    saiu.push(escolherPorPeso(c, ineditos.length ? ineditos : possiveis, (e) => e.peso ?? 1).id)
  }
  return saiu
}

function abrirProximo(c: Campanha) {
  c.evento = null
  c.consequencia = null
  c.recompensa = null
  c.encontro = null
  c.batalha = null
  while (c.fila.length) {
    const evento = EVENTOS[c.fila.shift()!]!
    const rixa = c.rixas.find((r) => r.grave)
    if (evento.id === 'umDosDois' && !rixa) continue
    if (evento.id === 'umRostoConhecido' && !c.integrantes.some((i) => i.estado === 'transformado')) continue
    if (!(evento.se ?? []).every((x) => valeCondicao(c, x))) continue
    if (!c.vistos.includes(evento.id)) c.vistos.push(evento.id)
    if (evento.hora !== undefined) irAteAHora(c, evento.hora)

    const validas = evento.escolhas.filter((e) => !e.se || valeCondicao(c, e.se))
    // Escolhas que dependem de algo que o jogador fez têm preferência nas três vagas.
    const especiais = validas.filter((e) => e.se)
    const sorteadas = [...especiais, ...embaralhar(c, validas.filter((e) => !e.se)), ...evento.escolhas.filter((e) => !validas.includes(e))].slice(0, 3)
    const aberto: EventoAberto = {
      id: evento.id, titulo: evento.titulo, tipo: evento.tipo, texto: comNomes(c, evento.texto), fala: evento.fala ?? null,
      escolhas: evento.escolhas.filter((e) => sorteadas.includes(e)).map(({ desfechos, se, discorda, ...base }) => {
        const contra = quemDiscorda(c, discorda).map((i) => i.nome)
        const carta = contra.length ? { ...base, desagrada: `${contra.join(' e ')} ${contra.length > 1 ? 'são' : 'é'} contra` } : base
        if (se && !valeCondicao(c, se)) return { ...carta, bloqueada: motivoDoBloqueio(se) }
        const classe = desfechos.map((d) => d.bonusClasse?.classe).find((k) => k && temAjuda(c, k))
        if (!classe) return carta
        const quem = ativosDe(c).find((i) => i.classe === classe)?.nome ?? nomeDoCachorro(c)
        return { ...carta, ajuda: `${quem} melhora as chances` }
      }),
    }
    c.evento = aberto
    c.fase = 'evento'
    return
  }
  chegarAoAcampamento(c)
}

const nomeDoCachorro = (c: Campanha) => c.bichos.find((x) => x.id === 'ovelheiro')?.nome
/** O faro do cachorro vale por um rastreador. */
const temAjuda = (c: Campanha, classe: string) => ativosDe(c).some((i) => i.classe === classe) || (classe === 'rastreador' && temCachorro(c))

/** Troca {a} e {b} pelos nomes de quem está na rixa grave, {cachorro} pelo nome dele e {quem} por quem virou criatura. */
function comNomes(c: Campanha, original: string): string {
  const rixa = c.rixas.find((r) => r.grave)
  const texto = original.replaceAll('{cachorro}', nomeDoCachorro(c) ?? 'O cachorro')
    .replaceAll('{quem}', c.integrantes.find((i) => i.estado === 'transformado')?.nome ?? 'A criatura')
  return rixa ? texto.replaceAll('{a}', PERSONAGENS[rixa.a]!.nome).replaceAll('{b}', PERSONAGENS[rixa.b]!.nome) : texto
}

function decidir(c: Campanha, escolhaId: string) {
  const aberto = c.evento!
  const naMesa = aberto.escolhas.find((e) => e.id === escolhaId)
  if (!naMesa) throw new ErroDeRegra('Essa carta não está na mesa')
  if (naMesa.bloqueada) throw new ErroDeRegra(naMesa.bloqueada)
  const escolha = EVENTOS[aberto.id]!.escolhas.find((e) => e.id === escolhaId)!
  const temClasse = (k: string) => temAjuda(c, k)
  const possiveis = escolha.desfechos.filter((d) => !d.se || valeCondicao(c, d.se))
  const desfecho = escolherPorPeso(c, possiveis, (d) => d.peso + (d.bonusClasse && temClasse(d.bonusClasse.classe) ? d.bonusClasse.peso : 0))

  const mudancas: Mudancas = []
  // Antes dos efeitos, porque a rixa pode acabar neles.
  const texto = comNomes(c, desfecho.texto)
  for (const e of desfecho.efeitos) aplicar(c, e, mudancas)
  c.consequencia = { titulo: escolha.nome, texto, mudancas }
  discutirEscolha(c, escolha.discorda, escolha.nome, mudancas)
  const ajudou = desfecho.bonusClasse && ativosDe(c).find((i) => i.classe === desfecho.bonusClasse!.classe)
  const temBatalha = (efeitos: typeof desfecho.efeitos) => efeitos.some((e) => e.tipo === 'batalha')
  if (ajudou) {
    c.consequencia.motivo = `${ajudou.nome} fez diferença aqui.`
    // Evitar uma batalha que podia ter vindo é salvar alguém.
    if (!temBatalha(desfecho.efeitos) && possiveis.some((d) => temBatalha(d.efeitos))) salvarNoEvento(c, ajudou, mudancas)
  }
  else if (desfecho.bonusClasse && temClasse(desfecho.bonusClasse.classe)) c.consequencia.motivo = `${nomeDoCachorro(c)} fez diferença aqui.`
  else if (possiveis.some((d) => d.bonusClasse && temClasse(d.bonusClasse.classe))) c.consequencia.motivo = 'A sorte virou, mesmo com ajuda.'
  anotar(c, `${aberto.titulo}: ${escolha.nome}.`)
  c.fase = 'consequencia'
  verificarCompanheiros(c)
}

function continuar(c: Campanha) {
  if (c.fase === 'recompensa') return abrirProximo(c)
  if (c.final) return terminarCampanha(c, c.final.id)
  if (c.encontro && !c.batalha) {
    c.fase = 'preparacao'
    for (const id of ENCONTROS[c.encontro]!.inimigos) if (!c.criaturasVistas.includes(id)) c.criaturasVistas.push(id)
    return
  }
  // Conversas e cartas do acampamento voltam para o acampamento.
  if (!c.evento && !c.batalha && c.fila.length === 0) {
    c.consequencia = null
    c.fase = 'acampamento'
    return
  }
  if (c.evento?.tipo === 'missao' && c.local !== 'cerro') return oferecerRecompensa(c, 'comum', 12)
  abrirProximo(c)
}

function chegarAoAcampamento(c: Campanha) {
  c.fase = 'acampamento'
  c.marcas = c.marcas.filter((m) => m !== 'aceiro')
}

// ---------------------------------------------------------------- batalha

type PedidoDeInicio = Extract<Acao, { tipo: 'iniciarBatalha' }>

function iniciarBatalha(c: Campanha, a: PedidoDeInicio) {
  const encontro = ENCONTROS[c.encontro!]!
  if (a.integrantes.length === 0) throw new ErroDeRegra('Alguém precisa ir')
  if (a.integrantes.length > MAXIMO_NA_BATALHA) throw new ErroDeRegra(`No máximo ${MAXIMO_NA_BATALHA} integrantes por batalha`)
  if (new Set(a.integrantes.map((i) => i.id)).size !== a.integrantes.length) throw new ErroDeRegra('Ninguém luta em dobro')
  if (a.cartas.length > MAXIMO_DE_CARTAS_NA_BATALHA) throw new ErroDeRegra(`No máximo ${MAXIMO_DE_CARTAS_NA_BATALHA} cartas por batalha`)
  const sobra = [...c.colecao]
  for (const id of a.cartas) {
    const pos = sobra.indexOf(id)
    if (pos < 0) throw new ErroDeRegra('A Ronda não tem essa carta')
    if (!CARTAS[id]!.efeitosBatalha) throw new ErroDeRegra(`${CARTAS[id]!.nome} só serve no acampamento`)
    sobra.splice(pos, 1)
  }
  const transformado = encontro.id === 'reencontro' ? c.integrantes.find((i) => i.estado === 'transformado') : undefined
  c.batalha = criarBatalha({
    encontro, semente: Math.floor(sorte(c) * 2 ** 31), noite: eNoite(c.hora, c.nivel), formacao: a.formacao, estrategia: a.estrategia,
    grupo: a.integrantes.map((i) => ({ integrante: acharAtivo(c, i.id), fileira: i.fileira })),
    cartas: a.cartas, municao: c.recursos.municao, escala: escalaDosInimigos(c, a.integrantes.length), destino: c.destino,
    verdadeDoGeneral: c.pistas.general >= 2, aceiro: c.marcas.includes('aceiro'), armadilha: c.marcas.includes('armadilha'),
    lacos: c.lacos, rixas: c.rixas, nomesDosEsquecidos: nomesDosEsquecidos(c, encontro.id),
    inimigoAMais: c.nivel >= 4 && c.dia >= 5,
    voltam: c.nivel >= 5 && encontro.id === 'general' ? c.caidos.map((x) => x.nome).slice(0, 4) : [],
    ...(transformado ? { transformado } : {}),
    ...(temCachorro(c) ? { cachorro: nomeDoCachorro(c) } : {}),
  })
  c.marcas = c.marcas.filter((m) => m !== 'armadilha')
  c.fase = 'batalha'
}

/** Quem morreu em outra campanha às vezes aparece entre os Esquecidos. */
function nomesDosEsquecidos(c: Campanha, encontro: string): string[] {
  if (encontro === 'sozinho' || c.legado.caidos.length === 0 || sorte(c) >= 0.5) return []
  return [escolherUm(c, c.legado.caidos).nome]
}

/** Mais longe e mais tarde, mais difícil. Grupo menor enfrenta inimigos mais fracos, mas levar gente sempre compensa. */
const escalaDosInimigos = (c: Campanha, quantos: number) =>
  (1.08 + Math.max(0, c.percurso.length - 1) * 0.1 + c.ameaca / 260) * (0.42 + quantos * 0.17)

function terminarBatalha(c: Campanha, b: Batalha) {
  if (!b.fim) throw new ErroDeRegra('A batalha ainda não acabou')
  if (!c.batalha || b.encontro !== c.batalha.encontro) throw new ErroDeRegra('Essa batalha não é desta campanha')
  const encontro = ENCONTROS[b.encontro]!
  const mudancas: Mudancas = []
  c.batalha = b
  c.batalhas += 1
  c.recursos.municao = Math.max(0, b.municao)
  c.destino = c.destino.filter((d) => b.destino.includes(d))
  // A dívida se paga uma vez só.
  if (b.eventos.some((e) => e.tipo === 'destino' && e.cartaId === 'dividaDeSangue') || (b.encontro === 'patrulha' && b.tempoMs === 0)) {
    c.destino = c.destino.filter((d) => d !== 'dividaDeSangue')
  }
  for (const id of b.gastas) {
    const pos = c.colecao.indexOf(id)
    if (pos >= 0) c.colecao.splice(pos, 1)
  }

  const voltaram = b.combatentes.flatMap((f) => {
    const i = c.integrantes.find((x) => x.id === f.integranteId)
    return i?.estado === 'ativo' ? [{ f, i }] : []
  })
  // Primeiro o estado de todos, depois as perdas: uma morte abala quem já voltou da batalha.
  for (const { f, i } of voltaram) {
    i.atributos.energia = Math.round(f.energia)
    i.atributos.sanidade = Math.round(f.sanidade)
    i.atributos.coragem = Math.round(f.coragem)
    i.atributos.corrupcao = limitar(Math.round(f.corrupcao) + (c.destino.includes('marcaDoJarau') ? 3 : 0))
    i.atributos.vitalidade = Math.max(1, Math.round(f.vida))
  }
  for (const { f, i } of voltaram) {
    if (f.criatura === 'transformado') {
      if (f.estado === 'caido' && !i.protagonista) morrer(c, i, 'Virou criatura e caiu pelas nossas mãos', mudancas)
      else virarCriatura(c, i, mudancas)
    } else if (f.estado === 'caido') cair(c, i, b, mudancas)
    else if (f.estado === 'fugiu') {
      mudarConfianca(c, i, -10)
      mudancas.push({ texto: `${i.nome} fugiu e voltou de manhã, sem olhar para ninguém`, bom: false })
    }
  }
  if (b.combatentes.some((f) => f.montado && f.lado === 'ronda') && b.fim === 'fuga') perderMontaria(c, b, mudancas)
  if (encontro.id === 'reencontro' && b.fim === 'vitoria') {
    const quem = c.integrantes.find((i) => i.estado === 'transformado')
    if (quem) morrer(c, quem, 'Virou criatura e caiu pelas nossas mãos', mudancas)
  }

  for (const id of b.esqueceram) {
    const i = ativosDe(c).find((x) => x.id === id)
    if (!i) continue
    esquecerRelacoes(c, id)
    i.confianca = 50
    i.conversas = 0
    mudancas.push({ texto: `${i.nome} voltou, mas te olha como quem acabou de chegar`, bom: false })
  }
  brigarPorAbandono(c, b, mudancas)
  if (b.fim === 'vitoria') lutaramJuntos(c, b.combatentes.filter((f) => f.estado === 'lutando' && f.lado === 'ronda').map((f) => f.id), mudancas)

  verificarCompanheiros(c, mudancas)
  if (rondaAcabou(c, b)) return terminarCampanha(c, 'fogueiraApagada')
  if (encontro.id === 'general') {
    return terminarCampanha(c, b.fim !== 'vitoria' ? 'fogueiraApagada' : companheirosDe(c).length === 0 ? 'ultimoCacador' : 'guardiao')
  }

  if (b.fim === 'vitoria') {
    anotar(c, `Vencemos: ${encontro.titulo}.`)
    for (const i of ativosDe(c)) {
      mudarAtributo(i, 'coragem', 6)
      mudarConfianca(c, i, 2)
    }
    oferecerRecompensa(c, encontro.premio, Math.round(encontro.moedas * (b.noite ? 1.4 : 1)), mudancas)
    return
  }
  anotar(c, b.fim === 'fuga' ? `Fugimos: ${encontro.titulo}.` : `Perdemos: ${encontro.titulo}.`)
  subirAmeaca(c, 6)
  c.evento = null
  if (!c.marcas.includes('encontrouTomas')) {
    c.consequencia = {
      titulo: 'Alguém no escuro', mudancas,
      texto: 'Tu cais de cara no barro. Antes de a vista escurecer, ouves um tiro, um cavalo e uma voz calma: "Ainda respira. Traz."',
    }
    c.fase = 'consequencia'
    return
  }
  c.consequencia = {
    titulo: b.fim === 'fuga' ? 'Último Galope' : 'A Ronda recua',
    texto: b.fim === 'fuga'
      ? 'O galope só para quando já não se escuta nada atrás. Ninguém pergunta quem ficou para trás.'
      : 'Vocês se arrastam para longe, carregando quem ainda respira. Aquilo não segue. Não precisa.',
    mudancas,
  }
  c.fase = 'consequencia'
}

/** Quem fugiu enquanto o outro caía fica com uma rixa grave. */
function brigarPorAbandono(c: Campanha, b: Batalha, mudancas: Mudancas) {
  const quem = (estado: string) => ativosDe(c).filter((i) => !i.protagonista && b.combatentes.some((f) => f.integranteId === i.id && f.estado === estado))
  const [fugiu] = quem('fugiu')
  const [caiu] = quem('caido')
  if (fugiu && caiu) criarRixa(c, caiu, fugiu, true, `${fugiu.nome} fugiu e deixou ${caiu.nome} no chão`, mudancas)
}

/**
 * A jornada acaba quando a Ronda inteira cai: derrota sem companheiro vivo.
 * No começo, sozinho ou na primeira missão, Tomás ainda chega a tempo.
 */
const rondaAcabou = (c: Campanha, b: Batalha) =>
  b.fim === 'derrota' && companheirosDe(c).length === 0 && c.percurso.length > 1

/** Quem cai pode morrer. O personagem do jogador sempre volta, ferido e marcado. */
function cair(c: Campanha, i: Integrante, b: Batalha, mudancas: Mudancas) {
  // Na Primeira Ronda ninguém morre nas primeiras batalhas: a da estrada e a primeira com o grupo.
  const comecoLeve = c.nivel === 1 && c.batalhas <= 2
  const sobrouSo = b.encontro === 'general' && b.combatentes.every((f) => f.lado !== 'ronda' || f.estado !== 'lutando' || f.id === ID_PROTAGONISTA)
  // Dentro do Jarau, se só o jogador ficou de pé, ninguém mais sai de lá.
  const chance = comecoLeve ? 0 : sobrouSo ? 1 : { vitoria: 0.28, fuga: 0.35, derrota: 0.5 }[b.fim!] * (b.formacao === 'retirada' ? 0.5 : 1)
  if (!i.protagonista && sorte(c) < chance) {
    morrer(c, i, `Caiu em "${ENCONTROS[b.encontro]!.titulo}"`, mudancas)
    return
  }
  i.atributos.vitalidade = Math.max(1, Math.round(vitalidadeTotal(i) * 0.15))
  if (i.protagonista || sorte(c) < 0.35) {
    const t = traumatizar(c, i)
    mudancas.push({ texto: t ? `${i.nome} voltou com feridas e um trauma: ${TRAUMAS[t].nome}` : `${i.nome} voltou com feridas feias`, bom: false })
  } else mudancas.push({ texto: `${i.nome} escapou por pouco`, bom: false })
}

function morrer(c: Campanha, i: Integrante, causa: string, mudancas: Mudancas) {
  i.estado = 'morto'
  i.atributos.vitalidade = 0
  for (const encaixe of ['arma', 'montaria', 'acessorio'] as const) desequipar(c, i, encaixe)
  c.caidos.push({ nome: i.nome, classe: i.classe, causa })
  mudancas.push({ texto: `Perdemos ${i.nome}`, bom: false })
  anotar(c, `Perdemos ${i.nome}.`)
  chorarLaco(c, i, mudancas)
  for (const o of ativosDe(c)) {
    mudarAtributo(o, 'sanidade', -7)
    mudarConfianca(c, o, -3)
  }
}

function virarCriatura(c: Campanha, i: Integrante, mudancas: Mudancas) {
  if (i.protagonista) {
    // A história do jogador continua: ele volta a si na beira do abismo.
    i.atributos.corrupcao = 90
    traumatizar(c, i)
    mudancas.push({ texto: `${i.nome} voltou a si com barro até os olhos, sem lembrar da noite`, bom: false })
    return
  }
  i.estado = 'transformado'
  esquecerRelacoes(c, i.id)
  for (const encaixe of ['arma', 'montaria', 'acessorio'] as const) desequipar(c, i, encaixe)
  if (!c.agendados.some((a) => a.evento === 'umRostoConhecido')) c.agendados.push({ evento: 'umRostoConhecido', viagens: 1 })
  mudancas.push({ texto: `${i.nome} já não é gente`, bom: false })
  anotar(c, `${i.nome} se transformou e sumiu no campo.`)
}

function perderMontaria(c: Campanha, b: Batalha, mudancas: Mudancas) {
  const dono = b.combatentes.map((f) => c.integrantes.find((i) => i.id === f.integranteId)).find((i) => i?.equipamento.montaria)
  if (dono) {
    dono.equipamento.montaria = null
    dono.atributos.vitalidade = Math.min(dono.atributos.vitalidade, vitalidadeTotal(dono))
  }
  mudancas.push({ texto: 'Um cavalo ficou para trás', bom: false })
}

/** Corrupção no limite vira criatura; confiança no fundo faz partir. */
function verificarCompanheiros(c: Campanha, mudancas: Mudancas = c.consequencia?.mudancas ?? []) {
  for (const i of ativosDe(c)) {
    if (i.atributos.corrupcao >= 100) virarCriatura(c, i, mudancas)
    else if (!i.protagonista && i.confianca < 15 && companheirosDe(c).length > 1 && sorte(c) < 0.35) {
      partir(c, i, mudancas)
    }
  }
}

// ---------------------------------------------------------------- recompensa e final

const PESO_DA_RARIDADE: Record<Raridade, number> = { comum: 40, incomum: 28, rara: 16, epica: 6, lendaria: 2, amaldicoada: 6 }
const ORDEM: Raridade[] = ['comum', 'incomum', 'rara', 'epica', 'lendaria']

function oferecerRecompensa(c: Campanha, minima: Raridade, moedas: number, mudancas: Mudancas = []) {
  const todas = Object.values(CARTAS).filter((k) => k.categoria !== 'destino' && !k.secreta && !k.premio)
  const sorteadas: Carta[] = []
  const bonusDaNoite = eNoite(c.hora, c.nivel) ? 1.5 : 1
  const garantidas = todas.filter((k) => ORDEM.indexOf(k.raridade) >= ORDEM.indexOf(minima))
  while (sorteadas.length < 3) {
    const fonte = (sorteadas.length === 0 ? garantidas : todas).filter((k) => !sorteadas.includes(k))
    const nova = escolherPorPeso(c, fonte, (k) => PESO_DA_RARIDADE[k.raridade] * (ORDEM.indexOf(k.raridade) >= 2 ? bonusDaNoite : 1))
    sorteadas.push(nova)
  }
  c.recursos.moedas += moedas
  c.recompensa = { cartas: embaralhar(c, sorteadas), moedas, mudancas }
  c.encontro = null
  c.batalha = null
  c.consequencia = null
  c.fase = 'recompensa'
}

function receberCarta(c: Campanha, id: string) {
  if (!c.recompensa!.cartas.some((k) => k.id === id)) throw new ErroDeRegra('Essa carta não está na mesa')
  ganharCarta(c, id)
  abrirProximo(c)
}

function terminarCampanha(c: Campanha, id: FinalId) {
  const { nome, texto } = FINAIS[id]
  // Quem o jogador entregou não tem epílogo de quem viveu.
  const traidos = id === 'traidor' ? companheirosDe(c) : []
  c.final = {
    id, nome, texto,
    epilogos: [
      ...c.integrantes.filter((i) => i.estado !== 'partiu' && !traidos.includes(i)).map((i) => ({ nome: i.nome, texto: epilogo(i, c.marcas, id) })),
      ...(traidos.length ? [{ nome: 'Os nomes da lista', texto: `${traidos.map((i) => i.nome).join(', ')}. Os soldados bateram em cada porta antes do sol. ${traidos.length > 1 ? 'Ninguém perguntou quem tinha contado. Já sabiam.' : 'Não houve pergunta nenhuma. Só um nome dito baixo, e era o teu.'}` }] : []),
      ...c.bichos.map((x) => ({ nome: x.nome, texto: BICHOS[x.id].epilogo })),
      ...epilogosDosAjudados(c),
      ...(c.destino.includes('cadernoDosNomes') ? [EPILOGO_DO_CADERNO] : []),
    ],
  }
  c.fase = 'final'
  c.evento = null
  c.batalha = null
  c.encontro = null
  c.recompensa = null
  c.consequencia = null
  anotar(c, nome + '.')
}

/** Nos finais em que o jogador não volta para a fogueira, o epílogo dele é outro. */
const SEM_VOLTA: Partial<Record<FinalId, (nome: string) => string>> = {
  traidor: (nome) => `${nome} nunca mais sentou numa roda de mate. Toda noite conta o ouro, e toda noite falta uma moeda.`,
  senhorDoJarau: (nome) => `${nome} não voltou para a fogueira. Em noite sem lua, quem passa perto do cerro escuta o próprio nome, dito com calma. É melhor não responder.`,
  fogueiraApagada: (nome) => `Ninguém achou ${nome}. Na cinza da última fogueira ficou uma cuia virada para baixo, como faz quem já tomou a sua parte.`,
}

export function epilogo(i: Integrante, marcas: string[] = [], final?: FinalId): string {
  const corrompido = i.estado === 'transformado' || i.atributos.corrupcao > 60
  if (i.protagonista) {
    const semVolta = final && SEM_VOLTA[final]
    if (semVolta) return semVolta(i.nome)
    return corrompido
      ? `${i.nome} ainda senta junto à fogueira. O fogo é que já não esquenta. Do Jarau, alguém chama, e a cada noite demora menos para responder.`
      : `${i.nome} chegou sem ter ninguém e ficou até o fim. Quando perguntam pela Ronda, oferece um banco, serve um mate e muda de assunto.`
  }
  const e = PERSONAGENS[i.id]!.epilogos
  return i.estado === 'morto' ? e.morto : corrompido ? e.corrompido : (marcas.includes(`honrou:${i.id}`) && EPILOGOS_HONRADOS[i.id]) || e.vivo
}

/** O ofício no gênero da pessoa: "domadora", não "domador". */
const oficioDe = (x: Campanha['caidos'][number]) =>
  Object.values(PERSONAGENS).find((p) => p.nome === x.nome)?.papel ?? CLASSES[x.classe].nome.toLowerCase()

/** O que se conta na fogueira por causa de outras campanhas: Tomás e os causos de quem caiu. */
export function falasDaFogueira(c: Campanha): { quem: string; texto: string }[] {
  const { ultimoFinal, caidos } = c.legado
  const falas = ultimoFinal ? [{ quem: 'Tomás', texto: LEMBRANCAS_DE_TOMAS[ultimoFinal] }] : []
  if (ultimoFinal && caidos.length >= 3) {
    falas.push({ quem: 'Tomás', texto: `— Já perdi a conta dos bancos vazios. Tu, não. Tu contaste ${caidos.length}.` })
  }
  return [...falas, ...caidos.slice(0, 3).map((x) => ({
    quem: 'Causo de fogueira',
    texto: `Contam que numa outra Ronda andava ${x.nome}, ${oficioDe(x)}. ${x.causa}. Tem quem jure que ainda escuta aquele passo no campo.`,
  }))]
}

const LEMBRANCAS_DE_TOMAS: Record<FinalId, string> = {
  guardiao: '— Engraçado. Sonhei que a gruta já tinha se fechado, e que tu estavas lá. Deve ser o mate.',
  ultimoCacador: '— Tu olhas para esses bancos como quem já viu todos vazios.',
  senhorDoJarau: '— Tem um lugar no Jarau com a tua marca na pedra. Eu ia perguntar, mas prefiro não saber.',
  traidor: '— Conheço essa tua mão. Já me entregou um papel, ou ainda vai entregar.',
  verdadeDeTomas: '— Eu tinha uma coisa no poncho. Não acho mais. Acho que alguém já leu por mim.',
  fogueiraApagada: '— De novo por aqui? Da última vez a lenha acabou antes da noite.',
}
