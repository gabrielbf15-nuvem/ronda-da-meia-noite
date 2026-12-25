import ARTE from 'virtual:arte'
import { type ReactNode, useState } from 'react'
import { BICHOS, CARTAS, CRIATURAS, faixaDeCorrupcao, falasDaFogueira, ITENS, MELHORIAS, NIVEIS, NOTA_HISTORICA, PERSONAGENS, precoDeRecrutar, precoDoItem, precoDoRecurso, RECURSOS, TRAUMAS, vitalidadeTotal } from '../../engine'
import type { Acao, AtributoId, Campanha, Encaixe, FaixaCorrupcao, Integrante, RecursoId } from '../../engine/tipos'
import { BarraAtributo, Botao, CartaVisual, Icone, Painel } from '../comum'
import { aprendendo, ativos, ATRIBUTOS, impedimento, noite, oficio, relacoes, usarJogo } from './jogo'
import { Retrato, retratoPintado } from './Retrato'
import { objetivo, Topo } from './Topo'

type Lugar = 'fogueira' | 'mate' | 'cavalos' | 'barraca' | 'diario' | 'altar' | 'cartas' | 'ronda'
const PINTADO = ARTE.includes('pintura-acampamento')
/** Onde cada lugar fica na pintura do acampamento. */
const NA_PINTURA: Record<string, [number, number]> = {
  barraca: [1580, 530], cartas: [1340, 885], altar: [945, 400], mate: [600, 815], fogueira: [1055, 935], cavalos: [200, 545],
}
const LUGARES: { id: Lugar; nome: string; icone: string; x: number; y: number }[] = [
  { id: 'barraca', nome: 'Barraca', icone: 'camping-tent', x: 250, y: 690 },
  { id: 'cartas', nome: 'Mesa de cartas', icone: 'card-draw', x: 590, y: 935 },
  { id: 'altar', nome: 'Altar', icone: 'candles', x: 735, y: 690 },
  { id: 'mate', nome: 'Roda de mate', icone: 'coffee-mug', x: 1010, y: 610 },
  { id: 'fogueira', nome: 'Fogueira', icone: 'campfire', x: 1240, y: 935 },
  { id: 'cavalos', nome: 'Cavalos', icone: 'horse-head', x: 1730, y: 600 },
]

const noPonto = (l: (typeof LUGARES)[number]) => {
  const [x, y] = (PINTADO && NA_PINTURA[l.id]) || [l.x, l.y]
  return { left: `${x / 19.2}%`, top: `${y / 10.8}%` }
}

const CORRUPCAO: Record<FaixaCorrupcao, string> = {
  normal: '',
  sussurros: 'Ouve sussurros',
  poderes: 'Tem poderes que não pediu',
  alteracoes: 'O corpo está mudando',
  descontrole: 'Pode perder o controle',
  criatura: 'Já não é gente',
}

/** Botão de uma ação do motor. Se a regra não deixa, mostra o motivo. */
function Fazer({ acao, children, principal, depois }: { acao: Acao; children: ReactNode; principal?: boolean; depois?: () => void }) {
  const { c, fazer } = usarJogo()
  const motivo = impedimento(c, acao)
  return (
    <span className="fazer">
      <Botao tipo={principal ? 'principal' : 'simples'} disabled={!!motivo} onClick={() => fazer(acao) && depois?.()}>{children}</Botao>
      {motivo && <small className="motivo">{motivo}</small>}
    </span>
  )
}

/** De noite o comércio e a vizinhança fecham: um aviso só, em vez de um por linha. */
const Fechado = () => <p className="nota">De noite ninguém abre a porta. Volta de dia.</p>

/** `mostrar`: só os atributos que importam naquele lugar. A ficha inteira fica em Ronda. */
function Ficha({ i, mostrar = ATRIBUTOS, children }: { i: Integrante; mostrar?: AtributoId[]; children?: ReactNode }) {
  const { c } = usarJogo()
  const corr = CORRUPCAO[faixaDeCorrupcao(i.atributos.corrupcao)]
  return (
    <li className="ficha">
      <Retrato id={i.id} de={i} classe={i.classe} />
      <div className="ficha-corpo">
        <h3>{i.nome} <small>{oficio(i)}</small></h3>
        <div className="ficha-barras">
          {mostrar.map((a) => <BarraAtributo key={a} atributo={a} valor={i.atributos[a]} max={a === 'vitalidade' ? vitalidadeTotal(i) : 100} />)}
        </div>
        {(corr || i.traumas.length > 0) && (
          <p className="ficha-marcas">
            {[corr, ...i.traumas.map((t) => { const x = TRAUMAS.find((k) => k.id === t); return x ? `${x.nome}: ${x.descricao.toLowerCase()}` : '' })].filter(Boolean).join('. ')}
          </p>
        )}
        {relacoes(c, i.id).map((r) => <p key={r.texto} className={r.bom ? 'laco' : 'rixa'}>{r.texto}</p>)}
        {children}
      </div>
    </li>
  )
}

