import { useEffect, useRef } from 'react'
import { Botao } from './Botao'

const BASE = import.meta.env.BASE_URL

interface Props {
  quem: string
  /** Nome do arquivo em public/arte, sem a extensão. */
  retrato: string
  falas: string[]
  botao: string
  aoTerminar: () => void
  /** Sem ele, não há como voltar atrás. */
  aoVoltar?: () => void
}

/** Alguém olha para o jogador e fala, com o retrato grande e a cena escurecida atrás. */
export function Fala({ quem, retrato, falas, botao, aoTerminar, aoVoltar }: Props) {
  const botoes = useRef<HTMLDivElement>(null)
  useEffect(() => botoes.current?.querySelector('button')?.focus(), [])
  useEffect(() => {
    if (!aoVoltar) return
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoVoltar()
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [aoVoltar])
  return (
    <main className="fala">
      <img className="fala-retrato" src={`${BASE}arte/${retrato}.webp`} alt="" />
      <div className="fala-texto">
        <h1>{quem}</h1>
        {falas.map((f) => <p key={f}>{f}</p>)}
        <div className="fala-botoes" ref={botoes}>
          <Botao tipo="principal" onClick={aoTerminar}>{botao}</Botao>
          {aoVoltar && <Botao onClick={aoVoltar}>Voltar</Botao>}
        </div>
      </div>
    </main>
  )
}
