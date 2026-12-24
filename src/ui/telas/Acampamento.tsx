import { useState } from 'react'
import { CARTAS, CLASSES, CRIATURAS, faixaDeCorrupcao, ITENS, MELHORIAS, PERSONAGENS, RECURSOS, TRAUMAS, vitalidadeTotal } from '../../engine'
import type { Acao, Encaixe, FaixaCorrupcao, Integrante, RecursoId } from '../../engine/tipos'
import { BarraAtributo, Botao, CartaVisual, Icone, Painel } from '../comum'
import { ativos, ATRIBUTOS, impedimento, usarJogo } from './jogo'
import { Retrato } from './Retrato'
import { objetivo, Topo } from './Topo'

type Lugar = 'fogueira' | 'mate' | 'cavalos' | 'barraca' | 'diario' | 'altar' | 'cartas' | 'ronda'
const LUGARES: { id: Lugar; nome: string; icone: string; x: number; y: number }[] = [
  { id: 'barraca', nome: 'Barraca', icone: 'camping-tent', x: 250, y: 690 },
  { id: 'cartas', nome: 'Mesa de cartas', icone: 'card-draw', x: 590, y: 935 },
  { id: 'altar', nome: 'Altar', icone: 'candles', x: 735, y: 690 },
  { id: 'mate', nome: 'Roda de mate', icone: 'coffee-mug', x: 1010, y: 610 },
  { id: 'fogueira', nome: 'Fogueira', icone: 'campfire', x: 1240, y: 935 },
  { id: 'cavalos', nome: 'Cavalos', icone: 'horse-head', x: 1730, y: 600 },
]

const CORRUPCAO: Record<FaixaCorrupcao, string> = {
  normal: '',
  sussurros: 'Ouve sussurros',
  poderes: 'Tem poderes que não pediu',
  alteracoes: 'O corpo está mudando',
  descontrole: 'Pode perder o controle',
  criatura: 'Já não é gente',
}

/** Botão de uma ação do motor. Se a regra não deixa, mostra o motivo. */
function Fazer({ acao, children, principal, depois }: { acao: Acao; children: React.ReactNode; principal?: boolean; depois?: () => void }) {
  const { c, fazer } = usarJogo()
  const motivo = impedimento(c, acao)
  return (
    <span className="fazer">
      <Botao tipo={principal ? 'principal' : 'simples'} disabled={!!motivo} onClick={() => fazer(acao) && depois?.()}>{children}</Botao>
      {motivo && <small className="motivo">{motivo}</small>}
    </span>
  )
}

function Ficha({ i, children }: { i: Integrante; children?: React.ReactNode }) {
  const classe = CLASSES.find((k) => k.id === i.classe)!
  const corr = CORRUPCAO[faixaDeCorrupcao(i.atributos.corrupcao)]
  return (
    <li className="ficha">
      <Retrato id={i.id} classe={i.classe} />
      <div className="ficha-corpo">
        <h3>{i.nome} <small>{classe.nome}</small></h3>
        <div className="ficha-barras">
          {ATRIBUTOS.map((a) => <BarraAtributo key={a} atributo={a} valor={i.atributos[a]} max={a === 'vitalidade' ? vitalidadeTotal(i) : 100} />)}
        </div>
        {(corr || i.traumas.length > 0) && (
          <p className="ficha-marcas">
            {[corr, ...i.traumas.map((t) => { const x = TRAUMAS.find((k) => k.id === t); return x ? `${x.nome}: ${x.descricao.toLowerCase()}` : '' })].filter(Boolean).join('. ')}
          </p>
        )}
        {children}
      </div>
    </li>
  )
}

