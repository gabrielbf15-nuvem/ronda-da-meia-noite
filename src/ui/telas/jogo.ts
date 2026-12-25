import { createContext, useContext } from 'react'
import type { Palco } from '../../arte/palco'
import type { Acao, AtributoId, Campanha, ClasseId, Integrante } from '../../engine/tipos'
import { agir, CLASSES, eNoite, PERSONAGENS } from '../../engine'
import { type ClasseInicial, nomeDaClasse } from '../../engine/protagonista'

export interface Jogo {
  c: Campanha
  palco: Palco | null
  /** Faz a ação. Devolve false, com aviso na tela, se a regra não deixar. */
  fazer: (a: Acao) => boolean
  sair: () => void
}

export const JogoContexto = createContext<Jogo | null>(null)
export function usarJogo(): Jogo {
  const j = useContext(JogoContexto)
  if (!j) throw new Error('Tela fora do jogo')
  return j
}

/** Motivo pelo qual a ação não vale agora, ou null se vale. As regras são puras, então dá para testar sem efeito. */
export function impedimento(c: Campanha, a: Acao): string | null {
  try {
    agir(c, a)
    return null
  } catch (e) {
    return e instanceof Error ? e.message : 'Isso não dá para fazer agora.'
  }
}

export const ATRIBUTOS: AtributoId[] = ['vitalidade', 'energia', 'sanidade', 'coragem', 'corrupcao']

export const noite = (c: Campanha, hora = c.hora) => eNoite(hora, c.nivel)
/** Laços e rixas de uma pessoa, em uma frase cada. */
export function relacoes(c: Campanha, id: string): { texto: string; bom: boolean }[] {
  const nome = (x: { a: string; b: string }) => c.integrantes.find((i) => i.id === (x.a === id ? x.b : x.a))?.nome ?? ''
  const minhas = <T extends { a: string; b: string }>(l: T[]) => l.filter((x) => x.a === id || x.b === id)
  return [
    ...minhas(c.lacos).map((l) => ({ texto: `Laço com ${nome(l)}`, bom: true })),
    ...minhas(c.rixas).map((r) => ({ texto: `Rixa${r.grave ? ' grave' : ''} com ${nome(r)}`, bom: false })),
  ]
}

/** Campanhas salvas antes de existirem níveis, laços e duplas continuam abrindo. */
export function completar(c: Campanha): Campanha {
  const b = c.batalha
  return {
    ...{ nivel: 1, lacos: [], rixas: [], juntos: {}, batalhas: c.criaturasVistas.length },
    ...c,
    batalha: b && {
      ...{ cadernoUsado: false, escolhasFeitas: 0, jogadas: [], tiroCerteiro: null, lacos: [], esqueceram: [] },
      ...b,
      escolha: b.escolha && { ...b.escolha, duplas: b.escolha.duplas ?? {} },
    },
  }
}

/** O ofício de alguém, no gênero da pessoa. O do protagonista segue o corpo que o jogador escolheu. */
export const oficio = (i: { id: string; classe: ClasseId; aparencia?: Integrante['aparencia'] }) => {
  const p = PERSONAGENS.find((x) => x.id === i.id)
  if (i.aparencia) return nomeDaClasse(i.classe as ClasseInicial, i.aparencia.corpo)
  return p ? p.papel[0]!.toUpperCase() + p.papel.slice(1) : CLASSES.find((k) => k.id === i.classe)!.nome
}

export const ativos = (c: Campanha): Integrante[] => c.integrantes.filter((i) => i.estado === 'ativo')

/** O tempo é um só por noite e lugar: não muda de uma tela para a outra nem na virada da meia-noite. */
export const chove = (c: Campanha) => {
  let h = c.id >>> 0
  for (const l of c.local + (c.hora < 12 ? c.dia - 1 : c.dia)) h = (h * 31 + l.charCodeAt(0)) >>> 0
  return noite(c) && h % 5 < 2
}

/** Primeira campanha de quem ainda não terminou nenhuma: as telas mostram as novidades aos poucos. */
export const aprendendo = (c: Campanha) => c.nivel === 1 && c.legado.ultimoFinal === null

/** O que há de mais urgente com alguém, em poucas palavras, ou null se está bem. */
export function alerta(a: { coragem: number; sanidade: number; corrupcao: number; energia: number }): string | null {
  if (a.corrupcao > 60) return 'Corrompido demais'
  if (a.coragem < 30) return 'Com medo'
  if (a.sanidade < 20) return 'Perdendo o juízo'
  if (a.energia < 10) return 'Sem fôlego'
  return null
}
