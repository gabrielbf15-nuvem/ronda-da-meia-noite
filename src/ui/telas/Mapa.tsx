import { useState } from 'react'
import { destinosPossiveis, REGIOES } from '../../engine'
import type { LocalId, Regiao } from '../../engine/tipos'
import { Botao, Icone } from '../comum'
import { impedimento, noite, usarJogo } from './jogo'
import { imagemArte } from './Retrato'
import { Topo, objetivo } from './Topo'

/** Lugares sobre o pergaminho (0 a 1) e onde o nome cabe sem tapar o desenho, em pontos. */
const PONTOS: Record<LocalId, { u: number; v: number; nome: [number, number] }> = {
  estancia: { u: 0.17, v: 0.72, nome: [0, 42] },
  vila: { u: 0.35, v: 0.66, nome: [44, 40] },
  mata: { u: 0.53, v: 0.83, nome: [0, 42] },
  igreja: { u: 0.51, v: 0.52, nome: [0, 42] },
  cemiterio: { u: 0.74, v: 0.64, nome: [0, 42] },
  acampamentoFarroupilha: { u: 0.26, v: 0.42, nome: [34, 42] },
  campoDeBatalha: { u: 0.45, v: 0.225, nome: [0, 40] },
  passoDoRio: { u: 0.655, v: 0.36, nome: [0, 42] },
  cerro: { u: 0.87, v: 0.33, nome: [0, 42] },
}

/** Mesma perspectiva com que o mapa foi desenhado sobre a mesa. */
function projetar(u: number, v: number) {
  const w0 = 1070, w1 = 1480
  const w = 1 / ((1 / w0) * (1 - v) + (1 / w1) * v), t = (w - w0) / (w1 - w0)
  return { x: 770 + (u - 0.5) * w, y: 120 + (1035 - 120) * t }
}
const no = (id: LocalId) => projetar(PONTOS[id].u, PONTOS[id].v)

function caminho(a: LocalId, b: LocalId) {
  const A = PONTOS[a], B = PONTOS[b]
  const m = { u: (A.u + B.u) / 2 + (B.v - A.v) * 0.09, v: (A.v + B.v) / 2 - (B.u - A.u) * 0.16 }
  const [p, q, r] = [no(a), projetar(m.u, m.v), no(b)]
  return `M${p.x} ${p.y}Q${q.x} ${q.y} ${r.x} ${r.y}`
}

const PERIGO = ['', 'Perigo baixo', 'Perigo moderado', 'Perigo alto', 'Perigo muito alto', 'Perigo mortal']

export function Mapa() {
  const { c, fazer } = usarJogo()
  const aqui = REGIOES.find((r) => r.id === c.local)!
  const abertos = destinosPossiveis(c)
  const inicio = c.percurso.length === 0
  const [alvo, setAlvo] = useState<LocalId | null>(abertos[0] ?? null)
  const r = REGIOES.find((x) => x.id === alvo) as Regiao | undefined
  const passado = new Set(c.percurso)
  const peca = inicio ? { x: no('estancia').x - 70, y: no('estancia').y + 150 } : no(c.local)
  const motivo = r && impedimento(c, { tipo: 'viajar', regiaoId: r.id })
  const chegada = r ? (c.hora + Math.max(2, r.horasDeViagem - c.melhorias.curral)) % 24 : 0
  return (
    <main className="tela mapa">
      <div className="mapa-folha">
        <svg viewBox="0 0 1920 1080" aria-hidden="true">
          {REGIOES.flatMap((a) => a.ligacoes.map((b) => {
            const andou = c.percurso.some((x, i) => x === a.id && c.percurso[i + 1] === b)
            const livre = !inicio && a.id === c.local
            return <path key={a.id + b} d={caminho(a.id, b)} className={`trilha ${andou ? 'trilha-feita' : livre ? 'trilha-livre' : ''}`} />
          }))}
        </svg>
        {REGIOES.map((p) => {
          const { x, y } = no(p.id)
          const perto = abertos.includes(p.id), eu = !inicio && p.id === c.local
          const [nx, ny] = PONTOS[p.id].nome
          return (
            <button
              type="button"
              key={p.id}
              className={`ponto ${p.id === 'cerro' ? 'ponto-rumo' : ''} ${eu ? 'ponto-aqui' : perto ? 'ponto-perto' : passado.has(p.id) ? 'ponto-feito' : ''} ${alvo === p.id ? 'ponto-alvo' : ''}`}
              style={{ left: `${x / 19.2}%`, top: `${y / 10.8}%`, ['--nx' as string]: nx / 10, ['--ny' as string]: ny / 10 }}
              onClick={() => perto && setAlvo(p.id)}
              disabled={!perto}
              aria-label={`${p.nome}${eu ? ', a Ronda está aqui' : perto ? '' : ', fora do alcance'}`}
            >
              <i />
              <span>{p.nome}</span>
            </button>
          )
        })}
        <img className="peca-ronda" src={imagemArte('peca-ronda')} alt="" style={{ left: `${(peca.x - 62) / 19.2}%`, top: `${(peca.y + 14) / 10.8}%` }} />
      </div>
      <Topo hora />
      <aside className="mapa-lado">
        {r ? (
          <div className="ficha-destino">
            <small>Próximo destino</small>
            <h1>{r.nome}</h1>
            <Icone nome={r.icone} tamanho={13} />
            <p>{r.chamada}</p>
            <ul>
              <li><Icone nome={noite(c, chegada) ? 'night-sky' : 'sunset'} tamanho={3.4} />{noite(c, chegada) ? 'Chega de noite' : 'Chega de dia'}, às {chegada}h</li>
              <li><Icone nome="daemon-skull" tamanho={3.4} />{PERIGO[r.perigo]}</li>
            </ul>
            <Botao tipo="principal" disabled={!!motivo} onClick={() => fazer({ tipo: 'viajar', regiaoId: r.id })}>Viajar</Botao>
            {motivo && <p className="motivo">{motivo}</p>}
          </div>
        ) : (
          <div className="ficha-destino"><h1>{aqui.nome}</h1><p>Daqui não há mais estrada. {objetivo(c)}.</p></div>
        )}
        <Botao onClick={() => fazer({ tipo: 'fecharMapa' })}>Voltar ao fogo</Botao>
      </aside>
    </main>
  )
}
