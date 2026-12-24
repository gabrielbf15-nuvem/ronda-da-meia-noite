import { useState } from 'react'
import { som } from '../../arte/som'
import { Botao, CartaVisual, Icone } from '../comum'
import { usarJogo } from './jogo'
import { Topo } from './Topo'

export function Recompensa() {
  const { c, fazer } = usarJogo()
  const r = c.recompensa!
  const [saindo, setSaindo] = useState<string | null>(null)
  const pegar = (id: string) => {
    if (saindo) return
    som.tocar('carta')
    setSaindo(id)
    setTimeout(() => {
      if (!fazer({ tipo: 'escolherCarta', cartaId: id })) setSaindo(null)
    }, 420)
  }
  return (
    <main className="tela recompensa">
      <Topo />
      <section className="recompensa-meio">
        <h1>A Ronda venceu</h1>
        {r.moedas > 0 && <p className="chip"><Icone nome="two-coins" tamanho={3.6} /> {r.moedas} moedas</p>}
        <p>Escolhe uma carta para o baralho.</p>
        <div className="mao" role="group" aria-label="Cartas da recompensa">
          {r.cartas.map((carta) => (
            <div key={carta.id} className={`mao-carta ${saindo ? (saindo === carta.id ? 'mao-escolhida' : 'mao-descartada') : ''}`}>
              <CartaVisual carta={carta} onClick={() => pegar(carta.id)} />
            </div>
          ))}
        </div>
        <Botao onClick={() => fazer({ tipo: 'continuar' })}>Seguir sem carta</Botao>
      </section>
    </main>
  )
}
