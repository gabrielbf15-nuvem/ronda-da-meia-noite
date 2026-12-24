import { useState } from 'react'
import type { Nivel, NivelId } from '../../engine/tipos'
import { Botao, Painel } from '../comum'

export function Niveis({ niveis, liberado, aoEscolher, aoFechar }: { niveis: Nivel[]; liberado: NivelId; aoEscolher: (n: NivelId) => void; aoFechar: () => void }) {
  const [escolhido, setEscolhido] = useState<NivelId>(liberado)
  return (
    <Painel titulo="Que noite vais enfrentar?" aoFechar={aoFechar}>
      <div className="niveis">
        <div className="niveis-lista" role="radiogroup" aria-label="Noite">
          {niveis.map((n) => (
            <label key={n.id} className="nivel">
              <input className="controle" type="radio" name="nivel" checked={n.id === escolhido} disabled={n.id > liberado} onChange={() => setEscolhido(n.id)} />
              <span className="nivel-nome">{n.nome}</span>
              <span className="nivel-regra">
                {n.id > liberado ? `Termina "${niveis.find((x) => x.id === n.id - 1)?.nome}" sem derrota para liberar.` : n.regra}
              </span>
            </label>
          ))}
        </div>
        <div className="niveis-pe">
          <p>As regras das noites se somam, menos o começo leve, que é só da primeira.</p>
          <Botao tipo="principal" icone="campfire" onClick={() => aoEscolher(escolhido)}>Começar a ronda</Botao>
        </div>
      </div>
    </Painel>
  )
}
