import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  APARENCIA_INICIAL, BARBAS, CABELOS, CLASSES_INICIAIS, coberturasDe, CORPOS, NOME_MAXIMO,
  limparNome, nomeDaClasse, problemaDoPersonagem, sortearAparencia, sortearNome,
  type Aparencia, type ClasseInicial, type NovoPersonagem,
} from '../../engine/protagonista'
import type { Classe } from '../../engine/tipos'
import { Botao, Icone } from '../comum'
import { CORES_CABELO, PELES, ROUPAS, desenharPersonagem, type Figura as FiguraPronta } from './figura'
import { pintarPersonagem } from './pintado'
import './criacao.css'

interface Props {
  /** O catálogo CLASSES do motor. Só as seis originais aparecem. */
  classes: readonly Classe[]
  aoConfirmar: (personagem: NovoPersonagem) => void
  aoVoltar: () => void
}

/** As frases do vídeo de apresentação. */
const LEMAS: Record<ClasseInicial, string> = {
  lanceiro: 'Fere mais fundo',
  benzedeira: 'Benze e cura',
  payador: 'Canta contra o medo',
  rastreador: 'Lê o rastro do bicho',
  domador: 'Acalma a fera',
  missioneiro: 'Reza contra o assombro',
}

/** Onde cada classe fica em volta do fogo, em pontos do desenho de 1920 por 1080. */
const LUGARES: Record<ClasseInicial, { x: number; y: number }> = {
  lanceiro: { x: 190, y: 900 },
  benzedeira: { x: 440, y: 878 },
  payador: { x: 690, y: 862 },
  rastreador: { x: 1220, y: 862 },
  domador: { x: 1505, y: 878 },
  missioneiro: { x: 1730, y: 900 },
}
const FOGO_X = 960

const NOMES = {
  corpo: { homem: 'Homem', mulher: 'Mulher' },
  cabelo: { curto: 'Curto', longo: 'Longo', tranca: 'Trança', raspado: 'Raspado' },
  barba: { nenhuma: 'Sem barba', bigode: 'Bigode', cheia: 'Cheia' },
  cobertura: { chapeu: 'Chapéu', vincha: 'Vincha', xale: 'Xale', nada: 'Nada' },
} as const

const alcanceEscrito = (a: number) => (a < 0.2 ? 'de perto' : a < 0.5 ? 'a meia distância' : 'de longe')

/** Quanto o lugar pode ficar vazio esperando a pintura, em milissegundos. */
const ESPERA = 400

function Figura({ classe, aparencia, escala }: { classe: ClasseInicial; aparencia: Aparencia; escala: number }) {
  const lugar = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    let atual = true
    const mostrar = (f: FiguraPronta) => {
      f.canvas.style.width = `calc(${f.w / f.escala} * var(--tam))`
      f.canvas.style.marginLeft = `calc(${(-f.w * f.pe) / f.escala} * var(--tam))`
      lugar.current?.replaceChildren(f.canvas)
    }
    const desenhar = () => mostrar(desenharPersonagem(classe, aparencia, { pose: 'repouso', luz: 'clara', escala }))
    // a figura anterior fica até a pintura chegar; o desenho só entra se ela demorar ou não existir
    const demora = setTimeout(() => { if (!lugar.current?.firstChild) desenhar() }, ESPERA)
    void pintarPersonagem(classe, aparencia).then((f) => {
      if (!atual) return
      clearTimeout(demora)
      if (f) mostrar(f)
      else desenhar()
    })
    return () => {
      atual = false
      clearTimeout(demora)
    }
  }, [classe, aparencia, escala])
  return <span ref={lugar} className="cp-figura" aria-hidden="true" />
}

const em = (x: number, y: number) => ({ '--x': x, '--y': y }) as CSSProperties