function Descanso({ fechar }: { fechar: () => void }) {
  const { c } = usarJogo()
  const falas = falasDaFogueira(c)
  return (
    <>
      <div className="linha-acao">
        <p>A Ronda come, dorme oito horas e se recupera. O que anda no campo também se fortalece.</p>
        <Fazer principal acao={{ tipo: 'descansar' }} depois={fechar}>Descansar</Fazer>
      </div>
      {falas.length > 0 && <h3>O que se conta no fogo</h3>}
      {falas.map((f) => <p key={f.texto} className="causo"><strong>{f.quem}</strong>{f.texto}</p>)}
    </>
  )
}

const Armadilha = () => (
  <div className="linha-acao">
    <p>Custa 4 de munição e duas horas. Na próxima batalha, os inimigos começam feridos e mais lentos.</p>
    <Fazer principal acao={{ tipo: 'prepararArmadilha' }}>Preparar</Fazer>
  </div>
)

function Melhorias() {
  const { c } = usarJogo()
  return (
    <ul className="lista">
      {MELHORIAS.map((m) => {
        const nivel = c.melhorias[m.id], preco = m.precos[nivel]
        return (
          <li key={m.id}>
            <Icone nome={m.icone} tamanho={5} />
            <span><strong>{m.nome}{nivel > 0 && `, nível ${nivel}`}</strong>{m.descricao}</span>
            {preco === undefined ? <em>Completo</em> : <Fazer acao={{ tipo: 'melhorar', melhoria: m.id }}>{preco} moedas</Fazer>}
          </li>
        )
      })}
    </ul>
  )
}

function Mate() {
  const { c } = usarJogo()
  return (
    <>
      <div className="linha-acao">
        <p>Uma cuia passa de mão em mão e devolve a coragem. Custa 1 de erva e uma hora.</p>
        <Fazer principal acao={{ tipo: 'tomarMate' }}>Tomar mate</Fazer>
      </div>
      <h3>Em volta do fogo</h3>
      <ul className="fichas">
        {ativos(c).map((i) => (
          <Ficha key={i.id} i={i} mostrar={['coragem']}>
            {!i.protagonista && (
              <>
                <p className="confianca">Confiança {Math.round(i.confianca)}</p>
                <Fazer acao={{ tipo: 'conversar', personagemId: i.id }}>Conversar</Fazer>
              </>
            )}
          </Ficha>
        ))}
      </ul>
    </>
  )
}

function ChamarGente() {
  const { c } = usarJogo()
  const conhecidos = new Set(c.integrantes.map((i) => i.id))
  if (noite(c)) return <Fechado />
  return (
    <ul className="lista">
      {PERSONAGENS.filter((p) => !conhecidos.has(p.id)).map((p) => (
        <li key={p.id}>
          <Retrato id={p.id} classe={p.classe} />
          <span><strong>{p.nome}, {oficio(p)}</strong>{p.bio}</span>
          <Fazer acao={{ tipo: 'recrutar', personagemId: p.id }}>{precoDeRecrutar(c, p.id)} moedas</Fazer>
        </li>
      ))}
    </ul>
  )
}

