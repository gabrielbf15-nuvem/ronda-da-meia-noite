import { useState } from 'react'
import { imagemCriatura } from '../../arte/luta'
import type { Criatura, CriaturaId } from '../../engine/tipos'
import { Painel } from '../comum'

const BASE = import.meta.env.BASE_URL
const TIPOS: Record<Criatura['tipo'], string> = { criatura: 'Criatura', humano: 'Gente armada', chefe: 'Chefe' }

export function Bestiario({ criaturas, vistas, aoFechar }: { criaturas: Criatura[]; vistas: CriaturaId[]; aoFechar: () => void }) {
  const [id, setId] = useState<CriaturaId | undefined>(() => (criaturas.find((c) => vistas.includes(c.id)) ?? criaturas[0])?.id)
  const atual = criaturas.find((c) => c.id === id)
  const conhecida = !!atual && vistas.includes(atual.id)
  const total = criaturas.filter((c) => vistas.includes(c.id)).length
  return (
    <Painel titulo="Bestiário" aoFechar={aoFechar}>
      <div className="bestiario">
        <div className="bestiario-lista">
          <p>{total} de {criaturas.length} encontradas</p>
          {criaturas.map((c) => {
            const vista = vistas.includes(c.id)
            return (
              <button key={c.id} type="button" className="bestiario-item controle" aria-pressed={c.id === id} onClick={() => setId(c.id)}>
                {vista ? c.nome : 'Desconhecida'}
              </button>
            )
          })}
        </div>
        {atual && (
          <article key={atual.id} className="bestiario-ficha" aria-live="polite">
            <img className={conhecida ? '' : 'bestiario-vulto'} src={`${BASE}arte/${imagemCriatura(atual.id)}.webp`} alt="" />
            {conhecida ? (
              <div>
                <h3>{atual.nome}</h3>
                <p className="bestiario-tipo">{TIPOS[atual.tipo]}</p>
                <p>{atual.lenda}</p>
                <p className="bestiario-mecanica">{atual.mecanica}</p>
                {atual.tradicao ? (
                  <section>
                    <h4>O que o povo conta</h4>
                    <p>{atual.tradicao.texto}</p>
                    <p className="bestiario-fonte">
                      Fonte: <a href={atual.tradicao.fonte.url} target="_blank" rel="noreferrer">{atual.tradicao.fonte.nome}</a>
                    </p>
                  </section>
                ) : atual.tipo !== 'humano' && (
                  <p className="bestiario-fonte">Criação do jogo. Não vem de uma lenda registrada.</p>
                )}
              </div>
            ) : (
              <div>
                <h3>Desconhecida</h3>
                <p>A Ronda ainda não cruzou com ela. O que se sabe é o que se vê de longe.</p>
              </div>
            )}
          </article>
        )}
      </div>
    </Painel>
  )
}
