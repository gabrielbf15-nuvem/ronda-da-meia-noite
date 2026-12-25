import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Palco } from '../arte/palco'
import type { NomeCena, OpcoesCena } from '../arte/cenas'
import { som } from '../arte/som'
import { agir, apagar, CARTAS, CLASSES, carregar, carregarPerfil, CRIATURAS, descobrirSegredo, NIVEIS, novaCampanha, PERFIL_VAZIO, REGIOES, salvar } from '../engine'
import type { ClasseInicial } from '../engine/protagonista'
import type { Acao, Campanha, LocalId, NivelId, Perfil } from '../engine/tipos'
import { nuvem, usarNuvem } from '../nuvem'
import { Botao, usarConfiguracoes } from './comum'
import { CriarPersonagem, desenharMontado, desenharPersonagem } from './criacao'
import { pintarCompanheiro, pintarMontado, pintarPersonagem } from './criacao/pintado'
import { Menu } from './menu'
import { PainelNuvem } from './nuvem'
import { Acampamento } from './telas/Acampamento'
import { BatalhaTela } from './telas/BatalhaTela'
import { ConsequenciaTela, EventoTela } from './telas/EventoTela'
import { FinalTela } from './telas/FinalTela'
import { ativos, chove, completar, JogoContexto, noite, type Jogo } from './telas/jogo'
import { Mapa } from './telas/Mapa'
import { Preparacao } from './telas/Preparacao'
import { Recompensa } from './telas/Recompensa'
import { Viagem } from './telas/Viagem'

const FOGO = new Set(['mula', 'boitata'])

/** 1rem vale 10 pontos do desenho. No celular deitado tudo cresce, para o texto continuar legível. */
function ajustarEscala() {
  const w = window.innerWidth, h = window.innerHeight
  const compacto = h < 560 || w < 1000
  const s = Math.min(w / 1920, h / 1080) * (compacto ? 1.75 : 1)
  document.documentElement.style.fontSize = `${Math.max(4, s * 10)}px`
  document.documentElement.classList.toggle('compacto', compacto)
}
ajustarEscala()

const campoDe = (c: Campanha) => Object.entries(c.melhorias).filter(([, v]) => v > 0).map(([k]) => k)

/** Tomás e os companheiros. O jogador não aparece: é ele quem olha. */
const emVolta = (c: Campanha) => ['tomas', ...ativos(c).filter((i) => !i.protagonista).map((i) => i.id)]

/** O jogador na frente e os companheiros atrás, na ordem do grupo. */
const tropaDe = (c: Campanha) => ['eu', ...ativos(c).filter((i) => !i.protagonista).map((i) => i.classe)]

function cenaDe(c: Campanha | null, viajando: boolean, criando: boolean): [NomeCena, OpcoesCena] {
  if (!c) return [criando ? 'criacao' : 'menu', {}]
  const n = noite(c)
  const cavaleiros = ativos(c).length
  const tropa = tropaDe(c)
  // eventos do caminho acontecem em campo aberto; a missão, no próprio lugar
  const missao = c.fila.length === 0 && c.percurso.length > 0
  const onde = missao ? c.local : 'campo'
  const noFogo = c.evento?.id === 'fogueiraDeTomas' || (c.fase === 'consequencia' && !c.evento && c.percurso.length > 0 && !c.encontro && c.fila.length === 0)
  if (viajando) return ['viagem', { noite: n, cavaleiros, tropa, quinto: c.quintoCavaleiro }]
  switch (c.fase) {
    case 'acampamento':
      return ['acampamento', { noite: n, cavaleiros, sentados: emVolta(c), cachorro: c.bichos.some((b) => b.id === 'ovelheiro'), quinto: c.quintoCavaleiro, campo: campoDe(c) }]
    case 'evento':
    case 'consequencia':
    case 'recompensa':
      // quem chega à fogueira de Tomás ainda não tem acampamento: são ele e mais três em volta do fogo
      if (c.evento?.id === 'fogueiraDeTomas') return ['acampamento', { noite: true, cavaleiros: 4, sentados: ['tomas', 'bento', 'sinha', 'sete'], semPouso: true }]
      if (noFogo) return ['acampamento', { noite: n, cavaleiros, sentados: emVolta(c), cachorro: c.bichos.some((b) => b.id === 'ovelheiro'), campo: campoDe(c) }]
      return [`lugar:${onde}`, { noite: n, chuva: chove(c), cavaleiros: Math.min(4, cavaleiros), tropa, quinto: c.quintoCavaleiro }]
    case 'mapa':
      return ['mapa', {}]
    case 'preparacao':
    case 'batalha':
      return [`batalha:${onde}`, {
        noite: n,
        chuva: chove(c),
        fogo: c.batalha?.combatentes.some((x) => x.criatura && FOGO.has(x.criatura)) ?? false,
      }]
    case 'final':
      return ['menu', { noite: true }]
  }
}

