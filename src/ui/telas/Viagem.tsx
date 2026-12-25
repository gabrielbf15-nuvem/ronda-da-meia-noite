import { useEffect } from 'react'
import { REGIOES } from '../../engine'
import type { LocalId } from '../../engine/tipos'
import { Botao, usarConfiguracoes } from '../comum'
import { noite, usarJogo } from './jogo'

export function Viagem({ destino, aoChegar }: { destino: LocalId; aoChegar: () => void }) {
  const { c } = usarJogo()
  const { reduzirMovimento } = usarConfiguracoes()
  const r = REGIOES.find((x) => x.id === destino)!
  useEffect(() => {
    const t = setTimeout(aoChegar, reduzirMovimento ? 2000 : 6500)
    return () => clearTimeout(t)
  }, [aoChegar, reduzirMovimento])
  return (
    <main className="tela viagem">
      <div>
        <h1>{r.nome}</h1>
        <p>{noite(c) ? 'A Ronda cruza o pampa no escuro.' : c.hora < 15 ? 'A Ronda cruza o pampa, coxilha por coxilha.' : 'A Ronda cruza o pampa antes que a noite feche.'} {Math.max(2, r.horasDeViagem - c.melhorias.curral)} horas de estrada.</p>
      </div>
      <Botao onClick={aoChegar}>Pular</Botao>
    </main>
  )
}
