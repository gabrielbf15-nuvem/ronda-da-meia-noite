import { useRef, useState, type KeyboardEvent } from 'react'
import type { Carta, Criatura, Perfil } from '../../engine/tipos'
import { Confirmar, Icone } from '../comum'
import { Baralho } from './Baralho'
import { Bestiario } from './Bestiario'
import { Configuracoes } from './Configuracoes'
import { FalaDeTomas } from './FalaDeTomas'
import './menu.css'

interface Props {
  temJornada: boolean
  /** Onde a jornada guardada parou, por exemplo "Dia 4, Igreja em ruínas". */
  resumoJornada?: string
  perfil: Perfil
  criaturas: Criatura[]
  cartas: Carta[]
  /** O que Tomás diz da campanha anterior, antes da fala de abertura. */
  lembranca?: string
  aoIniciar: () => void
  aoContinuar: () => void
}

type Aberto = 'apagar' | 'tomas' | 'bestiario' | 'baralho' | 'configuracoes' | null

export function Menu({ temJornada, resumoJornada, perfil, criaturas, cartas, lembranca, aoIniciar, aoContinuar }: Props) {
  const [aberto, setAberto] = useState<Aberto>(null)
  const nav = useRef<HTMLElement>(null)
  const fechar = () => setAberto(null)

  // Setas sobem e descem pelas opções, como em qualquer menu de jogo.
  const teclas = (e: KeyboardEvent) => {
    const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (!passo || !nav.current) return
    e.preventDefault()
    const botoes = [...nav.current.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
    const atual = botoes.findIndex((b) => b === document.activeElement)
    const proximo = atual < 0 ? 0 : (atual + passo + botoes.length) % botoes.length
    botoes[proximo]?.focus()
  }

  if (aberto === 'tomas') return <FalaDeTomas lembranca={lembranca} aoTerminar={aoIniciar} aoVoltar={fechar} />

  // Quem tem jornada guardada quase sempre quer continuar: essa opção vem destacada.
  const opcoes = [
    { nome: 'Iniciar uma ronda', destaque: !temJornada, acao: () => setAberto(temJornada ? 'apagar' : 'tomas') },
    { nome: 'Continuar jornada', destaque: temJornada, acao: aoContinuar, parado: !temJornada, detalhe: temJornada ? resumoJornada : undefined },
    { nome: 'Bestiário', acao: () => setAberto('bestiario') },
    { nome: 'Baralho', acao: () => setAberto('baralho') },
    { nome: 'Configurações', acao: () => setAberto('configuracoes') },
  ]

  return (
    <main className="menu">
      <header className="menu-titulo">
        <h1>Ronda da <span>Meia-Noite</span></h1>
        <p>Caçadores em Segredo</p>
      </header>
      <nav ref={nav} className="menu-opcoes" aria-label="Menu principal" onKeyDown={teclas}>
        {opcoes.map((o) => (
          <button
            key={o.nome}
            type="button"
            className={`menu-opcao controle${o.destaque ? ' menu-opcao-destaque' : ''}`}
            onClick={o.acao}
            disabled={o.parado}
          >
            {o.destaque && <Icone nome="campfire" tamanho={4} />}
            <span>{o.nome}</span>
            {o.detalhe && <small>{o.detalhe}</small>}
          </button>
        ))}
      </nav>
      <p className="menu-lema">De dia, o povo teme a guerra. De noite, teme outra coisa.</p>

      {aberto === 'apagar' && (
        <Confirmar
          titulo="Começar outra ronda?"
          texto="A jornada guardada será apagada. O Bestiário e o Baralho continuam contigo."
          sim="Começar outra"
          nao="Manter a jornada"
          aoSim={() => setAberto('tomas')}
          aoNao={fechar}
        />
      )}
      {aberto === 'bestiario' && <Bestiario criaturas={criaturas} vistas={perfil.criaturas} aoFechar={fechar} />}
      {aberto === 'baralho' && <Baralho cartas={cartas} vistas={perfil.cartas} aoFechar={fechar} />}
      {aberto === 'configuracoes' && <Configuracoes aoFechar={fechar} />}
    </main>
  )
}
