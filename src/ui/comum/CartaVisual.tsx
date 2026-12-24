import type { Carta, CategoriaCarta, Raridade } from '../../engine/tipos'
import { Icone } from './Icone'

export const NOME_CATEGORIA: Record<CategoriaCarta, string> = {
  narrativa: 'Narrativa',
  combate: 'Combate',
  estrategia: 'Estratégia',
  sobrevivencia: 'Sobrevivência',
  recrutamento: 'Recrutamento',
  sobrenatural: 'Sobrenatural',
  destino: 'Destino',
  equipamento: 'Equipamento',
}
export const NOME_RARIDADE: Record<Raridade, string> = {
  comum: 'Comum',
  incomum: 'Incomum',
  rara: 'Rara',
  epica: 'Épica',
  lendaria: 'Lendária',
  amaldicoada: 'Amaldiçoada',
}

interface Props {
  /** Serve para Carta e para as escolhas de um evento. */
  carta: Pick<Carta, 'nome' | 'categoria' | 'raridade' | 'linhas' | 'icone'>
  onClick?: () => void
  selecionada?: boolean
  desativada?: boolean
  tamanho?: 'normal' | 'pequena'
  /** Linha de destaque no pé: "O Rastreador conhece este rastro". */
  aviso?: string
}

export function CartaVisual({ carta, onClick, selecionada = false, desativada = false, tamanho = 'normal', aviso }: Props) {
  const classe = [
    'carta',
    `carta-${carta.raridade}`,
    tamanho === 'pequena' && 'carta-pequena',
    selecionada && 'carta-selecionada',
  ].filter(Boolean).join(' ')
  // Só elementos de texto corrido aqui dentro: dentro de <button> não cabem listas nem títulos.
  const dentro = (
    <>
      <span className="carta-categoria">
        {NOME_CATEGORIA[carta.categoria]}, {NOME_RARIDADE[carta.raridade].toLowerCase()}
      </span>
      <Icone nome={carta.icone} tamanho={tamanho === 'pequena' ? 7.6 : 11} />
      <span className="carta-nome">{carta.nome}</span>
      <span className="carta-linhas">
        {carta.linhas.map((l) => <span key={l}>{l}</span>)}
      </span>
      {aviso && <span className="carta-aviso">{aviso}</span>}
    </>
  )
  if (!onClick) return <article className={classe}>{dentro}</article>
  return (
    <button type="button" className={classe} onClick={onClick} disabled={desativada} aria-pressed={selecionada}>
      {dentro}
    </button>
  )
}