function Fogueira({ fechar }: { fechar: () => void }) {
  return (
    <div className="colunas">
      <section>
        <h3>Descansar até amanhã</h3>
        <p>A Ronda come, dorme e se recupera. O tempo passa, e o que anda no campo também se fortalece.</p>
        <Fazer principal acao={{ tipo: 'descansar' }} depois={fechar}>Descansar</Fazer>
      </section>
      <section>
        <h3>Crescer o acampamento</h3>
        <Melhorias />
      </section>
    </div>
  )
}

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
  const { c, fazer } = usarJogo()
  const [fala, setFala] = useState<{ quem: string; texto: string } | null>(null)
  const grupo = ativos(c)
  const conhecidos = new Set(c.integrantes.map((i) => i.id))
  const conversar = (i: Integrante) => {
    const p = PERSONAGENS.find((x) => x.id === i.id)
    if (fazer({ tipo: 'conversar', personagemId: i.id }) && p) setFala({ quem: i.nome, texto: p.falas[Math.min(i.conversas, p.falas.length - 1)] ?? '' })
  }
  return (
    <>
      <div className="linha-acao">
        <p>Uma cuia passa de mão em mão e devolve a coragem.</p>
        <Fazer principal acao={{ tipo: 'tomarMate' }}>Tomar mate</Fazer>
      </div>
      {fala && <blockquote className="dita"><strong>{fala.quem}</strong>{fala.texto}</blockquote>}
      <h3>Em volta do fogo</h3>
      <ul className="fichas">
        {grupo.map((i) => {
          const temFala = PERSONAGENS.some((x) => x.id === i.id)
          const motivo = temFala ? impedimento(c, { tipo: 'conversar', personagemId: i.id }) : null
          return (
            <Ficha key={i.id} i={i}>
              {temFala && (
                <span className="fazer">
                  <Botao disabled={!!motivo} onClick={() => conversar(i)}>Conversar</Botao>
                  <small>Confiança {Math.round(i.confianca)}{motivo && `. ${motivo}`}</small>
                </span>
              )}
            </Ficha>
          )
        })}
      </ul>
      <h3>Gente que aceitaria vir</h3>
      <ul className="lista">
        {PERSONAGENS.filter((p) => !conhecidos.has(p.id)).map((p) => (
          <li key={p.id}>
            <Retrato classe={p.classe} />
            <span><strong>{p.nome}, {CLASSES.find((k) => k.id === p.classe)?.nome}</strong>{p.bio}</span>
            <Fazer acao={{ tipo: 'recrutar', personagemId: p.id }}>{p.custo > 0 ? `${p.custo} moedas` : 'Chamar'}</Fazer>
          </li>
        ))}
      </ul>
    </>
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
                  <Icone nome={usando.icone} tamanho={5} />
                  <span><strong>{usando.nome}</strong>{usando.descricao}</span>
                  <Botao onClick={() => fazer({ tipo: 'desequipar', personagemId: i.id, encaixe: e })}>Tirar</Botao>
                </li>
              )}
              {livres.map((x) => (
                <li key={x!.id}>
                  <Icone nome={x!.icone} tamanho={5} />
                  <span><strong>{x!.nome}</strong>{x!.descricao}</span>
                  <Botao onClick={() => fazer({ tipo: 'equipar', personagemId: i.id, itemId: x!.id })}>Usar</Botao>
                </li>
              ))}
              {!usando && livres.length === 0 && <li><span>Nada guardado. Dá para comprar ao lado.</span></li>}
            </ul>
          </section>
        )
      })}
    </>
  )
}

