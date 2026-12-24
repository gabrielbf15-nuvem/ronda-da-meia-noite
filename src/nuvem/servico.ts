import type { Banco } from './config'

/** O progresso como fica na nuvem. `revisao` sobe de um em um a cada gravação. */
export interface Registro { revisao: number; campanha: string | null; perfil: string }

export interface Servico {
  ler(codigo: string): Promise<Registro | null>
  /** Grava só se a nuvem ainda estiver em `base`; false quer dizer que outro aparelho gravou antes. */
  gravar(codigo: string, base: number, dados: Omit<Registro, 'revisao'>): Promise<boolean>
  apagar(codigo: string): Promise<void>
}

const MENSAGENS = {
  semRede: 'Sem conexão. Confere a internet e tenta de novo.',
  cheio: 'O limite de uso de hoje acabou. O jogo segue salvo neste aparelho.',
  codigo: 'Este código não está certo. Ele tem 12 letras e números.',
  naoAchei: 'Não achei jornada com este código. Confere se anotaste certo.',
  versao: 'Esta jornada é de uma versão mais nova do jogo. Recarrega a página.',
  outro: 'Algo deu errado. Tenta de novo daqui a pouco.',
}

export class ErroDaNuvem extends Error {
  constructor(readonly motivo: keyof typeof MENSAGENS) {
    super(MENSAGENS[motivo])
  }
}

/** Fala direto com o Firestore por HTTP: são três pedidos, não vale carregar a biblioteca inteira. */
export function servicoFirestore({ origem, documentos }: Banco): Servico {
  const nome = (codigo: string) => `${documentos}/jornadas/${codigo}`
  const pedir = async (caminho: string, opcoes?: RequestInit): Promise<Response> => {
    let r: Response
    try {
      r = await fetch(`${origem}/v1/${caminho}`, opcoes)
    } catch {
      throw new ErroDaNuvem('semRede')
    }
    if (r.status === 429) throw new ErroDaNuvem('cheio')
    if (r.status >= 500) throw new ErroDaNuvem('semRede')
    return r
  }

  return {
    async ler(codigo) {
      const r = await pedir(nome(codigo))
      if (r.status === 404) return null
      if (!r.ok) throw new ErroDaNuvem('outro')
      const { fields: f } = await r.json()
      return { revisao: Number(f.revisao.integerValue), campanha: f.campanha.stringValue ?? null, perfil: f.perfil.stringValue }
    },
    async gravar(codigo, base, { campanha, perfil }) {
      const r = await pedir(`${documentos}:commit`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          writes: [{
            update: {
              name: nome(codigo),
              fields: {
                revisao: { integerValue: base + 1 },
                campanha: campanha === null ? { nullValue: null } : { stringValue: campanha },
                perfil: { stringValue: perfil },
              },
            },
            updateTransforms: [{ fieldPath: 'quando', setToServerValue: 'REQUEST_TIME' }],
          }],
        }),
      })
      if (r.ok) return true
      // As regras só aceitam a revisão seguinte. Se a nuvem andou, a recusa é por isso.
      if (((await this.ler(codigo))?.revisao ?? 0) !== base) return false
      throw new ErroDaNuvem('outro')
    },
    async apagar(codigo) {
      if (!(await pedir(nome(codigo), { method: 'DELETE' })).ok) throw new ErroDaNuvem('outro')
    },
  }
}
