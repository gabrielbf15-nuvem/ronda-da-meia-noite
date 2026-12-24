import { useEffect } from 'react'
import { som } from '../../arte/som'
import { FINAIS } from '../../engine'
import { Botao } from '../comum'
import { usarJogo } from './jogo'

export function FinalTela() {
  const { c, sair } = usarJogo()
  const f = c.final!
  const derrota = FINAIS.find((x) => x.id === f.id)?.derrota
  useEffect(() => som.tocar(derrota ? 'derrota' : 'vitoria'), [derrota])
  return (
    <main className="tela final">
      <section className="folha folha-alta">
        <h1>{f.nome}</h1>
        <div className="folha-rolo" tabIndex={0}>
          <p>{f.texto}</p>
          {f.epilogos.length > 0 && (
            <dl className="epilogos">
              {f.epilogos.map((e) => (
                <div key={e.nome}>
                  <dt>{e.nome}</dt>
                  <dd>{e.texto}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <Botao tipo="principal" onClick={sair}>Voltar à fogueira</Botao>
      </section>
    </main>
  )
}
