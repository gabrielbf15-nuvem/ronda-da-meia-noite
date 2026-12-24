import type { AtributoId } from '../../engine/tipos'

const ATRIBUTOS: Record<AtributoId, { nome: string; cor: string }> = {
  vitalidade: { nome: 'Vitalidade', cor: '#c83a26' },
  energia: { nome: 'Energia', cor: '#6fa34e' },
  sanidade: { nome: 'Sanidade', cor: '#5b93c9' },
  coragem: { nome: 'Coragem', cor: '#e2a63c' },
  corrupcao: { nome: 'Corrupção', cor: '#9a5cc4' },
}

/** `rotulo` troca o nome mostrado; vazio esconde o nome (o leitor de tela ainda o lê). */
export function BarraAtributo({ atributo, valor, max = 100, rotulo }: { atributo: AtributoId; valor: number; max?: number; rotulo?: string }) {
  const { nome, cor } = ATRIBUTOS[atributo]
  const numero = Math.round(valor)
  const cheio = max > 0 ? Math.min(100, Math.max(0, (valor / max) * 100)) : 0
  return (
    <div className="atributo" role="meter" aria-label={rotulo || nome} aria-valuemin={0} aria-valuemax={max} aria-valuenow={numero}>
      <span>{rotulo ?? nome}</span>
      <div className="atributo-trilho">
        <div className="atributo-cheio" style={{ width: `${cheio}%`, background: cor }} />
      </div>
      <span className="atributo-numero">{numero}</span>
    </div>
  )
}
