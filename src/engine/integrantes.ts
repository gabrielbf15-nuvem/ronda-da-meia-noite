import type { AlvoEfeito, Campanha, ClasseId, Encaixe, Integrante, TraumaId } from './tipos'
import { ID_PROTAGONISTA, type NovoPersonagem } from './protagonista'
import { ErroDeRegra, escolherUm, limitar, vitalidadeTotal } from './base'
import { CLASSES, PERSONAGENS } from './dados/personagens'

function integrante(id: string, nome: string, classe: ClasseId): Integrante {
  const vitalidadeMax = CLASSES[classe].vitalidade
  return {
    id, nome, classe, estado: 'ativo', vitalidadeMax,
    atributos: { vitalidade: vitalidadeMax, energia: 90, sanidade: 85, coragem: 75, corrupcao: 0 },
    confianca: 50, traumas: [], esquecimentos: 0, conversas: 0,
    equipamento: { arma: null, montaria: null, acessorio: null },
  }
}

export function criarIntegrante(personagemId: string): Integrante {
  const p = PERSONAGENS[personagemId]
  if (!p) throw new ErroDeRegra('Ninguém conhece essa pessoa')
  return integrante(p.id, p.nome, p.classe)
}

export const criarProtagonista = (p: NovoPersonagem): Integrante => ({
  ...integrante(ID_PROTAGONISTA, p.nome.trim(), p.classe), protagonista: true, aparencia: { ...p.aparencia },
})

export const ativosDe = (c: Campanha) => c.integrantes.filter((i) => i.estado === 'ativo')
/** Companheiros, sem contar o personagem criado pelo jogador. */
export const companheirosDe = (c: Campanha) => ativosDe(c).filter((i) => !i.protagonista)

export function acharAtivo(c: Campanha, id: string): Integrante {
  const i = ativosDe(c).find((x) => x.id === id)
  if (!i) throw new ErroDeRegra('Essa pessoa não está na Ronda')
  return i
}

export function alvosDe(c: Campanha, alvo: AlvoEfeito, escolhido?: string): Integrante[] {
  const ativos = ativosDe(c)
  if (ativos.length === 0) return []
  const maior = (valor: (i: Integrante) => number) => ativos.reduce((m, i) => (valor(i) > valor(m) ? i : m))
  switch (alvo) {
    case 'todos': return ativos
    case 'aleatorio': return [escolherUm(c, ativos)]
    case 'maisFerido': return [maior((i) => -i.atributos.vitalidade / vitalidadeTotal(i))]
    case 'maisCorrompido': return [maior((i) => i.atributos.corrupcao)]
    case 'daRixa': {
      const rixa = c.rixas.find((r) => r.grave)
      return ativos.filter((i) => i.id === rixa?.a || i.id === rixa?.b)
    }
    case 'escolhido': return [escolhido ? acharAtivo(c, escolhido) : maior((i) => i.atributos.corrupcao)]
  }
}

export function mudarConfianca(c: Campanha, i: Integrante, valor: number) {
  const metade = valor > 0 && (i.traumas.includes('desconfianca') || c.destino.includes('covardia'))
  i.confianca = limitar(i.confianca + (metade ? valor / 2 : valor))
}

const TODOS_OS_TRAUMAS: TraumaId[] = ['tremor', 'pesadelos', 'medoDoFogo', 'desconfianca']
export function traumatizar(c: Campanha, i: Integrante): TraumaId | null {
  const novos = TODOS_OS_TRAUMAS.filter((t) => !i.traumas.includes(t))
  if (novos.length === 0) return null
  const t = escolherUm(c, novos)
  i.traumas.push(t)
  return t
}

/** Fora da batalha ninguém morre por ferimento: fica com 1 de vitalidade. */
export function mudarAtributo(i: Integrante, atributo: keyof Integrante['atributos'], valor: number) {
  const [minimo, maximo] = atributo === 'vitalidade' ? [1, vitalidadeTotal(i)] : [0, 100]
  i.atributos[atributo] = limitar(i.atributos[atributo] + valor, minimo, maximo)
}

/** Guarda na barraca o que a pessoa usava nesse encaixe. */
export function desequipar(c: Campanha, i: Integrante, encaixe: Encaixe) {
  const atual = i.equipamento[encaixe]
  if (!atual) return
  c.itens.push(atual)
  i.equipamento[encaixe] = null
  i.atributos.vitalidade = Math.min(i.atributos.vitalidade, vitalidadeTotal(i))
}
