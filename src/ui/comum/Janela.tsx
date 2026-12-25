import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Botao } from './Botao'

/** <dialog> do navegador: prende o foco, fecha com Esc e devolve o foco a quem abriu. */
function Janela({ classe, aoFechar, idTitulo, children }: { classe: string; aoFechar: () => void; idTitulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const janela = ref.current
    const antes = document.activeElement
    if (janela && !janela.open) janela.showModal()
    return () => {
      janela?.close()
      if (antes instanceof HTMLElement) antes.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={`janela ${classe}`}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault()
        aoFechar()
      }}
    >
      {children}
    </dialog>
  )
}

/** `meio` fica no cabeçalho, entre o título e o botão de voltar: abas, moedas. */
export function Painel({ titulo, aoFechar, meio, children }: { titulo: string; aoFechar: () => void; meio?: ReactNode; children: ReactNode }) {
  const id = useId()
  return (
    <Janela classe="painel" aoFechar={aoFechar} idTitulo={id}>
      <div className="painel-dentro">
        <header className="painel-topo">
          <h2 id={id}>{titulo}</h2>
          {meio && <div className="painel-meio">{meio}</div>}
          <Botao onClick={aoFechar}>Voltar</Botao>
        </header>
        <div className="painel-corpo">{children}</div>
      </div>
    </Janela>
  )
}

interface PropsConfirmar {
  titulo: string
  texto: string
  sim?: string
  nao?: string
  aoSim: () => void
  aoNao: () => void
}

export function Confirmar({ titulo, texto, sim = 'Sim', nao = 'Não', aoSim, aoNao }: PropsConfirmar) {
  const id = useId()
  return (
    <Janela classe="confirmar" aoFechar={aoNao} idTitulo={id}>
      <div className="confirmar-dentro">
        <h2 id={id}>{titulo}</h2>
        <p>{texto}</p>
        <div className="confirmar-botoes">
          <Botao onClick={aoNao}>{nao}</Botao>
          <Botao tipo="principal" onClick={aoSim}>{sim}</Botao>
        </div>
      </div>
    </Janela>
  )
}
