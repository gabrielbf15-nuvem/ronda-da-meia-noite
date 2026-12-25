import { useCallback, useEffect, useRef, useState } from 'react'
import type { Flutuante } from '../../arte/luta'
import { som } from '../../arte/som'
import { avancarBatalha, CARTAS, CRIATURAS, DUPLAS, jogarCarta, motivoParaNaoJogar } from '../../engine'
import type { Batalha, Combatente, EventoBatalha } from '../../engine/tipos'
import { Botao, CartaVisual, Confirmar, Icone } from '../comum'
import { Configuracoes } from '../menu/Configuracoes'
import { ATRIBUTOS, usarJogo } from './jogo'

const VELOCIDADES = [1, 2, 4] as const
const CORES = { vitalidade: '#c83a26', energia: '#6fa34e', sanidade: '#5b93c9', coragem: '#e2a63c', corrupcao: '#9a5cc4' }
const NOMES = { vitalidade: 'Vitalidade', energia: 'Energia', sanidade: 'Sanidade', coragem: 'Coragem', corrupcao: 'Corrupção' }
const CURTOS = { vitalidade: 'Vida', energia: 'Ener.', sanidade: 'San.', coragem: 'Cor.', corrupcao: 'Corr.' }
const guardada = () => {
  const v = Number(localStorage.getItem('ronda.velocidade'))
  return VELOCIDADES.find((x) => x === v) ?? 1
}

function tocarEventos(ev: EventoBatalha[]) {
  const t = new Set(ev.map((e) => (e.tipo === 'ataque' && e.aDistancia ? 'tiro' : e.tipo)))
  if (t.has('tiro')) som.tocar('tiro')
  else if (t.has('dano')) som.tocar('golpe')
  if (t.has('queda')) som.tocar('queda')
  if (t.has('cura')) som.tocar('cura')
  if (t.has('medo') || t.has('transformou')) som.tocar('medo')
}

