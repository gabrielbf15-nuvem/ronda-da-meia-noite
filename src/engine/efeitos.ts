import type { AtributoId, Campanha, Condicao, Consequencia, Efeito, FaccaoId, Integrante } from './tipos'
import { eNoite, escolherUm, limitar } from './base'
import { CARTAS } from './dados/cartas'
import { FINAIS, ITENS, RECURSOS } from './dados/mundo'
import { CLASSES, PERSONAGENS, TRAUMAS } from './dados/personagens'
import { acharAtivo, alvosDe, ativosDe, companheirosDe, criarIntegrante, desequipar, mudarAtributo, mudarConfianca, traumatizar } from './integrantes'
import { agendarAcerto, criarRixa, esquecerRelacoes } from './relacoes'

export type Mudancas = Consequencia['mudancas']

const NOME_DO_ATRIBUTO: Record<AtributoId, string> = {
  vitalidade: 'Vitalidade', energia: 'Energia', sanidade: 'Sanidade', coragem: 'Coragem', corrupcao: 'Corrupção',
}
const NOME_DA_FACCAO: Record<FaccaoId, string> = { povo: 'o povo', imperiais: 'os imperiais', farroupilhas: 'os farroupilhas' }
const passaram = (horas: number) => (horas === 1 ? 'Passou 1 h' : `Passaram ${horas} h`)
const comSinal = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)

export function anotar(c: Campanha, texto: string) {
  c.diario.push({ dia: c.dia, hora: c.hora, texto })
}

export function valeCondicao(c: Campanha, se: Condicao): boolean {
  switch (se.tipo) {
    case 'marca': return c.marcas.includes(se.marca) !== (se.ausente ?? false)
    case 'cartaDestino': return c.destino.includes(se.carta)
    case 'classe': return ativosDe(c).some((i) => i.classe === se.classe)
    case 'recurso': return c.recursos[se.recurso] >= se.minimo
    case 'pistas': return c.pistas[se.sobre] >= se.minimo
    case 'noite': return eNoite(c.hora, c.nivel) === se.valor
    case 'integrantes': {
      const n = ativosDe(c).length
      return se.exatos !== undefined ? n === se.exatos : n >= (se.minimo ?? 0)
    }
    case 'corrupcao': return ativosDe(c).some((i) => i.atributos.corrupcao >= se.minimo)
    case 'morto': return c.integrantes.some((i) => i.estado === 'morto')
    case 'desconhecido': return !c.integrantes.some((i) => i.id === se.personagem)
    case 'presente': return ativosDe(c).some((i) => i.id === se.personagem)
    case 'bicho': return c.bichos.some((x) => x.id === se.bicho)
  }
}

/** Por que uma escolha está fechada, sem entregar segredo. */
export function motivoDoBloqueio(se: Condicao): string {
  switch (se.tipo) {
    case 'recurso': return `Precisa de ${se.minimo} ${se.recurso === 'moedas' ? '' : 'de '}${RECURSOS[se.recurso].nome.toLowerCase()}`
    case 'classe': return `Precisa de ${CLASSES[se.classe].nome}`
    case 'pistas': return se.sobre === 'tomas' ? 'Tu ainda sabes pouco sobre Tomás' : 'Tu ainda sabes pouco sobre o General'
    case 'cartaDestino': return `Precisa da carta ${CARTAS[se.carta]!.nome}`
    default: return 'Ainda não'
  }
}

const AMEACA_POR_DIA = 2

/** Na Primeira Ronda a ameaça sobe pela metade até o terceiro dia. */
export function subirAmeaca(c: Campanha, valor: number) {
  c.ameaca = limitar(c.ameaca + (c.nivel === 1 && c.dia <= 3 ? valor / 2 : valor))
}

/** Leva o relógio até a hora em que a cena acontece. A espera não desgasta ninguém, mas um dia a mais ainda conta. */
export function irAteAHora(c: Campanha, hora: number) {
  if (hora < c.hora) {
    c.dia += 1
    subirAmeaca(c, AMEACA_POR_DIA)
  }
  c.hora = hora
}

/** Passa o tempo. Cada hora de noite tira coragem e corrompe quem está com pouca sanidade; cada dia aumenta a ameaça. */
export function passarHoras(c: Campanha, horas: number) {
  if (horas < 0) {
    // O atalho do Homem do Lampião só encurta a viagem; não volta para o dia anterior.
    c.hora = Math.max(0, c.hora + horas)
    return
  }
  for (let n = 0; n < horas; n++) {
    c.hora += 1
    if (c.hora === 24) {
      c.hora = 0
      c.dia += 1
      subirAmeaca(c, AMEACA_POR_DIA)
    }
    if (!eNoite(c.hora, c.nivel)) continue
    for (const i of ativosDe(c)) {
      mudarAtributo(i, 'coragem', -0.8)
      // Cabeça fraca é porta aberta para o que anda de noite.
      if (i.atributos.sanidade < 45) mudarAtributo(i, 'corrupcao', 0.6)
      // O que já entrou chama mais. Rezar no altar segura.
      if (i.atributos.corrupcao >= 20) mudarAtributo(i, 'corrupcao', i.atributos.corrupcao >= 60 ? 1.6 : 0.8)
    }
  }
}

