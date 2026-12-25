import { useMemo, useState } from 'react'
import { CARTAS, ENCONTROS, ESTRATEGIAS, FORMACOES, MAXIMO_DE_CARTAS_NA_BATALHA, MAXIMO_NA_BATALHA as MAXIMO, vitalidadeTotal } from '../../engine'
import type { EstrategiaId, Fileira, FormacaoId } from '../../engine/tipos'
import { Botao, CartaVisual, Icone, Painel } from '../comum'
import { alerta, aprendendo, ativos, impedimento, oficio, relacoes, usarJogo } from './jogo'
import { Retrato } from './Retrato'

const FILEIRAS: { id: Fileira; nome: string }[] = [
  { id: 'frente', nome: 'Frente' },
  { id: 'meio', nome: 'Meio' },
  { id: 'retaguarda', nome: 'Atrás' },
]
const NA_FRENTE = new Set(['lanceiro', 'domador', 'guerrilheiro', 'tropeiro', 'desertor'])

type Parte = 'gente' | 'formacao' | 'cartas'

export function Preparacao() {
  const { c, fazer } = usarJogo()
  const grupo = ativos(c)
  const encontro = ENCONTROS.find((e) => e.id === c.encontro)
  const [vao, setVao] = useState<Record<string, Fileira>>(() =>
    Object.fromEntries(grupo.slice(0, MAXIMO).map((i) => [i.id, NA_FRENTE.has(i.classe) ? 'frente' : 'retaguarda'])))
  const [formacao, setFormacao] = useState<FormacaoId>('linha')
  const [estrategia, setEstrategia] = useState<EstrategiaId>('equilibrio')
  const deBatalha = useMemo(
    () => c.colecao.map((id, n) => ({ n, carta: CARTAS.find((x) => x.id === id)! })).filter((x) => x.carta?.usos.includes('batalha')),
    [c.colecao],
  )
  const [fora, setFora] = useState<Set<number>>(() => new Set(deBatalha.slice(MAXIMO_DE_CARTAS_NA_BATALHA).map((x) => x.n)))
  const [parte, setParte] = useState<Parte | null>(null)
  const acao = {
    tipo: 'iniciarBatalha' as const,
    integrantes: Object.entries(vao).map(([id, fileira]) => ({ id, fileira })),
    formacao,
    estrategia,
    cartas: deBatalha.filter((x) => !fora.has(x.n)).map((x) => x.carta.id),
  }
  const motivo = impedimento(c, acao)
  const alternar = (id: string) =>
    setVao((v) => {
      if (id in v) return Object.fromEntries(Object.entries(v).filter(([k]) => k !== id))
      return Object.keys(v).length >= MAXIMO ? v : { ...v, [id]: 'meio' }
    })
  /** Quem joga pela primeira vez recebe um plano pronto; as escolhas vão aparecendo, uma luta por vez. */
  const novato = aprendendo(c)
  const mostrar: Record<Parte, boolean> = {
    gente: grupo.length > MAXIMO || (grupo.length > 1 && (!novato || c.batalhas >= 1)),
    formacao: !novato || c.batalhas >= 1,
    cartas: !novato || c.batalhas >= 2 || deBatalha.length > MAXIMO_DE_CARTAS_NA_BATALHA,
  }
  const partes: { id: Parte; nome: string; icone: string; agora: string }[] = [
    { id: 'gente', nome: 'Quem vai', icone: 'three-friends', agora: `${Object.keys(vao).length} de ${Math.min(MAXIMO, grupo.length)}` },
    { id: 'formacao', nome: 'Formação', icone: FORMACOES.find((f) => f.id === formacao)!.icone, agora: FORMACOES.find((f) => f.id === formacao)!.nome },
    { id: 'cartas', nome: 'Cartas', icone: 'card-draw', agora: `${acao.cartas.length} de ${MAXIMO_DE_CARTAS_NA_BATALHA}` },
  ]
  const fechar = () => setParte(null)
  return (
    <main className="tela preparacao">
      <header className="preparo-topo">
        <h1>{encontro?.titulo ?? 'Antes da luta'}</h1>
        <p>{encontro?.texto}</p>
      </header>
      <ul className="preparo-gente" aria-label="Quem vai lutar">
        {grupo.filter((i) => i.id in vao).map((i) => {
          const max = vitalidadeTotal(i), aviso = alerta(i.atributos)
          return (
            <li key={i.id}>
              <Retrato id={i.id} de={i} classe={i.classe} />
              <strong>{i.nome}</strong>
              <span className="medidor" role="meter" aria-label="Vitalidade" aria-valuenow={Math.round(i.atributos.vitalidade)} aria-valuemin={0} aria-valuemax={max}>
                <i style={{ width: `${Math.min(100, (i.atributos.vitalidade / max) * 100)}%` }} />
              </span>
              {aviso && <em>{aviso}</em>}
            </li>
          )
        })}
      </ul>
      {motivo && <p className="motivo">{motivo}</p>}
      <footer className="preparo-baixo">
        {partes.filter((p) => mostrar[p.id]).map((p) => (
          <button type="button" key={p.id} className="opcao" onClick={() => setParte(p.id)}>
            <Icone nome={p.icone} tamanho={4.4} />
            <span><strong>{p.nome}</strong>{p.agora}</span>
          </button>
        ))}
        <Botao tipo="principal" icone="crossed-swords" disabled={!!motivo} onClick={() => fazer(acao)}>Lutar</Botao>
      </footer>
      {parte === 'gente' && (
        <Painel titulo="Quem vai" aoFechar={fechar}>
          <ul className="escalacao">
            {grupo.map((i) => {
              const vai = i.id in vao
              return (
                <li key={i.id} className={vai ? 'vai' : ''}>
                  <button type="button" className="escalar" aria-pressed={vai} onClick={() => alternar(i.id)}>
                    <Retrato id={i.id} de={i} classe={i.classe} />
                    <span>
                      <strong>{i.nome}</strong>
                      {oficio(i)}, vida {Math.round(i.atributos.vitalidade)}, coragem {Math.round(i.atributos.coragem)}
                      {relacoes(c, i.id).map((r) => <em key={r.texto} className={r.bom ? 'laco' : 'rixa'}>{r.texto}</em>)}
                    </span>
                  </button>
                  <div className="fileiras" role="group" aria-label={`Fileira de ${i.nome}`}>
                    {FILEIRAS.map((f) => (
                      <button type="button" key={f.id} disabled={!vai} aria-pressed={vao[i.id] === f.id} onClick={() => setVao((v) => ({ ...v, [i.id]: f.id }))}>{f.nome}</button>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        </Painel>
      )}
      {parte === 'formacao' && (
        <Painel titulo="Formação" aoFechar={fechar}>
          <div className="painel-jogo">
          <div className="opcoes">
            {FORMACOES.map((f) => (
              <button type="button" key={f.id} className="opcao" aria-pressed={formacao === f.id} onClick={() => setFormacao(f.id)}>
                <Icone nome={f.icone} tamanho={5} />
                <span><strong>{f.nome}</strong>{f.vantagem}</span>
              </button>
            ))}
          </div>
          <h3>Estratégia</h3>
          <div className="opcoes opcoes-linha">
            {ESTRATEGIAS.map((f) => (
              <button type="button" key={f.id} className="opcao" aria-pressed={estrategia === f.id} onClick={() => setEstrategia(f.id)}>
                <span><strong>{f.nome}</strong>{f.descricao}</span>
              </button>
            ))}
          </div>
          </div>
        </Painel>
      )}
      {parte === 'cartas' && (
        <Painel titulo="Cartas que vão" aoFechar={fechar} meio={<span className="chip">{acao.cartas.length} de {MAXIMO_DE_CARTAS_NA_BATALHA}</span>}>
          <div className="maco">
            {deBatalha.map(({ carta, n }) => (
              <div key={n} className={fora.has(n) ? 'carta-fora' : ''}>
                <CartaVisual
                  carta={carta}
                  tamanho="pequena"
                  onClick={() => setFora((s) => {
                    const t = new Set(s)
                    if (!t.delete(n)) t.add(n)
                    return t
                  })}
                />
              </div>
            ))}
            {deBatalha.length === 0 && <p>Nenhuma carta de batalha ainda.</p>}
          </div>
        </Painel>
      )}
    </main>
  )
}
