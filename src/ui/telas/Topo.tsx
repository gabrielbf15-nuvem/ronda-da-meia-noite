import { useState } from 'react'
import { RECURSOS, REGIOES } from '../../engine'
import type { Campanha, RecursoId } from '../../engine/tipos'
import { Botao, Confirmar, Icone } from '../comum'
import { noite, usarJogo } from './jogo'

export function objetivo(c: Campanha): string {
  if (c.percurso.length === 0) return 'Investiga a Estância abandonada'
  if (c.local === 'cerro') return 'Enfrenta o que desperta no Cerro do Jarau'
  const perto = REGIOES.find((r) => r.id === c.local)?.ligacoes ?? []
  return perto.includes('cerro') ? 'Sobe ao Cerro do Jarau' : 'Segue o rastro até o Cerro do Jarau'
}

/** Dia, hora, recursos e saída. Fica em todas as telas calmas. */
export function Topo({ mostrar = ['moedas', 'comida', 'erva', 'municao', 'prata', 'ervasMedicinais'] }: { mostrar?: RecursoId[] }) {
  const { c, sair } = usarJogo()
  const [saindo, setSaindo] = useState(false)
  const n = noite(c.hora)
  return (
    <div className="topo">
      <div className="topo-faixa">
        <span className="chip" title={n ? 'Noite' : 'Dia'}>
          <Icone nome={n ? 'night-sky' : 'sunset'} tamanho={3.4} />
          {n ? 'Noite' : 'Dia'} {c.dia}, {c.hora}h
        </span>
        {mostrar.map((r) => (
          <span className="chip" key={r} title={RECURSOS[r].nome}>
            <Icone nome={r === 'municao' ? 'chumbo' : RECURSOS[r].icone} tamanho={3.2} />
            <span className="so-leitor">{RECURSOS[r].nome}</span> {c.recursos[r]}
          </span>
        ))}
      </div>
      <Botao onClick={() => setSaindo(true)}>Menu</Botao>
      {saindo && (
        <Confirmar
          titulo="Voltar ao menu?"
          texto="A Ronda já está salva. Tu continuas daqui quando quiseres."
          sim="Voltar ao menu"
          nao="Ficar"
          aoSim={sair}
          aoNao={() => setSaindo(false)}
        />
      )}
    </div>
  )
}