function Equipar({ encaixes }: { encaixes: Encaixe[] }) {
  const { c, fazer } = usarJogo()
  const [quem, setQuem] = useState(ativos(c)[0]?.id ?? '')
  const i = c.integrantes.find((x) => x.id === quem)
  const nome: Record<Encaixe, string> = { arma: 'Arma', montaria: 'Montaria', acessorio: 'Acessório' }
  return (
    <>
      <div className="abas" role="group" aria-label="Integrante">
        {ativos(c).map((x) => <button type="button" key={x.id} aria-pressed={x.id === quem} onClick={() => setQuem(x.id)}>{x.nome}</button>)}
      </div>
      {i && encaixes.map((e) => {
        const usando = ITENS.find((x) => x.id === i.equipamento[e])
        const livres = [...new Set(c.itens)].map((id) => ITENS.find((x) => x.id === id)).filter((x) => x?.encaixe === e)
        return (
          <section key={e}>
            <h3>{nome[e]}</h3>
            <ul className="lista">
              {usando && (
                <li className="usando">
                  <Emblema id={usando.id} icone={usando.icone} />
                  <span><strong>{usando.nome}</strong>{usando.descricao}</span>
                  <Botao onClick={() => fazer({ tipo: 'desequipar', personagemId: i.id, encaixe: e })}>Tirar</Botao>
                </li>
              )}
              {livres.map((x) => (
                <li key={x!.id}>
                  <Emblema id={x!.id} icone={x!.icone} />
                  <span><strong>{x!.nome}</strong>{x!.descricao}</span>
                  <Botao onClick={() => fazer({ tipo: 'equipar', personagemId: i.id, itemId: x!.id })}>Usar</Botao>
                </li>
              ))}
              {!usando && livres.length === 0 && <li><span>Nada guardado. Dá para comprar na outra aba.</span></li>}
            </ul>
          </section>
        )
      })}
    </>
  )
}

/** O retrato pintado de um bicho ou cavalo raro; sem pintura, fica o ícone. */
function Emblema({ id, icone }: { id: string; icone: string }) {
  const pintado = retratoPintado(id)
  return pintado ? <span className="retrato retrato-bicho" aria-hidden="true"><img src={pintado} alt="" /></span> : <Icone nome={icone} tamanho={5} />
}