function Linha({ m }: { m: Combatente }) {
  const v = { vitalidade: (m.vida / m.vidaMax) * 100, energia: m.energia, sanidade: m.sanidade, coragem: m.coragem, corrupcao: m.corrupcao }
  return (
    <tr className={m.estado === 'lutando' ? '' : 'fora-de-luta'}>
      <th scope="row">{m.nome}{m.estado !== 'lutando' && <small>{m.estado === 'caido' ? 'Caiu' : 'Fugiu'}</small>}</th>
      {ATRIBUTOS.map((a) => (
        <td key={a}>
          <span className="medidor" role="meter" aria-label={NOMES[a]} aria-valuenow={Math.round(v[a])} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${Math.max(0, Math.min(100, v[a]))}%`, background: CORES[a] }} />
          </span>
        </td>
      ))}
    </tr>
  )
}

export function BatalhaTela() {
  const { c, palco, fazer, sair } = usarJogo()
  const viva = useRef<Batalha>(c.batalha!)
  const [b, setB] = useState<Batalha>(c.batalha!)
  const [vel, setVel] = useState<number>(guardada)
  const [pausada, setPausada] = useState(false)
  const [janela, setJanela] = useState<'ajustes' | 'sair' | null>(null)
  const [subindo, setSubindo] = useState<(Flutuante & { n: number })[]>([])
  const [dito, setDito] = useState<{ titulo?: string; texto: string; n: number } | null>(null)
  const conta = useRef(0)
  const ritmo = useRef({ vel, pausada })
  ritmo.current = { vel, pausada }

  const contar = useCallback((n: Batalha) => {
    const nums = palco?.lutar(n) ?? []
    if (nums.length) setSubindo((s) => [...s.slice(-14), ...nums.map((f) => ({ ...f, n: conta.current++ }))])
    if (!n.eventos.length) return
    tocarEventos(n.eventos)
    for (const e of n.eventos)
      if (e.tipo === 'dupla') setDito({ titulo: e.nome, texto: DUPLAS.find((d) => d.id === e.id)?.descricao ?? '', n: conta.current++ })
      else if (e.tipo === 'destino') setDito({ titulo: CARTAS.find((k) => k.id === e.cartaId)?.nome, texto: e.texto, n: conta.current++ })
  }, [palco])

  useEffect(() => {
    let id = 0, antes = performance.now(), desenho = 0, primeiro = true
    const quadro = (agora: number) => {
      id = requestAnimationFrame(quadro)
      const dt = Math.min(agora - antes, 250)
      antes = agora
      const velha = viva.current
      if (primeiro) {
        primeiro = false
        contar(velha)
      }
      if (ritmo.current.pausada || document.hidden) return
      const nova = avancarBatalha(velha, dt, ritmo.current.vel)
      viva.current = nova
      if (nova.eventos.length || nova.combatentes !== velha.combatentes) contar(nova)
      // a tela em React acompanha a 8 quadros por segundo; o palco, a todos
      if (agora - desenho > 125 || !!nova.escolha !== !!velha.escolha || nova.fim !== velha.fim) {
        desenho = agora
        setB(nova)
      }
    }
    id = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(id)
  }, [contar])

  const jogar = useCallback((cartaId: string | null) => {
    try {
      const n = jogarCarta(viva.current, cartaId)
      viva.current = n
      if (cartaId) som.tocar('carta')
      contar(n)
      setB(n)
    } catch {
      // o prazo acabou entre o toque e a jogada: a luta segue
    }
  }, [contar])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) setPausada((p) => !p)
      if (ritmo.current.pausada) return
      const carta = viva.current.escolha?.cartas[Number(e.key) - 1]
      if (carta && !motivoParaNaoJogar(viva.current, carta)) jogar(carta.id)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [jogar])

  useEffect(() => {
    if (!dito) return
    const t = setTimeout(() => setDito(null), 6000)
    return () => clearTimeout(t)
  }, [dito])

  const fim = b.fim
  useEffect(() => {
    if (fim) som.tocar(fim === 'vitoria' ? 'vitoria' : 'derrota')
  }, [fim])

  const chefe = b.combatentes.find((x) => x.lado === 'inimigo' && x.chefe)
    ?? (b.combatentes.filter((x) => x.lado === 'inimigo').length === 1 ? b.combatentes.find((x) => x.lado === 'inimigo') : undefined)
  const ronda = b.combatentes.filter((x) => x.lado === 'ronda')
  const inimigos = b.combatentes.filter((x) => x.lado === 'inimigo')
  const trocarVel = () => {
    const n = VELOCIDADES[(VELOCIDADES.indexOf(vel as 1) + 1) % VELOCIDADES.length]!
    localStorage.setItem('ronda.velocidade', String(n))
    setVel(n)
  }

  return (
    <main className={`tela batalha ${b.escolha ? 'batalha-lenta' : ''}`}>
      <header className="batalha-topo">
        <div className="batalha-nome">
          <h1>{b.titulo}</h1>
          {chefe ? (
            <>
              <span className="medidor medidor-chefe" role="meter" aria-label={`Vida: ${chefe.nome}`} aria-valuenow={Math.round(chefe.vida)} aria-valuemin={0} aria-valuemax={chefe.vidaMax}>
                <i style={{ width: `${(chefe.vida / chefe.vidaMax) * 100}%` }} />
              </span>
              <p>{CRIATURAS.find((k) => k.id === chefe.criatura)?.mecanica}</p>
            </>
          ) : (
            <p>{inimigos.filter((x) => x.estado === 'lutando').length} de {inimigos.length} inimigos de pé</p>
          )}
        </div>
        <div className="batalha-ritmo">
          <Botao onClick={trocarVel} aria-label={`Velocidade ${vel} vezes. Tocar para mudar`}>{vel}x</Botao>
          <Botao onClick={() => setPausada(!pausada)}>{pausada ? 'Seguir' : 'Pausar'}</Botao>
        </div>
      </header>

      <div className="cobre" aria-hidden="true">
        {subindo.map((f) => (
          <span
            key={f.n}
            className={`numero numero-${f.cor}`}
            style={{ left: `${f.x / 19.2}%`, top: `max(${f.y / 10.8}%, 20rem)` }}
            onAnimationEnd={() => setSubindo((s) => s.filter((x) => x.n !== f.n))}
          >
            {f.texto}
          </span>
        ))}
      </div>

      {dito && <p className="batalha-dito" key={dito.n}>{dito.titulo && <strong>{dito.titulo}</strong>}{dito.texto}</p>}
      {pausada && !fim && (
        <section className="batalha-pausa">
          <h2>Pausado</h2>
          <div>
            <Botao onClick={() => setJanela('sair')}>Voltar ao menu</Botao>
            <Botao onClick={() => setJanela('ajustes')}>Configurações</Botao>
            <Botao tipo="principal" onClick={() => setPausada(false)}>Seguir</Botao>
          </div>
        </section>
      )}
      {janela === 'ajustes' && <Configuracoes aoFechar={() => setJanela(null)} />}
      {janela === 'sair' && (
        <Confirmar
          titulo="Voltar ao menu?"
          texto="A jornada está salva no começo desta batalha. Quando voltares, a luta recomeça."
          sim="Voltar ao menu"
          nao="Ficar"
          aoSim={sair}
          aoNao={() => setJanela(null)}
        />
      )}

      <section className="batalha-baixo">
        <table className="batalha-ronda">
          <thead>
            <tr><td />{ATRIBUTOS.map((a) => <th scope="col" key={a}><abbr title={NOMES[a]}><span>{NOMES[a]}</span><span>{CURTOS[a]}</span></abbr></th>)}</tr>
          </thead>
          <tbody>{ronda.map((m) => <Linha key={m.id} m={m} />)}</tbody>
        </table>
        <div className="mao" role="group" aria-label="Cartas da vez">
          {b.escolha?.cartas.map((carta) => {
            const motivo = motivoParaNaoJogar(b, carta)
            const dupla = motivo ? undefined : b.escolha!.duplas[carta.id]
            return (
              <div className={`mao-carta ${dupla ? 'mao-dupla' : ''}`} key={carta.id}>
                {dupla && <span className="selo-dupla"><Icone nome="linked-rings" tamanho={2.8} /> {dupla}</span>}
                <CartaVisual carta={carta} tamanho="pequena" desativada={!!motivo || pausada} aviso={motivo ?? custo(carta)} onClick={() => jogar(carta.id)} />
              </div>
            )
          })}
        </div>
        <div className="batalha-vez">
          {b.escolha ? (
            <>
              <h2><Icone nome="sands-of-time" tamanho={5} /> O tempo desacelera</h2>
              <span className="medidor"><i style={{ width: `${(b.escolha.restanteMs / b.escolha.totalMs) * 100}%`, background: '#e2b35a' }} /></span>
              <Botao onClick={() => jogar(null)} disabled={pausada}>Guardar as cartas</Botao>
            </>
          ) : (
            !fim && <p>A luta segue. A próxima carta já vem.</p>
          )}
          <span className="chip"><Icone nome="chumbo" tamanho={3.4} /> {b.municao} de munição</span>
        </div>
      </section>

      {fim && (
        <section className="batalha-fim">
          <h2>{fim === 'vitoria' ? 'O campo se cala' : fim === 'fuga' ? 'Deu para escapar' : 'Ninguém ficou de pé'}</h2>
          <Botao tipo="principal" autoFocus onClick={() => fazer({ tipo: 'terminarBatalha', batalha: viva.current })}>Seguir</Botao>
        </section>
      )}
    </main>
  )
}

function custo(carta: { custo?: { energia?: number; municao?: number } }) {
  const p = []
  if (carta.custo?.energia) p.push(`${carta.custo.energia} de energia`)
  if (carta.custo?.municao) p.push(`${carta.custo.municao} de munição`)
  return p.length ? `Custa ${p.join(' e ')}` : undefined
}