export function CriarPersonagem({ classes, aoConfirmar, aoVoltar }: Props) {
  const [etapa, setEtapa] = useState<'classe' | 'aparencia'>('classe')
  const [classe, setClasse] = useState<ClasseInicial>('lanceiro')
  const [aparencias, setAparencias] = useState(APARENCIA_INICIAL)
  const [nome, setNome] = useState('')
  /** O último nome que veio do sorteio. Se ainda for o atual, acompanha a troca de corpo. */
  const [sorteado, setSorteado] = useState('')
  const aparencia = aparencias[classe]
  const sortear = (corpo: Aparencia['corpo']) => {
    const novo = sortearNome(corpo, nome)
    setNome(novo)
    setSorteado(novo)
  }
  const titulo = useRef<HTMLHeadingElement>(null)
  const primeira = useRef(true)

  // Ao trocar de etapa, o leitor de tela e o teclado recomeçam do título.
  useEffect(() => {
    if (primeira.current) primeira.current = false
    else titulo.current?.focus({ preventScroll: true })
  }, [etapa])

  return (
    <main className={`cp cp-etapa-${etapa}`}>
      {etapa === 'classe' ? (
        <EscolherClasse
          classes={classes}
          classe={classe}
          aparencias={aparencias}
          titulo={titulo}
          aoEscolher={setClasse}
          aoSeguir={() => setEtapa('aparencia')}
          aoVoltar={aoVoltar}
        />
      ) : (
        <>
          <div className="cp-lugar cp-escolhido" style={em(500, 965)}>
            <Figura classe={classe} aparencia={aparencia} escala={4} />
          </div>
          <Montar
            classe={classe}
            aparencia={aparencia}
            nome={nome}
            titulo={titulo}
            aoNomear={setNome}
            aoSortear={() => sortear(aparencia.corpo)}
            aoMudar={(parte) => {
              if (parte.corpo && parte.corpo !== aparencia.corpo && nome && nome === sorteado) sortear(parte.corpo)
              setAparencias((a) => ({ ...a, [classe]: { ...a[classe], ...parte } }))
            }}
            aoVoltar={() => setEtapa('classe')}
            aoConfirmar={() => aoConfirmar({ nome: nome.trim(), classe, aparencia })}
          />
        </>
      )}
    </main>
  )
}

function EscolherClasse({ classes, classe, aparencias, titulo, aoEscolher, aoSeguir, aoVoltar }: {
  classes: readonly Classe[]
  classe: ClasseInicial
  aparencias: Record<ClasseInicial, Aparencia>
  titulo: React.RefObject<HTMLHeadingElement | null>
  aoEscolher: (c: ClasseInicial) => void
  aoSeguir: () => void
  aoVoltar: () => void
}) {
  const grupo = useId()
  const dados = classes.find((c) => c.id === classe)
  const nome = (c: ClasseInicial) => nomeDaClasse(c, aparencias[c].corpo)
  return (
    <>
      <header className="cp-topo">
        <h1 ref={titulo} tabIndex={-1}>Quem tu vais ser?</h1>
        <div className="cp-dados" aria-live="polite">
          <p className="cp-classe">{nome(classe)}</p>
          <p className="cp-lema">{LEMAS[classe]}</p>
          {dados && (
            <>
              <p className="cp-habilidade">
                <Icone nome={dados.icone} tamanho={3.4} />
                <span><strong>{dados.habilidade.nome}.</strong> {dados.habilidade.descricao}.</span>
              </p>
              <p className="cp-numeros">
                <span>{dados.especialidade}</span>
                <span>Vida {dados.vitalidade}</span>
                <span>Luta {alcanceEscrito(dados.alcance)}</span>
              </p>
            </>
          )}
        </div>
      </header>

      <fieldset className="cp-roda">
        <legend className="cp-oculto">Classe</legend>
        {CLASSES_INICIAIS.map((c) => {
          const { x, y } = LUGARES[c]
          return (
            <label key={c} className={`cp-lugar cp-opcao ${x > FOGO_X ? 'cp-virada' : ''}`} style={em(x, y)}>
              <input type="radio" name={grupo} className="cp-oculto" checked={c === classe} onChange={() => aoEscolher(c)} />
              <Figura classe={c} aparencia={aparencias[c]} escala={3.1} />
              <span className="cp-nome">{nome(c)}</span>
            </label>
          )
        })}
      </fieldset>

      <footer className="cp-pe">
        <Botao onClick={aoVoltar}>Voltar</Botao>
        <Botao tipo="principal" onClick={aoSeguir}>Escolher {nome(classe)}</Botao>
      </footer>
    </>
  )
}