/** Quem anda com a Ronda sobre quatro patas e não leva sela. */
function Bichos() {
  const { c } = usarJogo()
  if (!c.bichos.length) return null
  return (
    <section className="bichos">
      <h3>Bichos da Ronda</h3>
      <ul className="lista">
        {c.bichos.map((b) => (
          <li key={b.id}>
            <Emblema id={b.id} icone={BICHOS[b.id].icone} />
            <span><strong>{b.nome}</strong>{BICHOS[b.id].descricao}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Comercio({ encaixes, recursos }: { encaixes: Encaixe[]; recursos?: boolean }) {
  const { c } = usarJogo()
  if (noite(c)) return <Fechado />
  return (
      <ul className="lista">
        {recursos && (Object.keys(RECURSOS) as RecursoId[]).filter((r) => r !== 'moedas').map((r) => (
          <li key={r}>
            <Icone nome={r === 'municao' ? 'chumbo' : RECURSOS[r].icone} tamanho={5} />
            <span><strong>{RECURSOS[r].nome}</strong>Mais {RECURSOS[r].lote}</span>
            <Fazer acao={{ tipo: 'comprarRecurso', recurso: r as Exclude<RecursoId, 'moedas'> }}>{precoDoRecurso(c, r)} moedas</Fazer>
          </li>
        ))}
        {ITENS.filter((x) => !x.raro && encaixes.includes(x.encaixe)).map((x) => (
          <li key={x.id}>
            <Emblema id={x.id} icone={x.icone} />
            <span><strong>{x.nome}</strong>{x.descricao}</span>
            <Fazer acao={{ tipo: 'comprarItem', itemId: x.id }}>{precoDoItem(c, x.id)} moedas</Fazer>
          </li>
        ))}
      </ul>
  )
}

function Diario() {
  const { c } = usarJogo()
  return (
    <ol className="diario">
      {[...c.diario].reverse().map((d, n) => <li key={n}><small>Dia {d.dia}, {d.hora}h</small>{d.texto}</li>)}
    </ol>
  )
}

function Andamento() {
  const { c } = usarJogo()
  return (
    <div className="colunas">
      <section>
        <h3>Objetivo</h3>
        <p>{objetivo(c)}.</p>
        <h3>{NIVEIS.find((n) => n.id === c.nivel)?.nome}</h3>
        <p>{NIVEIS.find((n) => n.id === c.nivel)?.regra}.</p>
        <h3>Fama</h3>
        <ul className="fama">
          <li>Povo <strong>{c.reputacao.povo}</strong></li>
          <li>Farroupilhas <strong>{c.reputacao.farroupilhas}</strong></li>
          <li>Imperiais <strong>{c.reputacao.imperiais}</strong></li>
        </ul>
      </section>
      <section>
        <h3>Criaturas vistas</h3>
        <ul className="lista">
          {c.criaturasVistas.map((id) => {
            const k = CRIATURAS.find((x) => x.id === id)
            return k && <li key={id}><Icone nome={k.icone} tamanho={5} /><span><strong>{k.nome}</strong>{k.mecanica}</span></li>
          })}
          {c.criaturasVistas.length === 0 && <li><span>Nenhuma ainda.</span></li>}
        </ul>
        {c.marcas.includes('encontrouLanceiros') && <Nota />}
      </section>
    </div>
  )
}

/** O que é história e o que é invenção no encontro com os lanceiros. */
function Nota() {
  return (
    <section className="nota-historica">
      <h3>{NOTA_HISTORICA.titulo}</h3>
      {NOTA_HISTORICA.texto.map((t) => <p key={t}>{t}</p>)}
      <p>Fontes: {NOTA_HISTORICA.fontes.map((f, n) => <span key={f.url}>{n > 0 && ', '}<a href={f.url} target="_blank" rel="noreferrer">{f.nome}</a></span>)}.</p>
    </section>
  )
}

function Altar() {
  const { c } = usarJogo()
  return (
    <>
      <p>Rezar tira parte da corrupção de quem se ajoelha. Custa 1 de prata e duas horas. À noite, quem passa de 20 de corrupção piora sozinho.</p>
      <ul className="fichas">
        {ativos(c).map((i) => <Ficha key={i.id} i={i} mostrar={['corrupcao']}><Fazer acao={{ tipo: 'rezar', personagemId: i.id }}>Rezar</Fazer></Ficha>)}
      </ul>
    </>
  )
}

function Mesa() {
  const { c, fazer } = usarJogo()
  const [usando, setUsando] = useState<string | null>(null)
  const contagem = new Map<string, number>()
  for (const id of c.colecao) contagem.set(id, (contagem.get(id) ?? 0) + 1)
  const carta = (id: string) => CARTAS.find((x) => x.id === id)
  const escolhida = usando ? carta(usando) : undefined
  const pedeAlvo = escolhida?.efeitos?.some((e) => 'alvo' in e && e.alvo === 'escolhido')
  const usar = (personagemId?: string) => {
    if (usando && fazer({ tipo: 'usarCarta', cartaId: usando, personagemId })) setUsando(null)
  }
  return (
    <>
      {escolhida && (
        <div className="linha-acao linha-fixa">
          <p><strong>{escolhida.nome}.</strong> {pedeAlvo ? 'Em quem?' : escolhida.linhas.join('. ')}</p>
          {pedeAlvo
            ? ativos(c).map((i) => <Botao key={i.id} onClick={() => usar(i.id)}>{i.nome}</Botao>)
            : <Fazer principal acao={{ tipo: 'usarCarta', cartaId: escolhida.id }} depois={() => setUsando(null)}>Usar agora</Fazer>}
          <Botao onClick={() => setUsando(null)}>Deixar</Botao>
        </div>
      )}
      <h3>Baralho da Ronda <small>Toca numa que diz "Usar no acampamento"</small></h3>
      <div className="maco maco-largo">
        {[...contagem].map(([id, n]) => {
          const k = carta(id)
          if (!k) return null
          const aqui = k.usos.includes('acampamento')
          return <CartaVisual key={id} carta={k} tamanho="pequena" selecionada={usando === id} aviso={[n > 1 && `${n} cartas`, aqui && 'Usar no acampamento'].filter(Boolean).join('. ') || undefined} onClick={aqui ? () => setUsando(id) : undefined} />
        })}
      </div>
      <h3>Baralho do Destino <small>O que tu decidiste e o pampa não esqueceu</small></h3>
      <div className="maco maco-largo">
        {c.destino.map((id) => { const k = carta(id); return k && <CartaVisual key={id} carta={k} tamanho="pequena" /> })}
        {c.destino.length === 0 && <p>Vazio, por enquanto.</p>}
      </div>
    </>
  )
}

/** Em qual viagem cada lugar aparece para quem está aprendendo. */
const CHEGA: Partial<Record<Lugar, number>> = { barraca: 1, cartas: 1, altar: 2 }
const aberto = (c: Campanha, l: Lugar) =>
  !aprendendo(c) || c.percurso.length >= (CHEGA[l] ?? 0) || (l === 'altar' && ativos(c).some((i) => i.atributos.corrupcao > 20))

/** Lugares que o jogador já abriu nesta campanha, para marcar os novos. */
const CHAVE = 'ronda.lugares'
function lerVisitados(id: number): string[] {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as { id?: number; lugares?: string[] }
    return g.id === id && Array.isArray(g.lugares) ? g.lugares : []
  } catch {
    return []
  }
}

/** O que há em cada lugar, uma aba por assunto. */
const DENTRO: Record<Lugar, { nome: string; moedas?: boolean; corpo: (fechar: () => void) => ReactNode }[]> = {
  fogueira: [
    { nome: 'Descansar', corpo: (fechar) => <Descanso fechar={fechar} /> },
    { nome: 'Armadilha', corpo: () => <Armadilha /> },
    { nome: 'Melhorar', moedas: true, corpo: () => <Melhorias /> },
  ],
  mate: [
    { nome: 'A roda', corpo: () => <Mate /> },
    { nome: 'Chamar gente', moedas: true, corpo: () => <ChamarGente /> },
  ],
  cavalos: [
    { nome: 'Montar', corpo: () => <><Bichos /><Equipar encaixes={['montaria']} /></> },
    { nome: 'Comprar', moedas: true, corpo: () => <Comercio encaixes={['montaria']} /> },
  ],
  barraca: [
    { nome: 'Equipar', corpo: () => <Equipar encaixes={['arma', 'acessorio']} /> },
    { nome: 'Comprar', moedas: true, corpo: () => <Comercio encaixes={['arma', 'acessorio']} recursos /> },
  ],
  diario: [
    { nome: 'O que aconteceu', corpo: () => <Diario /> },
    { nome: 'Fama e criaturas', corpo: () => <Andamento /> },
  ],
  altar: [{ nome: 'Rezar', corpo: () => <Altar /> }],
  cartas: [{ nome: 'Cartas', corpo: () => <Mesa /> }],
  ronda: [{ nome: 'Ronda', corpo: () => <Todos /> }],
}

function Todos() {
  const { c } = usarJogo()
  return <ul className="fichas">{ativos(c).map((i) => <Ficha key={i.id} i={i} />)}</ul>
}

function PainelDoLugar({ lugar, fechar }: { lugar: Lugar; fechar: () => void }) {
  const { c } = usarJogo()
  const [n, setN] = useState(0)
  const abas = DENTRO[lugar], aba = abas[n]!
  const titulo = lugar === 'diario' ? 'Diário' : lugar === 'ronda' ? 'A Ronda' : LUGARES.find((l) => l.id === lugar)!.nome
  return (
    <Painel
      titulo={titulo}
      aoFechar={fechar}
      meio={
        <>
          {abas.length > 1 && (
            <div className="abas" role="group" aria-label="Assunto">
              {abas.map((a, i) => <button type="button" key={a.nome} aria-pressed={i === n} onClick={() => setN(i)}>{a.nome}</button>)}
            </div>
          )}
          {aba.moedas && <span className="chip"><Icone nome="two-coins" tamanho={3.4} /> {c.recursos.moedas} moedas</span>}
        </>
      }
    >
      <div className="painel-jogo" key={n}>{aba.corpo(fechar)}</div>
    </Painel>
  )
}

export function Acampamento() {
  const { c, fazer } = usarJogo()
  const [lugar, setLugar] = useState<Lugar | null>(null)
  const [visitados, setVisitados] = useState(() => lerVisitados(c.id))
  const abrir = (l: Lugar) => {
    setLugar(l)
    if (visitados.includes(l)) return
    const agora = [...visitados, l]
    setVisitados(agora)
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ id: c.id, lugares: agora }))
    } catch {
      // navegação privada: a marca de novo só volta a aparecer
    }
  }
  return (
    <main className="tela acampamento">
      <Topo hora />
      <section className="acampamento-objetivo">
        <h1>{objetivo(c)}</h1>
        {aprendendo(c) && c.percurso.length === 0 && <p>Quando a Ronda estiver pronta, abre o mapa.</p>}
      </section>
      <nav className="cobre lugares" aria-label="Lugares do acampamento">
        {LUGARES.filter((l) => aberto(c, l.id)).map((l) => (
          <button type="button" key={l.id} className="lugar" style={noPonto(l)} onClick={() => abrir(l.id)}>
            <Icone nome={l.icone} tamanho={3.6} />{l.nome}
            {aprendendo(c) && CHEGA[l.id] !== undefined && !visitados.includes(l.id) && <small>Novo</small>}
          </button>
        ))}
      </nav>
      <footer className="acampamento-baixo">
        <Botao icone="three-friends" onClick={() => abrir('ronda')}>Ronda</Botao>
        <Botao icone="notebook" onClick={() => abrir('diario')}>Diário</Botao>
        <Botao tipo="principal" icone="treasure-map" onClick={() => fazer({ tipo: 'abrirMapa' })}>Abrir o mapa</Botao>
      </footer>
      {lugar && <PainelDoLugar key={lugar} lugar={lugar} fechar={() => setLugar(null)} />}
    </main>
  )
}