export function App() {
  const tela = useRef<HTMLCanvasElement>(null)
  const [palco, setPalco] = useState<Palco | null>(null)
  const [escuro, setEscuro] = useState(true)
  const [c, setC] = useState<Campanha | null>(null)
  const [salva, setSalva] = useState<Campanha | null>(null)
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VAZIO)
  /** Nível escolhido no menu, enquanto o personagem é criado. */
  const [criando, setCriando] = useState<NivelId | null>(null)
  const [destino, setDestino] = useState<LocalId | null>(null)
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null)
  const { reduzirMovimento } = usarConfiguracoes()
  const estadoNuvem = usarNuvem()
  const [nuvemAberta, setNuvemAberta] = useState(false)

  useEffect(() => {
    const p = new Palco(tela.current!)
    p.aoTrocar = setEscuro
    p.aoTrovejar = () => setTimeout(() => som.tocar('trovao'), 500)
    if (!p.temWebGL) setEscuro(false)
    setPalco(p)
    window.addEventListener('resize', ajustarEscala)
    return () => {
      window.removeEventListener('resize', ajustarEscala)
      p.destruir()
    }
  }, [])

  useEffect(() => {
    if (palco) palco.reduzir = reduzirMovimento
  }, [palco, reduzirMovimento])

  // a figura que o jogador montou entra no lugar da figura da classe
  const eu = c?.integrantes.find((i) => i.protagonista)
  const chaveEu = eu?.aparencia ? JSON.stringify([eu.id, eu.classe, eu.aparencia]) : ''
  useEffect(() => {
    if (!palco || !eu?.aparencia) return
    const { id, aparencia } = eu, classe = eu.classe as ClasseInicial
    palco.vestir(id, desenharPersonagem(classe, aparencia))
    palco.montar('eu', desenharMontado(classe, aparencia))
    // a pintura demora a baixar: até lá, ou se faltar, vale o desenho
    let vale = true
    void pintarPersonagem(classe, aparencia).then((f) => {
      if (vale && f) palco.vestir(id, f)
    })
    void pintarMontado(classe, aparencia).then((f) => {
      if (vale && f) palco.montar('eu', f)
    })
    return () => {
      vale = false
    }
    // só refaz quando a figura muda, não a cada ação da campanha
  }, [palco, chaveEu])

  // cada classe do grupo monta a sua folha uma vez
  const montados = useRef(new Set<string>())
  const classes = c ? tropaDe(c).slice(1).join() : ''
  useEffect(() => {
    if (!palco || !classes) return
    for (const classe of classes.split(',')) {
      if (montados.current.has(classe)) continue
      montados.current.add(classe)
      void pintarCompanheiro(classe).then((f) => (f ? palco.montar(classe, f) : montados.current.delete(classe)))
    }
  }, [palco, classes])

  const noMenu = c === null
  const lerProgresso = useCallback(() => {
    void carregar().then((s) => setSalva(s && completar(s))).catch(() => setSalva(null))
    void carregarPerfil().then(setPerfil).catch(() => setPerfil(PERFIL_VAZIO))
  }, [])
  useEffect(() => {
    if (noMenu) lerProgresso()
  }, [noMenu, lerProgresso])

  // a nuvem só troca o progresso daqui com o jogador parado no menu
  const parado = noMenu && criando === null
  useEffect(() => {
    if (!nuvem) return
    nuvem.aoTrocar = lerProgresso
    nuvem.jogando = !parado
    if (parado) void nuvem.sincronizar()
  }, [parado, lerProgresso])

  const [cena, opcoes] = cenaDe(c, destino !== null, criando !== null)
  const chaveCena = JSON.stringify([cena, opcoes])
  useEffect(() => {
    const [nome, op] = JSON.parse(chaveCena) as [NomeCena, OpcoesCena]
    void palco?.definir(nome, op)
    som.ambiente(
      nome.startsWith('batalha') ? 'batalha' : op.chuva ? 'chuva' : nome === 'mapa' ? 'mapa' : nome === 'viagem' || nome.startsWith('lugar') ? 'vento' : 'fogueira',
    )
  }, [palco, chaveCena])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 4200)
    return () => clearTimeout(t)
  }, [aviso])

  const guardar = useCallback((n: Campanha) => {
    setC(n)
    void salvar(n).then(() => nuvem?.mudou()).catch(() => setAviso({ texto: 'Não consegui salvar neste navegador. A Ronda continua, mas some se fechares a página.', n: Date.now() }))
  }, [])

  const fazer = useCallback((a: Acao): boolean => {
    if (!c) return false
    try {
      const n = agir(c, a)
      if (a.tipo === 'viajar') setDestino(a.regiaoId)
      guardar(n)
      return true
    } catch (e) {
      setAviso({ texto: e instanceof Error ? e.message : 'Isso não dá para fazer agora.', n: Date.now() })
      return false
    }
  }, [c, guardar])

  const toques = useRef(0)
  const tocarOlhos = useCallback(() => {
    toques.current++
    palco?.encarar(toques.current >= 3)
    if (toques.current !== 3 || perfil.segredos.includes('lugarVago')) return
    void descobrirSegredo('lugarVago').then(carregarPerfil).then((p) => {
      nuvem?.mudou()
      setPerfil(p)
      som.tocar('carta')
      setAviso({ texto: 'Os olhos piscaram de volta. A carta Lugar Vago agora está no teu Baralho.', n: Date.now() })
    }).catch(() => undefined)
  }, [palco, perfil.segredos])

  const sair = useCallback(() => {
    if (c?.fase === 'final') void apagar().then(() => nuvem?.mudou()).catch(() => undefined)
    setDestino(null)
    setC(null)
  }, [c])

  const jogo = useMemo<Jogo | null>(() => (c ? { c, palco, fazer, sair } : null), [c, palco, fazer, sair])
  const resumo = salva ? `Dia ${salva.dia}, ${REGIOES.find((r) => r.id === salva.local)?.nome ?? ''}` : undefined

  return (
    <>
      <canvas ref={tela} className="palco" aria-hidden="true" />
      {palco && !palco.temWebGL && <div className={`fundo-parado fundo-${cena.split(':')[0]}`} />}
      <div className={`veu ${escuro ? 'veu-fechado' : ''}`} />
      {!jogo && criando !== null && (
        <CriarPersonagem
          classes={CLASSES}
          aoVoltar={() => setCriando(null)}
          aoConfirmar={(personagem) => {
            guardar(novaCampanha({ personagem, nivel: criando, perfil }))
            setCriando(null)
          }}
        />
      )}
      {!jogo && criando === null && (
        <Menu
          temJornada={salva !== null}
          resumoJornada={resumo}
          perfil={perfil}
          criaturas={CRIATURAS}
          cartas={CARTAS}
          niveis={NIVEIS}
          aoIniciar={setCriando}
          aoTocarOlhos={tocarOlhos}
          aoContinuar={() => salva && setC(salva)}
          canto={estadoNuvem && (
            <Botao className="menu-nuvem" onClick={() => setNuvemAberta(true)}>{estadoNuvem.conflito ? 'Escolher jornada' : 'Código da jornada'}</Botao>
          )}
        />
      )}
      {nuvem && estadoNuvem && !jogo && nuvemAberta && <PainelNuvem nuvem={nuvem} estado={estadoNuvem} aoFechar={() => setNuvemAberta(false)} />}
      {jogo && (
        <JogoContexto.Provider value={jogo}>
          {destino ? <Viagem destino={destino} aoChegar={() => setDestino(null)} /> : <Tela key={jogo.c.evento?.id} fase={jogo.c.fase} />}
        </JogoContexto.Provider>
      )}
      <div className="aviso" role="status">{aviso && <span key={aviso.n}>{aviso.texto}</span>}</div>
      <div className="girar">
        <p>Vira o celular de lado para jogar.</p>
        <Botao onClick={() => void document.documentElement.requestFullscreen?.().catch(() => undefined)}>Tela cheia</Botao>
      </div>
    </>
  )
}

function Tela({ fase }: { fase: Campanha['fase'] }) {
  switch (fase) {
    case 'acampamento': return <Acampamento />
    case 'mapa': return <Mapa />
    case 'evento': return <EventoTela />
    case 'consequencia': return <ConsequenciaTela />
    case 'preparacao': return <Preparacao />
    case 'batalha': return <BatalhaTela />
    case 'recompensa': return <Recompensa />
    case 'final': return <FinalTela />
  }
}
