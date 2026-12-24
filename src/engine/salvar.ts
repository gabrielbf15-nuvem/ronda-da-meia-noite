import type { Campanha, NivelId, Perfil } from './tipos'
import { CARTAS } from './dados/cartas'
import { FINAIS } from './dados/mundo'
import { epilogo } from './campanha'
import { trocarNomesAntigos } from './nomesAntigos'

/*
 * Tudo fica no navegador, em IndexedDB: a campanha atual, a cópia anterior
 * (caso a última gravação se estrague) e o perfil, que atravessa campanhas.
 */
const BANCO = 'ronda-da-meia-noite'
const LOJA = 'dados'
const ATUAL = 'campanha'
const ANTERIOR = 'campanha-anterior'
const PERFIL = 'perfil'

export const PERFIL_VAZIO: Perfil = {
  versao: 1, criaturas: [], cartas: [], finais: [], campanhas: 0, eventos: [], caidos: [], ultimoFinal: null, ultimaCampanha: null,
  nivelLiberado: 1, segredos: [],
}

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(BANCO, 1)
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(LOJA)
    pedido.onsuccess = () => resolve(pedido.result)
    pedido.onerror = () => reject(pedido.error)
  })
}

/** Uma transação só: ou grava tudo, ou não grava nada. */
async function transacao<T>(modo: IDBTransactionMode, fazer: (loja: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const banco = await abrir()
  try {
    return await new Promise((resolve, reject) => {
      const t = banco.transaction(LOJA, modo)
      const pedido = fazer(t.objectStore(LOJA))
      t.oncomplete = () => resolve(pedido ? pedido.result : undefined)
      t.onerror = () => reject(t.error)
      t.onabort = () => reject(t.error)
    })
  } finally {
    banco.close()
  }
}

const unir = <T>(a: readonly T[], b: readonly T[]): T[] => [...new Set([...a, ...b])]

function atualizarPerfil(p: Perfil, c: Campanha): Perfil {
  const novo: Perfil = {
    ...p,
    criaturas: unir(p.criaturas, c.criaturasVistas),
    cartas: unir(p.cartas, [...c.colecao, ...c.destino]),
    eventos: unir(p.eventos, c.vistos),
  }
  if (c.final && p.ultimaCampanha !== c.id) {
    novo.finais = unir(p.finais, [c.final.id])
    novo.campanhas = p.campanhas + 1
    novo.caidos = [...c.caidos, ...p.caidos].slice(0, 12)
    novo.ultimoFinal = c.final.id
    novo.ultimaCampanha = c.id
    if (!FINAIS[c.final.id].derrota && c.nivel === p.nivelLiberado && c.nivel < 5) novo.nivelLiberado = (c.nivel + 1) as NivelId
  }
  return novo
}

/** Grava a campanha, guarda a anterior como cópia e atualiza o perfil. */
export async function salvar(campanha: Campanha): Promise<void> {
  await transacao('readwrite', (loja) => {
    const atual = loja.get(ATUAL)
    atual.onsuccess = () => {
      if (campanhaValida(atual.result)) loja.put(atual.result, ANTERIOR)
      loja.put(campanha, ATUAL)
    }
    const perfil = loja.get(PERFIL)
    perfil.onsuccess = () => loja.put(atualizarPerfil({ ...PERFIL_VAZIO, ...perfil.result }, campanha), PERFIL)
  })
}

export function campanhaValida(valor: unknown): valor is Campanha {
  const c = valor as Partial<Campanha> | null | undefined
  return !!c && c.versao === 1 && typeof c.fase === 'string' && Array.isArray(c.integrantes) && !!c.recursos
}

/** Põe os personagens de hoje no lugar dos antigos e completa o que ainda não existia quando a campanha foi salva. */
function atualizar(salva: Campanha): Campanha {
  const c = trocarNomesAntigos(salva, salva.integrantes.find((i) => i.protagonista)?.nome)
  c.bichos ??= []
  // Os epílogos chamam cada um pelo primeiro nome, então são escritos de novo.
  for (const e of c.final?.epilogos ?? []) {
    const i = c.integrantes.find((x) => x.nome === e.nome)
    if (i) e.texto = epilogo(i, c.marcas)
  }
  return c
}

/** A campanha salva, ou a cópia anterior se a última estiver estragada, ou null. */
export async function carregar(): Promise<Campanha | null> {
  for (const chave of [ATUAL, ANTERIOR]) {
    const valor = await transacao<unknown>('readonly', (loja) => loja.get(chave))
    if (campanhaValida(valor)) return atualizar(valor)
  }
  return null
}

/** Apaga a campanha. O perfil continua. */
export async function apagar(): Promise<void> {
  await transacao('readwrite', (loja) => {
    loja.delete(ATUAL)
    loja.delete(ANTERIOR)
  })
}

export async function carregarPerfil(): Promise<Perfil> {
  const valor = await transacao<Partial<Perfil>>('readonly', (loja) => loja.get(PERFIL))
  return trocarNomesAntigos({ ...PERFIL_VAZIO, ...valor })
}

/** Guarda uma carta secreta descoberta no menu. Ela entra na coleção da próxima campanha. */
export async function descobrirSegredo(cartaId: string): Promise<void> {
  if (!CARTAS[cartaId]?.secreta) throw new Error(`"${cartaId}" não é uma carta secreta`)
  await transacao('readwrite', (loja) => {
    const pedido = loja.get(PERFIL)
    pedido.onsuccess = () => {
      const p: Perfil = { ...PERFIL_VAZIO, ...pedido.result }
      loja.put({ ...p, segredos: unir(p.segredos, [cartaId]) }, PERFIL)
    }
  })
}

/** Tudo o que este navegador guarda do jogador. É isto que o código da jornada leva de um aparelho a outro. */
export interface Guardado { campanha: Campanha | null; perfil: Perfil }

export async function lerGuardado(): Promise<Guardado> {
  return { campanha: await carregar(), perfil: await carregarPerfil() }
}

/** Troca a cópia deste navegador inteira, numa transação só. */
export async function trocarGuardado({ campanha, perfil }: Guardado): Promise<void> {
  await transacao('readwrite', (loja) => {
    loja.delete(ANTERIOR)
    if (campanha) loja.put(campanha, ATUAL)
    else loja.delete(ATUAL)
    loja.put(perfil, PERFIL)
  })
}

/** Junta o que foi descoberto em dois aparelhos. Nada do que o jogador liberou se perde. */
export function unirPerfis(a: Perfil, b: Perfil): Perfil {
  const recente = b.campanhas > a.campanhas ? b : a
  return {
    ...recente,
    criaturas: unir(a.criaturas, b.criaturas),
    cartas: unir(a.cartas, b.cartas),
    finais: unir(a.finais, b.finais),
    eventos: unir(a.eventos, b.eventos),
    segredos: unir(a.segredos, b.segredos),
    nivelLiberado: Math.max(a.nivelLiberado, b.nivelLiberado) as NivelId,
  }
}
