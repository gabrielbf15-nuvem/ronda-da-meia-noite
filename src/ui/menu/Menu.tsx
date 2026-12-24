import { useEffect, useRef, useState, type ReactNode } from 'react'
import { OLHOS_FOGUEIRA } from '../../arte/cenas'
import type { Carta, Criatura, Nivel, NivelId, Perfil } from '../../engine/tipos'
import { Confirmar, Icone } from '../comum'
import { Baralho } from './Baralho'
import { Bestiario } from './Bestiario'
import { Configuracoes } from './Configuracoes'
import { Niveis } from './Niveis'
import './menu.css'

interface Props {
  temJornada: boolean
  /** Onde a jornada guardada parou, por exemplo "Dia 4, Igreja em ruínas". */
  resumoJornada?: string
  perfil: Perfil
  criaturas: Criatura[]
  cartas: Carta[]
  niveis: Nivel[]
  aoIniciar: (nivel: NivelId) => void
  aoContinuar: () => void
  /** Um toque nos olhos que brilham no escuro da cena. */
  aoTocarOlhos?: () => void
  /** O botão da conta, no canto de cima. */
  conta?: ReactNode
}

/** A cena cobre a janela inteira, centralizada: desfaz essa conta para achar o ponto do desenho. */
function perto(x: number, y: number) {
  const k = Math.max(innerWidth / 1920, innerHeight / 1080)
  return OLHOS_FOGUEIRA.some((o) => Math.hypot(innerWidth / 2 + (o.x - 960) * k - x, innerHeight / 2 + (o.y - 540) * k - y) < Math.max(26, 40 * k))
}

type Aberto = 'apagar' | 'niveis' | 'bestiario' | 'baralho' | 'configuracoes' | null

export function Menu({ temJornada, resumoJornada, perfil, criaturas, cartas, niveis, aoIniciar, aoContinuar, aoTocarOlhos, conta }: Props) {
  const [aberto, setAberto] = useState<Aberto>(null)
  const nav = useRef<HTMLElement>(null)
  const fechar = () => setAberto(null)
  // Com uma noite só liberada não há o que escolher.
  const comecar = () => (perfil.nivelLiberado > 1 ? setAberto('niveis') : aoIniciar(1))

  useEffect(() => {
    if (aberto || !aoTocarOlhos) return
    const tocou = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('button, dialog')) return
      if (perto(e.clientX, e.clientY)) aoTocarOlhos()
    }
    addEventListener('pointerdown', tocou)
    return () => removeEventListener('pointerdown', tocou)
  }, [aberto, aoTocarOlhos])

  // Setas sobem e descem pelas opções, como em qualquer menu de jogo, mesmo sem nada focado.
  useEffect(() => {
    if (aberto) return
    const teclas = (e: KeyboardEvent) => {
      const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (!passo || !nav.current) return
      e.preventDefault()
      const botoes = [...nav.current.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
      const atual = botoes.findIndex((b) => b === document.activeElement)
      const proximo = atual < 0 ? (passo > 0 ? 0 : botoes.length - 1) : (atual + passo + botoes.length) % botoes.length
      botoes[proximo]?.focus()
    }
    addEventListener('keydown', teclas)
    return () => removeEventListener('keydown', teclas)
  }, [aberto])

  // Quem tem jornada guardada quase sempre quer continuar: essa opção vem destacada.
  const opcoes = [
    { nome: 'Iniciar uma ronda', destaque: !temJornada, acao: () => (temJornada ? setAberto('apagar') : comecar()) },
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
      <nav ref={nav} className="menu-opcoes" aria-label="Menu principal">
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
      {conta}
      <p className="menu-lema">De dia, o povo teme a guerra. De noite, teme outra coisa.</p>

      {aberto === 'apagar' && (
        <Confirmar
          titulo="Começar outra ronda?"
          texto="A jornada guardada será apagada. O Bestiário e o Baralho continuam contigo."
          sim="Começar outra"
          nao="Manter a jornada"
          aoSim={comecar}
          aoNao={fechar}
        />
      )}
      {aberto === 'niveis' && <Niveis niveis={niveis} liberado={perfil.nivelLiberado} aoEscolher={aoIniciar} aoFechar={fechar} />}
      {aberto === 'bestiario' && <Bestiario criaturas={criaturas} vistas={perfil.criaturas} aoFechar={fechar} />}
      {aberto === 'baralho' && <Baralho cartas={cartas} vistas={perfil.cartas} segredos={perfil.segredos} aoFechar={fechar} />}
      {aberto === 'configuracoes' && <Configuracoes aoFechar={fechar} />}
    </main>
  )
}
