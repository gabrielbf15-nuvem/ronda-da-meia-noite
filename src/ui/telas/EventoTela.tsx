import { useEffect, useRef, useState } from 'react'
import { som } from '../../arte/som'
import { PERSONAGENS } from '../../engine'
import type { Evento, Integrante } from '../../engine/tipos'
import { Botao, CartaVisual } from '../comum'
import { ativos, usarJogo } from './jogo'
import { imagemArte, Retrato, retratoPintado } from './Retrato'
import { Topo } from './Topo'

/** O sargento dos lanceiros não é da Ronda: o rosto dele é só daqui. */
const DAMIAO: Pick<Integrante, 'classe' | 'aparencia'> = {
  classe: 'lanceiro',
  aparencia: { corpo: 'homem', cabelo: 'curto', barba: 'cheia', cobertura: 'chapeu', pele: 5, corCabelo: 0, roupa: 3 },
}

function Falante({ quem, retrato }: { quem: string; retrato?: string }) {
  const { c } = usarJogo()
  if (retratoPintado(retrato)) return <Retrato id={retrato} classe="lanceiro" className="falante" />
  if (/tom[aá]s/i.test(quem)) return retratoPintado('tomas') ? <Retrato id="tomas" classe="lanceiro" className="falante" /> : <img className="falante" src={imagemArte('tomas')} alt="" />
  if (/dami[aã]o/i.test(quem)) return <Retrato id="damiao" de={DAMIAO} classe="lanceiro" className="falante" />
  const i = ativos(c).find((x) => x.nome === quem || x.id === quem)
  const p = PERSONAGENS.find((x) => x.nome === quem || x.id === quem)
  const classe = i?.classe ?? p?.classe
  return classe ? <Retrato id={i?.id ?? p?.id} de={i} classe={classe} className="falante" /> : null
}

/** Só o que foge do caminho principal leva rótulo. */
const ROTULO: Partial<Record<Evento['tipo'], string>> = { secundaria: 'Missão secundária', historia: 'História de companheiro' }

/** Primeiro a história, sozinha na tela. As cartas só chegam quando o jogador termina de ler. */
export function EventoTela() {
  const { c, fazer } = usarJogo()
  const e = c.evento!
  const [lendo, setLendo] = useState(true)
  const [saindo, setSaindo] = useState<string | null>(null)
  /** Hora em que as cartas chegaram: um toque duplo no texto não escolhe carta sem querer. */
  const chegaram = useRef(0)
  const mostrarCartas = () => {
    chegaram.current = performance.now()
    setLendo(false)
  }
  const escolher = (id: string) => {
    if (saindo || lendo || performance.now() - chegaram.current < 400) return
    som.tocar('carta')
    setSaindo(id)
    setTimeout(() => {
      if (!fazer({ tipo: 'escolherCarta', cartaId: id })) setSaindo(null)
    }, 420)
  }
  useEffect(() => {
    const tecla = (k: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      const carta = e.escolhas[Number(k.key) - 1]
      if (carta && !carta.bloqueada) escolher(carta.id)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })
  const rotulo = ROTULO[e.tipo] && <small className="evento-rotulo">{ROTULO[e.tipo]}</small>
  if (lendo) {
    return (
      <main className="tela evento evento-lendo">
        <Topo bolsa={false} />
        <section className="evento-historia" onClick={mostrarCartas}>
          <div className="evento-texto">
            {rotulo}
            <h1>{e.titulo}</h1>
            <p>{e.texto}</p>
          </div>
          <div className="evento-pe">
            {e.fala ? (
              <div className="conversa">
                <Falante quem={e.fala.quem} retrato={e.fala.retrato} />
                <div>
                  <strong>{e.fala.quem}</strong>
                  <p>{e.fala.texto}</p>
                </div>
              </div>
            ) : <span />}
            <Botao tipo="principal" autoFocus>O que fazer?</Botao>
          </div>
        </section>
      </main>
    )
  }
  return (
    <main className="tela evento evento-escolha">
      <Topo />
      <section className="evento-texto">
        {rotulo}
        <h1>{e.titulo}</h1>
        <p>{e.texto}</p>
      </section>
      <div className="mao" role="group" aria-label="Escolhe uma carta">
        {e.escolhas.map((carta) => (
          <div key={carta.id} className={`mao-carta ${saindo ? (saindo === carta.id ? 'mao-escolhida' : 'mao-descartada') : ''}`}>
            <CartaVisual carta={carta} desativada={!!carta.bloqueada} aviso={carta.bloqueada ?? ([carta.ajuda, carta.desagrada].filter(Boolean).join('. ') || undefined)} onClick={() => escolher(carta.id)} />
          </div>
        ))}
      </div>
      <Botao className="evento-reler" onClick={() => setLendo(true)}>Reler a história</Botao>
    </main>
  )
}

export function ConsequenciaTela() {
  const { c, fazer } = usarJogo()
  const q = c.consequencia!
  return (
    <main className="tela consequencia">
      <Topo bolsa={false} />
      <section className="folha">
        <h1>{q.titulo}</h1>
        <p>{q.texto}</p>
        {q.motivo && <p className="porque">{q.motivo}</p>}
        {q.mudancas.length > 0 && (
          <ul className="mudancas">
            {q.mudancas.map((m) => <li key={m.texto} className={m.bom ? 'bom' : 'ruim'}>{m.texto}</li>)}
          </ul>
        )}
        <Botao tipo="principal" autoFocus onClick={() => fazer({ tipo: 'continuar' })}>Seguir</Botao>
      </section>
    </main>
  )
}
