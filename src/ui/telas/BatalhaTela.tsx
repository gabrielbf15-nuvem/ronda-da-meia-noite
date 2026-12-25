import { useCallback, useEffect, useRef, useState } from 'react'
import type { Flutuante } from '../../arte/luta'
import { som } from '../../arte/som'
import { avancarBatalha, CARTAS, CRIATURAS, DUPLAS, jogarCarta, motivoParaNaoJogar } from '../../engine'
import type { Batalha, Combatente, EventoBatalha } from '../../engine/tipos'
import { Botao, CartaVisual, Confirmar, Icone, Painel } from '../comum'
import { Configuracoes } from '../menu/Configuracoes'
import { alerta, aprendendo, ATRIBUTOS, usarJogo } from './jogo'

const VELOCIDADES = [1, 2, 4] as const
const CORES = { vitalidade: '#c83a26', energia: '#6fa34e', sanidade: '#5b93c9', coragem: '#e2a63c', corrupcao: '#9a5cc4' }
const NOMES = { vitalidade: 'Vitalidade', energia: 'Energia', sanidade: 'Sanidade', coragem: 'Coragem', corrupcao: 'Corrupção' }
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

const medidas = (m: Combatente) => ({ vitalidade: (m.vida / m.vidaMax) * 100, energia: m.energia, sanidade: m.sanidade, coragem: m.coragem, corrupcao: m.corrupcao })

function Medidor({ de, valor }: { de: keyof typeof CORES; valor: number }) {
  return (
    <span className="medidor" role="meter" aria-label={NOMES[de]} aria-valuenow={Math.round(valor)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${Math.max(0, Math.min(100, valor))}%`, background: CORES[de] }} />
    </span>
  )
}

/** Na luta, só a vida e o que pede atenção. Os cinco atributos abrem num toque. */
function Resumo({ ronda, aoAbrir }: { ronda: Combatente[]; aoAbrir: () => void }) {
  return (
    <button type="button" className="batalha-resumo" onClick={aoAbrir}>
      {ronda.map((m) => {
        const aviso = m.estado === 'caido' ? 'Caiu' : m.estado === 'fugiu' ? 'Fugiu' : alerta(m)
        return (
          <span key={m.id} className={m.estado === 'lutando' ? '' : 'fora-de-luta'}>
            <strong>{m.nome}</strong>
            {aviso ? <em>{aviso}</em> : null}
            <Medidor de="vitalidade" valor={medidas(m).vitalidade} />
          </span>
        )
      })}
      <small>Ver tudo</small>
    </button>
  )
}

function Atributos({ ronda, aoFechar }: { ronda: Combatente[]; aoFechar: () => void }) {
  return (
    <Painel titulo="Como está cada um" aoFechar={aoFechar}>
      <table className="batalha-ronda">
        <thead>
          <tr><td />{ATRIBUTOS.map((a) => <th scope="col" key={a}>{NOMES[a]}</th>)}</tr>
        </thead>
        <tbody>
          {ronda.map((m) => {
            const v = medidas(m)
            return (
              <tr key={m.id} className={m.estado === 'lutando' ? '' : 'fora-de-luta'}>
                <th scope="row">{m.nome}{m.estado !== 'lutando' && <small>{m.estado === 'caido' ? 'Caiu' : 'Fugiu'}</small>}</th>
                {ATRIBUTOS.map((a) => <td key={a}><Medidor de={a} valor={v[a]} /></td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
    </Painel>
  )
}

export function BatalhaTela() {
  const { c, palco, fazer, sair } = usarJogo()
  const viva = useRef<Batalha>(c.batalha!)
  const [b, setB] = useState<Batalha>(c.batalha!)
  const [vel, setVel] = useState<number>(guardada)
  const [pausada, setPausada] = useState(false)
  const [janela, setJanela] = useState<'ajustes' | 'sair' | 'atributos' | null>(null)
  const [subindo, setSubindo] = useState<(Flutuante & { n: number })[]>([])
  const [dito, setDito] = useState<{ titulo?: string; texto: string; n: number } | null>(null)
  const conta = useRef(0)
  /** A luta também espera enquanto uma janela está aberta. */
  const parada = pausada || janela !== null
  const ritmo = useRef({ vel, parada })
  ritmo.current = { vel, parada }

  const contar = useCallback((n: Batalha) => {
    const nums = (palco?.lutar(n) ?? []).filter((f) => f.texto !== 'Errou')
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
      // com cartas na mão a luta para e espera, sem prazo: o jogador escolhe com calma
      if (ritmo.current.parada || document.hidden || velha.escolha) return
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
      // toque repetido numa carta que já saiu: a luta segue
    }
  }, [contar])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) setPausada((p) => !p)
      if (ritmo.current.parada) return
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
  /** Na primeira luta de todas, a tela ensina a jogar uma carta e mais nada. */
  const primeira = aprendendo(c) && c.batalhas === 0
  const usaMunicao = b.escolha?.cartas.some((k) => k.custo?.municao) || b.municao < 8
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
              {(b.escolhasFeitas < 2 || pausada) && <p>{CRIATURAS.find((k) => k.id === chefe.criatura)?.mecanica}</p>}
            </>
          ) : (
            <p>{inimigos.filter((x) => x.estado === 'lutando').length} de {inimigos.length} inimigos de pé</p>
          )}
        </div>
        <div className="batalha-ritmo">
          {!primeira && <Botao onClick={trocarVel} aria-label={`Velocidade ${vel} vezes. Tocar para mudar`}>{vel}x</Botao>}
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
      {janela === 'atributos' && <Atributos ronda={ronda} aoFechar={() => setJanela(null)} />}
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
        <Resumo ronda={ronda} aoAbrir={() => setJanela('atributos')} />
        <div className="mao" role="group" aria-label="Cartas da vez">
          {b.escolha?.cartas.map((carta) => {
            const motivo = motivoParaNaoJogar(b, carta)
            const dupla = motivo ? undefined : b.escolha!.duplas[carta.id]
            return (
              <div className={`mao-carta ${dupla ? 'mao-dupla' : ''}`} key={carta.id}>
                {dupla && <span className="selo-dupla"><Icone nome="linked-rings" tamanho={2.8} /> {dupla}</span>}
                <CartaVisual carta={carta} tamanho="pequena" desativada={!!motivo || pausada} aviso={motivo ?? (primeira ? undefined : custo(carta))} onClick={() => jogar(carta.id)} />
              </div>
            )
          })}
        </div>
        <div className="batalha-vez">
          {b.escolha ? (
            <>
              {b.escolhasFeitas < 2 && primeira && <p><strong>A luta espera por ti.</strong> Lê com calma e toca numa carta.</p>}
              <Botao onClick={() => jogar(null)} disabled={pausada}>Guardar as cartas</Botao>
            </>
          ) : (
            !fim && primeira && <p>A luta segue. A próxima carta já vem.</p>
          )}
          {usaMunicao && !primeira && <span className="chip"><Icone nome="chumbo" tamanho={3.4} /> {b.municao} de munição</span>}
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
