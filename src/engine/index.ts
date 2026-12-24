import { CARTAS as cartas } from './dados/cartas'
import { CRIATURAS as criaturas, ENCONTROS as encontros, FORMACOES as formacoes } from './dados/criaturas'
import { FINAIS as finais, ITENS as itens, MELHORIAS as melhorias, REGIOES as regioes } from './dados/mundo'
import { CLASSES as classes, PERSONAGENS as personagens, TRAUMAS as traumas } from './dados/personagens'
import type { EstrategiaId } from './tipos'

export type * from './tipos'

// Catálogos em lista, para a interface percorrer.
export const CARTAS = Object.values(cartas)
export const CLASSES = Object.values(classes)
export const PERSONAGENS = Object.values(personagens)
export const CRIATURAS = Object.values(criaturas)
export const ENCONTROS = Object.values(encontros)
export const REGIOES = Object.values(regioes)
export const FORMACOES = Object.values(formacoes)
export const ITENS = Object.values(itens)
export const MELHORIAS = Object.values(melhorias)
export const TRAUMAS = Object.values(traumas)
export const FINAIS = Object.values(finais)
export const ESTRATEGIAS: { id: EstrategiaId; nome: string; descricao: string }[] = [
  { id: 'cautela', nome: 'Cautela', descricao: 'Recebe 15% menos dano e causa 12% menos' },
  { id: 'equilibrio', nome: 'Equilíbrio', descricao: 'Sem bônus e sem risco extra' },
  { id: 'furia', nome: 'Fúria', descricao: 'Causa 18% mais dano e recebe 15% mais' },
]
export { BICHOS } from './dados/bichos'
export { DUPLAS } from './dados/duplas'
export { NIVEIS } from './dados/niveis'
export { RECURSOS } from './dados/mundo'

export { eNoite, ErroDeRegra, faixaDeCorrupcao, vitalidadeTotal } from './base'
export { avancarBatalha, jogarCarta, motivoParaNaoJogar } from './batalha'
export {
  agir, destinosPossiveis, falasDaFogueira, MAXIMO_DE_CARTAS_NA_BATALHA, MAXIMO_NA_BATALHA, novaCampanha,
  precoDeRecrutar, precoDoItem, precoDoRecurso,
} from './campanha'
export {
  apagar, campanhaValida, carregar, carregarPerfil, descobrirSegredo, lerGuardado, PERFIL_VAZIO, salvar, trocarGuardado, unirPerfis,
} from './salvar'
export type { Guardado } from './salvar'
export * from './protagonista'
export { NOTA_HISTORICA } from './dados/lanceiros'
