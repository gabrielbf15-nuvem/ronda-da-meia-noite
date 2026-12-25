import type {
  AlvoEfeito, AtributoId, BichoId, CategoriaCarta, ClasseId, Condicao, Desfecho, Efeito, Escolha,
  FaccaoId, Raridade, RecursoId, Temperamento,
} from '../tipos'

// Atalhos para os textos ficarem legíveis.
export const rec = (recurso: RecursoId, valor: number): Efeito => ({ tipo: 'recurso', recurso, valor })
export const rep = (faccao: FaccaoId, valor: number): Efeito => ({ tipo: 'reputacao', faccao, valor })
export const atr = (alvo: AlvoEfeito, atributo: AtributoId, valor: number): Efeito => ({ tipo: 'atributo', alvo, atributo, valor })
export const conf = (valor: number, alvo: AlvoEfeito = 'todos'): Efeito => ({ tipo: 'confianca', alvo, valor })
export const carta = (id: string): Efeito => ({ tipo: 'carta', carta: id })
export const marca = (id: string): Efeito => ({ tipo: 'marca', marca: id })
export const batalha = (encontro: string): Efeito => ({ tipo: 'batalha', encontro })
export const agendar = (evento: string, viagens: number): Efeito => ({ tipo: 'agendar', evento, viagens })
export const tempo = (horas: number): Efeito => ({ tipo: 'tempo', horas })
/** Anda o relógio até a hora que o texto diz, em vez de somar horas. */
export const ateAHora = (hora: number): Efeito => ({ tipo: 'ateAHora', hora })
export const pista = (sobre: 'tomas' | 'general', valor = 1): Efeito => ({ tipo: 'pista', sobre, valor })
export const item = (id: string): Efeito => ({ tipo: 'item', item: id })
export const recrutar = (personagem: string): Efeito => ({ tipo: 'recrutar', personagem })
export const bicho = (id: BichoId, nome: string): Efeito => ({ tipo: 'bicho', bicho: id, nome })
export const confDe = (personagem: string, valor: number): Efeito => ({ tipo: 'confiancaDe', personagem, valor })
export const trauma: Efeito = { tipo: 'trauma', alvo: 'aleatorio' }
export const ameaca = (valor: number): Efeito => ({ tipo: 'ameaca', valor })

export const d = (peso: number, texto: string, efeitos: Efeito[], extra: { com?: [ClasseId, number]; se?: Condicao } = {}): Desfecho => ({
  peso, texto, efeitos,
  ...(extra.com ? { bonusClasse: { classe: extra.com[0], peso: extra.com[1] } } : {}),
  ...(extra.se ? { se: extra.se } : {}),
})
/** Quem costuma torcer o nariz para cada tipo de escolha. As exceções estão em DISCORDA. */
const DISCORDA_POR_CATEGORIA: Record<CategoriaCarta, Temperamento> = {
  narrativa: 'pratico', combate: 'compassivo', estrategia: 'valente', sobrevivencia: 'valente',
  recrutamento: 'pratico', sobrenatural: 'devoto', destino: 'compassivo', equipamento: 'devoto',
}
const DISCORDA: Record<string, Temperamento> = {
  // Quem quer agir não gosta de rezar nem de esperar.
  acenderVela: 'valente', fecharCovas: 'valente', benzerCaixao: 'pratico', tirarChapeu: 'valente', fecharOlhos: 'valente',
  // Tirar proveito dos outros pesa para quem se importa.
  revirarMortos: 'devoto', pegarArmas: 'devoto', saquearSoldado: 'compassivo', interrogar: 'compassivo', deixarBrigar: 'compassivo',
  // Dar o que é da Ronda incomoda quem faz as contas.
  dividirComida: 'pratico', repartirTudo: 'pratico', pagarOuro: 'valente', salvarSoldado: 'pratico', desobedecer: 'pratico',
  // Gastar força onde não precisa.
  enfrentarMortos: 'pratico', cavar: 'devoto', atravessar: 'pratico', atirarCavaleiro: 'pratico', forcarPonte: 'pratico',
  apagarLampiao: 'pratico', acabarSofrimento: 'devoto', entrarJuntos: 'pratico', lembrarMorto: 'pratico',
  confessarOutro: 'compassivo', desafiarRaio: 'pratico', agradecer: 'pratico', taparPoco: 'compassivo',
  denunciarTregua: 'valente', venderBadalo: 'devoto', deitarNaCova: 'pratico', pagarCoveiro: 'pratico', lerComoEsta: 'pratico',
  atirarDeLonge: 'compassivo', soltarTropilha: 'pratico',
}

export const op = (
  id: string, nome: string, categoria: CategoriaCarta, raridade: Raridade, icone: string,
  linhas: string[], desfechos: Desfecho[], se?: Condicao,
): Escolha => ({
  id, nome, categoria, raridade, icone, linhas, desfechos, discorda: DISCORDA[id] ?? DISCORDA_POR_CATEGORIA[categoria], ...(se ? { se } : {}),
})

export const dizendo = (quem: string, retrato: string) => (texto: string) => ({ quem, retrato, texto })
export const tomas = dizendo('Tomás', 'tomas')
/** O encontro só acontece enquanto a pessoa nunca andou com a Ronda. */
export const desconhecido = (personagem: string): Condicao => ({ tipo: 'desconhecido', personagem })

/** Escolha que não é motivo de briga: um presente, um nome, um sonho. */
export const semBriga = ({ discorda: _, ...escolha }: Escolha): Escolha => escolha