function Comercio({ encaixes, recursos }: { encaixes: Encaixe[]; recursos?: boolean }) {
  return (
    <section>
      <h3>Comprar</h3>
      <ul className="lista">
        {recursos && (Object.keys(RECURSOS) as RecursoId[]).filter((r) => r !== 'moedas').map((r) => (
          <li key={r}>
            <Icone nome={r === 'municao' ? 'chumbo' : RECURSOS[r].icone} tamanho={5} />
            <span><strong>{RECURSOS[r].nome}</strong>Mais {RECURSOS[r].lote}</span>
            <Fazer acao={{ tipo: 'comprarRecurso', recurso: r as Exclude<RecursoId, 'moedas'> }}>{RECURSOS[r].preco} moedas</Fazer>
          </li>
        ))}
        {ITENS.filter((x) => encaixes.includes(x.encaixe)).map((x) => (
          <li key={x.id}>
            <Icone nome={x.icone} tamanho={5} />
            <span><strong>{x.nome}</strong>{x.descricao}</span>
            <Fazer acao={{ tipo: 'comprarItem', itemId: x.id }}>{x.preco} moedas</Fazer>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Diario() {
  const { c } = usarJogo()
  return (
    <div className="colunas">
      <section>
        <h3>O que aconteceu</h3>
        <ol className="diario">
          {[...c.diario].reverse().map((d, n) => <li key={n}><small>Dia {d.dia}, {d.hora}h</small>{d.texto}</li>)}
        </ol>
      </section>
      <section>
        <h3>Objetivo</h3>
        <p>{objetivo(c)}.</p>
        <h3>Fama</h3>
        <ul className="fama">
          <li>Povo <strong>{c.reputacao.povo}</strong></li>
          <li>Farroupilhas <strong>{c.reputacao.farroupilhas}</strong></li>
          <li>Imperiais <strong>{c.reputacao.imperiais}</strong></li>
        </ul>
        <h3>Criaturas vistas</h3>
        <ul className="lista">
          {c.criaturasVistas.map((id) => {
            const k = CRIATURAS.find((x) => x.id === id)
            return k && <li key={id}><Icone nome={k.icone} tamanho={5} /><span><strong>{k.nome}</strong>{k.mecanica}</span></li>
          })}
          {c.criaturasVistas.length === 0 && <li><span>Nenhuma ainda.</span></li>}
        </ul>
      </section>
    </div>
  )
}

function Altar() {
  const { c } = usarJogo()
  return (
    <>
      <p>Rezar tira parte da corrupção de quem se ajoelha.</p>
      <ul className="fichas">
        {ativos(c).map((i) => <Ficha key={i.id} i={i}><Fazer acao={{ tipo: 'rezar', personagemId: i.id }}>Rezar</Fazer></Ficha>)}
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
      <h3>Baralho da Ronda <small>As de acampamento podem ser usadas aqui</small></h3>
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

export function Acampamento() {
  const { c, fazer } = usarJogo()
  const [aberto, setAberto] = useState<Lugar | null>(null)
  const fechar = () => setAberto(null)
  const titulo = aberto === 'diario' ? 'Diário' : aberto === 'ronda' ? 'A Ronda' : LUGARES.find((l) => l.id === aberto)?.nome
  return (
    <main className="tela acampamento">
      <Topo />
      <section className="acampamento-objetivo">
        <h1>Acampamento</h1>
        <p>{objetivo(c)}.</p>
      </section>
      <nav className="cobre lugares" aria-label="Lugares do acampamento">
        {LUGARES.map((l) => (
          <button type="button" key={l.id} className="lugar" style={{ left: `${l.x / 19.2}%`, top: `${l.y / 10.8}%` }} onClick={() => setAberto(l.id)}>
            <Icone nome={l.icone} tamanho={3.6} />{l.nome}
          </button>
        ))}
      </nav>
      <footer className="acampamento-baixo">
        <Botao icone="three-friends" onClick={() => setAberto('ronda')}>Ronda</Botao>
        <Botao icone="notebook" onClick={() => setAberto('diario')}>Diário</Botao>
        <Botao tipo="principal" icone="treasure-map" onClick={() => fazer({ tipo: 'abrirMapa' })}>Abrir o mapa</Botao>
      </footer>
      {aberto && (
        <Painel titulo={titulo ?? ''} aoFechar={fechar}>
          <div className="painel-jogo">
            <p className="bolso"><Icone nome="two-coins" tamanho={3.4} /> {c.recursos.moedas} moedas</p>
            {aberto === 'fogueira' && <Fogueira fechar={fechar} />}
            {aberto === 'mate' && <Mate />}
            {aberto === 'cavalos' && <div className="colunas"><div><Equipar encaixes={['montaria']} /></div><Comercio encaixes={['montaria']} /></div>}
            {aberto === 'barraca' && <div className="colunas"><div><Equipar encaixes={['arma', 'acessorio']} /></div><Comercio encaixes={['arma', 'acessorio']} recursos /></div>}
            {aberto === 'diario' && <Diario />}
            {aberto === 'altar' && <Altar />}
            {aberto === 'cartas' && <Mesa />}
            {aberto === 'ronda' && <ul className="fichas">{ativos(c).map((i) => <Ficha key={i.id} i={i} />)}</ul>}
          </div>
        </Painel>
      )}
    </main>
  )
}
