import { useEffect, useRef } from 'react'
import { Botao } from '../comum'

const BASE = import.meta.env.BASE_URL

/** Abertura de uma campanha nova: Tomás olha para o jogador e fala. */
export function FalaDeTomas({ lembranca, aoTerminar, aoVoltar }: { lembranca?: string; aoTerminar: () => void; aoVoltar: () => void }) {
  const botoes = useRef<HTMLDivElement>(null)
  useEffect(() => {
    botoes.current?.querySelector<HTMLButtonElement>('.botao-principal')?.focus()
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoVoltar()
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [aoVoltar])
  return (
    <main className="fala">
      <img className="fala-retrato" src={`${BASE}arte/tomas.webp`} alt="" />
      <div className="fala-texto">
        <h1>Tomás</h1>
        {lembranca && <p>{lembranca}</p>}
        <p>— Puxa um banco, vivente. A noite é comprida...</p>
        <p>E hoje tem coisa andando pelo campo que já devia estar enterrada.</p>
        <div className="fala-botoes" ref={botoes}>
          <Botao tipo="principal" onClick={aoTerminar}>Puxar um banco</Botao>
          <Botao onClick={aoVoltar}>Voltar</Botao>
        </div>
      </div>
    </main>
  )
}
