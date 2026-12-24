import type { Batalha, Campanha, Fileira } from './tipos'
import { agir, destinosPossiveis, MAXIMO_DE_CARTAS_NA_BATALHA, novaCampanha, type OpcoesDeCampanha, precoDeRecrutar } from './campanha'
import { avancarBatalha, jogarCarta, motivoParaNaoJogar } from './batalha'
import { CARTAS } from './dados/cartas'
import { CLASSES, PERSONAGENS } from './dados/personagens'
import { ativosDe } from './integrantes'
import { embaralhar, eNoite, escolherUm, vitalidadeTotal } from './base'

/** Joga sozinho, para testar o equilíbrio. Escolhe ao acaso, mas cuida do básico, como um jogador de primeira viagem. */
export function jogarBatalha(inicial: Batalha, acaso: { semente: number }, ms = 100): Batalha {
  let b = inicial
  while (!b.fim) {
    if (b.escolha) {
      const jogaveis = b.escolha.cartas.filter((k) => !motivoParaNaoJogar(b, k) && k.id !== 'ultimoGalope')
      b = jogarCarta(b, jogaveis.length ? escolherUm(acaso, jogaveis).id : null)
    } else b = avancarBatalha(b, ms)
  }
  return b
}

const FILEIRA = (alcance: number): Fileira => (alcance < 0.2 ? 'frente' : alcance < 0.45 ? 'meio' : 'retaguarda')

function cuidarDoAcampamento(c: Campanha): Campanha {
  const tentar = (acao: Parameters<typeof agir>[1]) => {
    try { c = agir(c, acao) } catch { /* a regra não deixou; segue */ }
    if (c.fase === 'consequencia') c = agir(c, { tipo: 'continuar' })
  }
  for (let n = 0; n < 3; n++) {
    const cansados = ativosDe(c).some((i) => i.atributos.vitalidade < vitalidadeTotal(i) * 0.7 || i.atributos.coragem < 50 || i.atributos.energia < 50)
    if (!cansados && !eNoite(c.hora)) break
    tentar({ tipo: 'descansar' })
    // Dormir pode trazer um sonho; o resto do cuidado fica para depois dele.
    if (c.fase !== 'acampamento') return c
  }
  for (const p of Object.values(PERSONAGENS)) {
    if (ativosDe(c).length < 5 && !c.integrantes.some((i) => i.id === p.id) && c.recursos.moedas >= precoDeRecrutar(c, p.id)) tentar({ tipo: 'recrutar', personagemId: p.id })
  }
  if (c.recursos.comida < 8) tentar({ tipo: 'comprarRecurso', recurso: 'comida' })
  if (c.recursos.municao < 12) tentar({ tipo: 'comprarRecurso', recurso: 'municao' })
  for (const i of ativosDe(c)) {
    tentar({ tipo: 'conversar', personagemId: i.id })
    if (i.atributos.corrupcao > 50) tentar({ tipo: 'rezar', personagemId: i.id })
  }
  if (c.recursos.erva > 0) tentar({ tipo: 'tomarMate' })
  return c
}

export function jogarCampanha(opcoes: OpcoesDeCampanha & { semente: number }, aoMudar?: (c: Campanha) => void): Campanha {
  const acaso = { semente: opcoes.semente ^ 0x5eed }
  let c = novaCampanha(opcoes)
  for (let passos = 0; c.fase !== 'final'; passos++) {
    if (passos > 500) throw new Error(`Campanha ${opcoes.semente} não termina (fase ${c.fase})`)
    aoMudar?.(c)
    switch (c.fase) {
      case 'acampamento':
        c = cuidarDoAcampamento(c)
        if (c.fase === 'acampamento') c = agir(c, { tipo: 'abrirMapa' })
        break
      case 'mapa': c = agir(c, { tipo: 'viajar', regiaoId: escolherUm(acaso, destinosPossiveis(c)) }); break
      case 'evento': c = agir(c, { tipo: 'escolherCarta', cartaId: escolherUm(acaso, c.evento!.escolhas.filter((e) => !e.bloqueada)).id }); break
      case 'recompensa': c = agir(c, { tipo: 'escolherCarta', cartaId: escolherUm(acaso, c.recompensa!.cartas).id }); break
      case 'preparacao': {
        const grupo = ativosDe(c).sort((a, z) => z.atributos.vitalidade - a.atributos.vitalidade).slice(0, 5)
        const cartas = embaralhar(acaso, c.colecao.filter((id) => CARTAS[id]!.efeitosBatalha)).slice(0, MAXIMO_DE_CARTAS_NA_BATALHA)
        c = agir(c, {
          tipo: 'iniciarBatalha', cartas, estrategia: 'equilibrio',
          formacao: escolherUm(acaso, ['linha', 'cunha', 'circulo', 'emboscada', 'fogueira']),
          integrantes: grupo.map((i) => ({ id: i.id, fileira: FILEIRA(CLASSES[i.classe].alcance) })),
        })
        break
      }
      case 'batalha': c = agir(c, { tipo: 'terminarBatalha', batalha: jogarBatalha(c.batalha!, acaso) }); break
      default: c = agir(c, { tipo: 'continuar' })
    }
  }
  aoMudar?.(c)
  return c
}
