/** O personagem criado pelo jogador: o novo integrante que Tomás recruta. JSON puro, como o resto do motor. */
import type { ClasseId } from './tipos'

export type ClasseInicial = Extract<
  ClasseId,
  'lanceiro' | 'benzedeira' | 'payador' | 'rastreador' | 'domador' | 'missioneiro'
>

/** As seis classes do vídeo, na ordem em que aparecem nele. */
export const CLASSES_INICIAIS: readonly ClasseInicial[] = [
  'lanceiro', 'benzedeira', 'payador', 'rastreador', 'domador', 'missioneiro',
]

export const CORPOS = ['homem', 'mulher'] as const
export const CABELOS = ['curto', 'longo', 'tranca', 'raspado'] as const
export const BARBAS = ['nenhuma', 'bigode', 'cheia'] as const
export const COBERTURAS = ['chapeu', 'vincha', 'xale', 'nada'] as const
/** Quantas cores existem de cada coisa. As cores em si ficam com a arte. */
export const TONS = { pele: 6, corCabelo: 5, roupa: 6 } as const

export interface Aparencia {
  corpo: (typeof CORPOS)[number]
  cabelo: (typeof CABELOS)[number]
  /** Só aparece no corpo de homem. */
  barba: (typeof BARBAS)[number]
  cobertura: (typeof COBERTURAS)[number]
  /** Posições nas listas de cores, a partir de 0. */
  pele: number
  corCabelo: number
  roupa: number
}

export interface NovoPersonagem {
  nome: string
  classe: ClasseInicial
  aparencia: Aparencia
}

export const ID_PROTAGONISTA = 'protagonista'
export const NOME_MAXIMO = 18

/** Com que cara cada classe começa, antes de o jogador mexer. */
export const APARENCIA_INICIAL: Record<ClasseInicial, Aparencia> = {
  lanceiro: { corpo: 'homem', cabelo: 'curto', barba: 'cheia', cobertura: 'chapeu', pele: 2, corCabelo: 0, roupa: 0 },
  benzedeira: { corpo: 'mulher', cabelo: 'longo', barba: 'nenhuma', cobertura: 'xale', pele: 3, corCabelo: 4, roupa: 1 },
  payador: { corpo: 'homem', cabelo: 'curto', barba: 'bigode', cobertura: 'chapeu', pele: 1, corCabelo: 4, roupa: 3 },
  rastreador: { corpo: 'mulher', cabelo: 'tranca', barba: 'nenhuma', cobertura: 'chapeu', pele: 3, corCabelo: 0, roupa: 2 },
  domador: { corpo: 'homem', cabelo: 'longo', barba: 'nenhuma', cobertura: 'vincha', pele: 4, corCabelo: 0, roupa: 5 },
  missioneiro: { corpo: 'homem', cabelo: 'raspado', barba: 'cheia', cobertura: 'nada', pele: 2, corCabelo: 1, roupa: 4 },
}

const NOMES_DE_CLASSE: Record<ClasseInicial, Record<Aparencia['corpo'], string>> = {
  lanceiro: { homem: 'Lanceiro', mulher: 'Lanceira' },
  benzedeira: { homem: 'Benzedor', mulher: 'Benzedeira' },
  payador: { homem: 'Payador', mulher: 'Payadora' },
  rastreador: { homem: 'Rastreador', mulher: 'Rastreadora' },
  domador: { homem: 'Domador', mulher: 'Domadora' },
  missioneiro: { homem: 'Missioneiro', mulher: 'Missioneira' },
}
export const nomeDaClasse = (classe: ClasseInicial, corpo: Aparencia['corpo']): string => NOMES_DE_CLASSE[classe][corpo]

const NOMES: Record<Aparencia['corpo'], readonly string[]> = {
  homem: ['Anastácio', 'Belarmino', 'Claudino', 'Damasceno', 'Estanislau', 'Fidêncio', 'Hilário', 'Juvêncio', 'Laurindo', 'Manduca', 'Norberto', 'Policarpo', 'Quirino', 'Serafim', 'Timóteo', 'Venâncio'],
  mulher: ['Adelaide', 'Balbina', 'Castorina', 'Deolinda', 'Eufrásia', 'Felisbina', 'Generosa', 'Honorina', 'Idalina', 'Jacinta', 'Leocádia', 'Maricota', 'Perpétua', 'Quitéria', 'Rosaura', 'Zeferina'],
}

/** `sorteio` devolve de 0 a 1, como Math.random. Nunca repete o nome atual. */
export function sortearNome(corpo: Aparencia['corpo'], atual = '', sorteio: () => number = Math.random): string {
  const livres = NOMES[corpo].filter((n) => n !== atual)
  return livres[Math.min(livres.length - 1, Math.floor(sorteio() * livres.length))]!
}

/** O xale na cabeça é coisa de mulher na época; no homem viraria capuz. */
export const coberturasDe = (corpo: Aparencia['corpo']) => COBERTURAS.filter((c) => c !== 'xale' || corpo === 'mulher')

export function sortearAparencia(corpo: Aparencia['corpo'], sorteio: () => number = Math.random): Aparencia {
  const ate = (n: number) => Math.min(n - 1, Math.floor(sorteio() * n)), coberturas = coberturasDe(corpo)
  return {
    corpo,
    cabelo: CABELOS[ate(CABELOS.length)]!,
    barba: corpo === 'homem' ? BARBAS[ate(BARBAS.length)]! : 'nenhuma',
    cobertura: coberturas[ate(coberturas.length)]!,
    pele: ate(TONS.pele),
    corCabelo: ate(TONS.corCabelo),
    roupa: ate(TONS.roupa),
  }
}

/** Tira o que não é letra, espaço, hífen ou apóstrofo, junta espaços e corta no tamanho máximo. */
export function limparNome(texto: string): string {
  const limpo = texto
    .normalize('NFC')
    .replace(/[^\p{L}\p{M} '’-]/gu, '')
    .replace(/\s+/g, ' ')
    .trimStart()
  return Array.from(limpo).slice(0, NOME_MAXIMO).join('')
}

/** Devolve o que está errado, pronto para mostrar, ou null se o personagem pode entrar na Ronda. */
export function problemaDoPersonagem(p: NovoPersonagem): string | null {
  const nome = p.nome.trim()
  if ((nome.match(/\p{L}/gu) ?? []).length < 2) return 'Escreve um nome com pelo menos duas letras.'
  if (nome !== limparNome(nome)) return `O nome pode ter até ${NOME_MAXIMO} letras, sem números nem símbolos.`
  if (!CLASSES_INICIAIS.includes(p.classe)) return 'Escolhe uma das seis classes da Ronda.'
  const a = p.aparencia
  const listas = CORPOS.includes(a.corpo) && CABELOS.includes(a.cabelo) && BARBAS.includes(a.barba) && COBERTURAS.includes(a.cobertura)
  const cor = (n: number, total: number) => Number.isInteger(n) && n >= 0 && n < total
  if (!listas || !cor(a.pele, TONS.pele) || !cor(a.corCabelo, TONS.corCabelo) || !cor(a.roupa, TONS.roupa))
    return 'Essa aparência não existe no jogo.'
  return null
}
