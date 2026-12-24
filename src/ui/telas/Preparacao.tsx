import { useMemo, useState } from 'react'
import { CARTAS, CLASSES, ENCONTROS, ESTRATEGIAS, FORMACOES, MAXIMO_DE_CARTAS_NA_BATALHA, MAXIMO_NA_BATALHA as MAXIMO } from '../../engine'
import type { EstrategiaId, Fileira, FormacaoId } from '../../engine/tipos'
import { Botao, CartaVisual, Icone } from '../comum'
import { ativos, impedimento, relacoes, usarJogo } from './jogo'
import { Retrato } from './Retrato'

const FILEIRAS: { id: Fileira; nome: string }[] = [
  { id: 'frente', nome: 'Frente' },
  { id: 'meio', nome: 'Meio' },
  { id: 'retaguarda', nome: 'Trás' },
]
const NA_FRENTE = new Set(['lanceiro', 'domador', 'guerrilheiro', 'tropeiro', 'desertor'])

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
  return (
    <main className="tela preparacao">
      <header className="preparo-topo">
        <div>
          <h1>{encontro?.titulo ?? 'Antes da luta'}</h1>
          <p>{encontro?.texto}</p>
        </div>
        <Botao tipo="principal" icone="crossed-swords" disabled={!!motivo} onClick={() => fazer(acao)}>Lutar</Botao>
      </header>
      {motivo && <p className="motivo">{motivo}</p>}
      <div className="preparo-corpo">
        <section>
          <h2>Quem vai <small>{Object.keys(vao).length} de {Math.min(MAXIMO, grupo.length)}</small></h2>
          <ul className="escalacao">
            {grupo.map((i) => {
              const vai = i.id in vao
              return (
                <li key={i.id} className={vai ? 'vai' : ''}>
                  <button type="button" className="escalar" aria-pressed={vai} onClick={() => alternar(i.id)}>
                    <Retrato id={i.id} de={i} classe={i.classe} />
                    <span>
                      <strong>{i.nome}</strong>
                      {CLASSES.find((k) => k.id === i.classe)?.nome}, vida {Math.round(i.atributos.vitalidade)}, coragem {Math.round(i.atributos.coragem)}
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
        </section>
        <section>
          <h2>Formação</h2>
          <div className="opcoes">
            {FORMACOES.map((f) => (
              <button type="button" key={f.id} className="opcao" aria-pressed={formacao === f.id} onClick={() => setFormacao(f.id)}>
                <Icone nome={f.icone} tamanho={5} />
                <span><strong>{f.nome}</strong>{f.vantagem}</span>
              </button>
            ))}
          </div>
          <h2>Estratégia</h2>
          <div className="opcoes opcoes-linha">
            {ESTRATEGIAS.map((f) => (
              <button type="button" key={f.id} className="opcao" aria-pressed={estrategia === f.id} onClick={() => setEstrategia(f.id)}>
                <span><strong>{f.nome}</strong>{f.descricao}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2>Cartas <small>{acao.cartas.length} de {MAXIMO_DE_CARTAS_NA_BATALHA}</small></h2>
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
        </section>
      </div>
    </main>
  )
}
