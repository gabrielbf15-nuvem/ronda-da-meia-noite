import { useState } from 'react'
import { RECURSOS, REGIOES } from '../../engine'
import type { Campanha, RecursoId } from '../../engine/tipos'
import { Botao, Confirmar, Icone, Painel } from '../comum'
import { ativos, noite, usarJogo } from './jogo'

export function objetivo(c: Campanha): string {
  if (c.percurso.length === 0) return 'Investiga a Estância abandonada'
  if (c.local === 'cerro') return 'Enfrenta o que desperta no Cerro do Jarau'
  const perto = REGIOES.find((r) => r.id === c.local)?.ligacoes ?? []
  return perto.includes('cerro') ? 'Sobe ao Cerro do Jarau' : 'Segue o rastro até o Cerro do Jarau'
}

const SERVE: Record<RecursoId, string> = {
  moedas: 'Para comprar e chamar gente',
  comida: 'Cada um come ao viajar e ao descansar',
  erva: 'Para a roda de mate',
  municao: 'Para as armas de fogo e as armadilhas',
  prata: 'Para rezar no altar',
  ervasMedicinais: 'Servem em alguns encontros',
}
const iconeDe = (r: RecursoId) => (r === 'municao' ? 'chumbo' : RECURSOS[r].icone)

/** Tudo o que a Ronda carrega, só quando o jogador pede. */
function Bolsa({ aoFechar }: { aoFechar: () => void }) {
  const { c } = usarJogo()
  return (
    <Painel titulo="Bolsa" aoFechar={aoFechar}>
      <ul className="lista bolsa">
        {(Object.keys(RECURSOS) as RecursoId[]).map((r) => (
          <li key={r}>
            <Icone nome={iconeDe(r)} tamanho={5} />
            <span><strong>{RECURSOS[r].nome}</strong>{SERVE[r]}</span>
            <b>{c.recursos[r]}</b>
          </li>
        ))}
      </ul>
    </Painel>
  )
}

/** Saída e bolsa. A hora só aparece onde pesa; um recurso, só quando está acabando. */
export function Topo({ hora = false, bolsa = true }: { hora?: boolean; bolsa?: boolean }) {
  const { c, sair } = usarJogo()
  const [aberta, setAberta] = useState<'bolsa' | 'sair' | null>(null)
  const n = noite(c)
  const acabando = hora ? ([['comida', ativos(c).length * 2], ['municao', 8]] as const).filter(([r, minimo]) => c.recursos[r] < minimo) : []
  return (
    <div className="topo">
      {hora && (
        <div className="topo-faixa">
          {acabando.map(([r]) => (
            <span className="chip chip-pouco" key={r}><Icone nome={iconeDe(r)} tamanho={3.2} /> Pouca {RECURSOS[r].nome.toLowerCase()}</span>
          ))}
          <span className="chip"><Icone nome={n ? 'night-sky' : 'sunset'} tamanho={3.4} />{n ? 'Noite' : 'Dia'} {c.dia}, {c.hora}h</span>
        </div>
      )}
      {bolsa && <Botao icone="knapsack" onClick={() => setAberta('bolsa')}>Bolsa</Botao>}
      <Botao onClick={() => setAberta('sair')}>Menu</Botao>
      {aberta === 'bolsa' && <Bolsa aoFechar={() => setAberta(null)} />}
      {aberta === 'sair' && (
        <Confirmar
          titulo="Voltar ao menu?"
          texto="A jornada já está salva. Tu continuas daqui quando quiseres."
          sim="Voltar ao menu"
          nao="Ficar"
          aoSim={sair}
          aoNao={() => setAberta(null)}
        />
      )}
    </div>
  )
}