export function ganharCarta(c: Campanha, id: string): string {
  const carta = CARTAS[id]!
  if (carta.categoria === 'destino') {
    if (!c.destino.includes(id)) c.destino.push(id)
    // Os textos avisam que a carta veio, não o que ela ainda vai causar.
    return `Baralho do Destino: ${carta.nome}`
  }
  c.colecao.push(id)
  return `Carta nova: ${carta.nome}`
}

/** Aplica um efeito e escreve em `mudancas` o que o jogador pode saber. */
export function aplicar(c: Campanha, e: Efeito, mudancas: Mudancas, escolhido?: string) {
  const dizer = (texto: string, bom: boolean) => void mudancas.push({ texto, bom })
  const quem = (alvos: Integrante[], todos: boolean) => (todos ? 'todos' : alvos.map((i) => i.nome).join(', '))

  switch (e.tipo) {
    case 'recurso': {
      const antes = c.recursos[e.recurso]
      c.recursos[e.recurso] = Math.max(0, antes + e.valor)
      const diferenca = c.recursos[e.recurso] - antes
      if (diferenca !== 0) dizer(`${RECURSOS[e.recurso].nome} ${comSinal(diferenca)}`, diferenca > 0)
      return
    }
    case 'reputacao':
      c.reputacao[e.faccao] = limitar(c.reputacao[e.faccao] + e.valor, -100, 100)
      dizer(`Reputação com ${NOME_DA_FACCAO[e.faccao]} ${comSinal(e.valor)}`, e.valor > 0)
      return
    case 'atributo': {
      const alvos = alvosDe(c, e.alvo, escolhido)
      for (const i of alvos) mudarAtributo(i, e.atributo, e.valor)
      if (alvos.length) dizer(`${NOME_DO_ATRIBUTO[e.atributo]} de ${quem(alvos, e.alvo === 'todos')} ${comSinal(e.valor)}`, e.valor > 0 !== (e.atributo === 'corrupcao'))
      return
    }
    case 'confianca': {
      const alvos = alvosDe(c, e.alvo, escolhido)
      for (const i of alvos) mudarConfianca(c, i, e.valor)
      if (alvos.length) dizer(e.valor > 0 ? 'A Ronda confia mais em ti' : 'A Ronda confia menos em ti', e.valor > 0)
      return
    }
    case 'confiancaDe': {
      const i = ativosDe(c).find((x) => x.id === e.personagem)
      if (!i) return
      mudarConfianca(c, i, e.valor)
      dizer(`${i.nome} confia ${e.valor > 0 ? 'mais' : 'menos'} em ti`, e.valor > 0)
      return
    }
    case 'bicho':
      if (c.bichos.some((x) => x.id === e.bicho)) return
      c.bichos.push({ id: e.bicho, nome: e.nome })
      dizer(`${e.nome} agora anda com a Ronda`, true)
      anotar(c, `${e.nome}, o cachorro, entrou na Ronda.`)
      return
    case 'marca':
      if (!c.marcas.includes(e.marca)) c.marcas.push(e.marca)
      return
    case 'carta': {
      const categoria = CARTAS[e.carta]!.raridade
      dizer(ganharCarta(c, e.carta), categoria !== 'amaldicoada')
      return
    }
    case 'recrutar': {
      const livres = Object.keys(PERSONAGENS).filter((id) => !c.integrantes.some((i) => i.id === id))
      const id = e.personagem !== 'qualquer' && livres.includes(e.personagem) ? e.personagem : livres.length ? escolherUm(c, livres) : null
      if (!id) {
        for (const i of ativosDe(c)) mudarAtributo(i, 'coragem', 10)
        dizer('Ninguém novo para chamar. A Ronda se anima: coragem +10', true)
        return
      }
      const novo = criarIntegrante(id)
      c.integrantes.push(novo)
      dizer(`${novo.nome}, ${PERSONAGENS[id]!.papel}, entrou na Ronda`, true)
      anotar(c, `${novo.nome} entrou na Ronda.`)
      return
    }
    case 'item':
      c.itens.push(e.item)
      dizer(`Equipamento novo: ${ITENS[e.item]!.nome}`, true)
      return
    case 'agendar':
      // Segredo: nada em `mudancas`. Zero quer dizer "logo depois deste evento".
      if (e.viagens <= 0) c.fila.unshift(e.evento)
      else if (!c.agendados.some((a) => a.evento === e.evento)) c.agendados.push({ evento: e.evento, viagens: e.viagens })
      return
    case 'batalha': c.encontro = e.encontro; return
    case 'tempo':
      passarHoras(c, e.horas)
      dizer(e.horas > 0 ? passaram(e.horas) : `Economizou ${-e.horas} h`, e.horas < 0)
      return
    case 'ateAHora': {
      const antes = c.dia * 24 + c.hora
      irAteAHora(c, e.hora)
      const horas = c.dia * 24 + c.hora - antes
      if (horas > 0) dizer(passaram(horas), false)
      return
    }
    case 'ameaca':
      if (e.valor > 0) subirAmeaca(c, e.valor)
      else c.ameaca = limitar(c.ameaca + e.valor)
      dizer(e.valor > 0 ? 'A ameaça do Jarau cresce' : 'A ameaça do Jarau diminui', e.valor < 0)
      return
    case 'pista':
      c.pistas[e.sobre] += e.valor
      dizer(e.sobre === 'tomas' ? 'Pista sobre Tomás' : 'Pista sobre o General', true)
      return
    case 'trauma':
      for (const i of alvosDe(c, e.alvo, escolhido)) {
        const t = traumatizar(c, i)
        if (t) dizer(`${i.nome} ganhou um trauma: ${TRAUMAS[t].nome}`, false)
      }
      return
    case 'curarTrauma':
      for (const i of alvosDe(c, e.alvo, escolhido)) {
        const t = i.traumas.pop()
        if (t) dizer(`${i.nome} superou um trauma: ${TRAUMAS[t].nome}`, true)
      }
      return
    case 'esquecer': {
      // Quem esquece é um dos companheiros; o jogador, só se não houver mais ninguém.
      const lembram = [companheirosDe(c), ativosDe(c)].map((g) => g.filter((i) => i.esquecimentos < 3)).find((g) => g.length) ?? []
      if (lembram.length === 0) return
      const i = escolherUm(c, lembram)
      i.esquecimentos += 1
      i.confianca = limitar(i.confianca - 10)
      mudarAtributo(i, 'sanidade', -8)
      dizer(`${i.nome} esqueceu uma parte do próprio passado`, false)
      return
    }
    case 'ressuscitar': {
      const morto = c.integrantes.filter((i) => i.estado === 'morto' && !i.protagonista).at(-1)
      if (!morto) return
      morto.estado = 'ativo'
      morto.atributos = { vitalidade: Math.round(morto.vitalidadeMax * 0.6), energia: 50, sanidade: 35, coragem: 60, corrupcao: limitar(morto.atributos.corrupcao + 35, 0, 95) }
      c.caidos = c.caidos.filter((x) => x.nome !== morto.nome)
      dizer(`${morto.nome} voltou`, true)
      anotar(c, `${morto.nome} voltou dos mortos. Ninguém perguntou como.`)
      // Quem é de reza não perdoa o pacto.
      const devoto = ativosDe(c).find((i) => i.id !== morto.id && PERSONAGENS[i.id]?.temperamento === 'devoto')
      if (devoto) criarRixa(c, devoto, morto, true, `${morto.nome} voltou por um pacto`, mudancas)
      return
    }
    case 'rixaResolvida': {
      const rixa = c.rixas.find((r) => r.grave)
      c.rixas = c.rixas.filter((r) => r !== rixa)
      if (rixa) dizer('A rixa acabou', true)
      agendarAcerto(c)
      return
    }
    case 'rixaSeparada': {
      const rixa = c.rixas.find((r) => r.grave)
      if (rixa) partir(c, acharAtivo(c, escolherUm(c, [rixa.a, rixa.b])), mudancas, true)
      agendarAcerto(c)
      return
    }
    case 'final':
      c.final = { id: e.final, nome: FINAIS[e.final].nome, texto: FINAIS[e.final].texto, epilogos: [] }
      return
  }
}

/** `porRixa`: saiu para a briga acabar, à vista de todos. Sem isso, some no escuro. */
export function partir(c: Campanha, i: Integrante, mudancas: Mudancas, porRixa = false) {
  i.estado = 'partiu'
  for (const encaixe of ['arma', 'montaria', 'acessorio'] as const) desequipar(c, i, encaixe)
  esquecerRelacoes(c, i.id)
  mudancas.push({ texto: porRixa ? `${i.nome} deixou a Ronda` : `${i.nome} abandonou a Ronda`, bom: false })
  anotar(c, porRixa ? `${i.nome} foi embora para a rixa acabar.` : `${i.nome} foi embora sem se despedir.`)
}