function Montar({ classe, aparencia, nome, titulo, aoNomear, aoSortear, aoMudar, aoVoltar, aoConfirmar }: {
  classe: ClasseInicial
  aparencia: Aparencia
  nome: string
  titulo: React.RefObject<HTMLHeadingElement | null>
  aoNomear: (n: string) => void
  aoSortear: () => void
  aoMudar: (parte: Partial<Aparencia>) => void
  aoVoltar: () => void
  aoConfirmar: () => void
}) {
  const [erro, setErro] = useState<string | null>(null)
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  const lista = useRef<HTMLDivElement>(null)
  const [temMais, setTemMais] = useState(false)
  useEffect(() => {
    const el = lista.current!
    const ver = () => setTemMais(el.scrollHeight - el.clientHeight - el.scrollTop > 8)
    const olho = new ResizeObserver(ver)
    olho.observe(el)
    for (const filho of el.children) olho.observe(filho)
    el.addEventListener('scroll', ver, { passive: true })
    return () => {
      olho.disconnect()
      el.removeEventListener('scroll', ver)
    }
  }, [aparencia.corpo])
  const nomear = (n: string) => {
    aoNomear(n)
    setErro(null)
  }
  const confirmar = () => {
    const problema = problemaDoPersonagem({ nome, classe, aparencia })
    if (!problema) return aoConfirmar()
    setErro(problema)
    campo.current?.focus()
  }
  return (
    <form
      className="cp-ficha"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        confirmar()
      }}
    >
      <h1 ref={titulo} tabIndex={-1}>{nomeDaClasse(classe, aparencia.corpo)}</h1>
      <div ref={lista} className={`cp-corpo ${temMais ? 'cp-tem-mais' : ''}`}>
        <div className="cp-linha">
          <label htmlFor={id}>Nome</label>
          <div className="cp-campo">
            <input
              ref={campo}
              id={id}
              className="controle"
              value={nome}
              onChange={(e) => nomear(e.nativeEvent instanceof InputEvent && e.nativeEvent.isComposing ? e.target.value : limparNome(e.target.value))}
              onBlur={() => nomear(limparNome(nome).trim())}
              maxLength={NOME_MAXIMO * 2}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="done"
              aria-invalid={erro !== null}
              aria-describedby={erro ? `${id}-erro` : undefined}
            />
            <Botao icone="perspective-dice-six-faces-random" onClick={() => { aoSortear(); setErro(null) }}>Sortear</Botao>
          </div>
          {erro && <p id={`${id}-erro`} className="cp-erro" role="alert">{erro}</p>}
        </div>

        <Escolha titulo="Corpo" valores={CORPOS} atual={aparencia.corpo} nomes={NOMES.corpo} aoMudar={(corpo) => aoMudar(coberturasDe(corpo).includes(aparencia.cobertura) ? { corpo } : { corpo, cobertura: 'chapeu' })} />
        <Cores titulo="Pele" cores={PELES} atual={aparencia.pele} aoMudar={(pele) => aoMudar({ pele })} />
        <Escolha titulo="Cabelo" valores={CABELOS} atual={aparencia.cabelo} nomes={NOMES.cabelo} aoMudar={(cabelo) => aoMudar({ cabelo })} />
        <Cores titulo="Cor do cabelo" cores={CORES_CABELO} atual={aparencia.corCabelo} aoMudar={(corCabelo) => aoMudar({ corCabelo })} />
        {aparencia.corpo === 'homem' && (
          <Escolha titulo="Barba" valores={BARBAS} atual={aparencia.barba} nomes={NOMES.barba} aoMudar={(barba) => aoMudar({ barba })} />
        )}
        <Escolha titulo="Cabeça" valores={coberturasDe(aparencia.corpo)} atual={aparencia.cobertura} nomes={NOMES.cobertura} aoMudar={(cobertura) => aoMudar({ cobertura })} />
        <Cores titulo="Roupa" cores={ROUPAS} atual={aparencia.roupa} aoMudar={(roupa) => aoMudar({ roupa })} />
      </div>
      {temMais && <span className="cp-seta" aria-hidden="true" />}
      <footer className="cp-pe">
        <Botao onClick={aoVoltar}>Trocar classe</Botao>
        <Botao onClick={() => aoMudar(sortearAparencia(aparencia.corpo))}>Sortear aparência</Botao>
        <Botao tipo="principal" onClick={confirmar}>Pegar a estrada</Botao>
      </footer>
    </form>
  )
}

function Linha({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="cp-linha">
      <legend>{titulo}</legend>
      <div className="cp-opcoes">{children}</div>
    </fieldset>
  )
}

function Escolha<T extends string>({ titulo, valores, atual, nomes, aoMudar }: {
  titulo: string
  valores: readonly T[]
  atual: T
  nomes: Record<T, string>
  aoMudar: (v: T) => void
}) {
  const grupo = useId()
  return (
    <Linha titulo={titulo}>
      {valores.map((v) => (
        <label key={v} className="cp-chip">
          <input type="radio" name={grupo} className="cp-oculto" checked={v === atual} onChange={() => aoMudar(v)} />
          <span>{nomes[v]}</span>
        </label>
      ))}
    </Linha>
  )
}

function Cores({ titulo, cores, atual, aoMudar }: {
  titulo: string
  cores: readonly { nome: string; cor: string }[]
  atual: number
  aoMudar: (i: number) => void
}) {
  const grupo = useId()
  return (
    <Linha titulo={titulo}>
      {cores.map(({ nome, cor }, i) => (
        <label key={nome} className="cp-cor" title={nome}>
          <input type="radio" name={grupo} className="cp-oculto" checked={i === atual} onChange={() => aoMudar(i)} aria-label={nome} />
          <span style={{ background: cor }} />
        </label>
      ))}
    </Linha>
  )
}
