import { useEffect, useState } from 'react'
import { mudarConfiguracoes, Painel, usarConfiguracoes, type Configuracoes as Valores } from '../comum'

const TAMANHOS: { id: Valores['tamanhoTexto']; nome: string }[] = [
  { id: 'normal', nome: 'Normal' },
  { id: 'grande', nome: 'Grande' },
  { id: 'enorme', nome: 'Enorme' },
]

export function Configuracoes({ aoFechar }: { aoFechar: () => void }) {
  const c = usarConfiguracoes()
  const [cheia, setCheia] = useState(() => !!document.fullscreenElement)
  useEffect(() => {
    const mudou = () => setCheia(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', mudou)
    return () => document.removeEventListener('fullscreenchange', mudou)
  }, [])
  const porcento = Math.round(c.volume * 100)
  return (
    <Painel titulo="Configurações" aoFechar={aoFechar}>
      <div className="ajustes">
        <label className="ajuste">
          <span>Volume</span>
          <span className="ajuste-volume">
            <input className="controle" type="range" min={0} max={100} step={5} value={porcento} onChange={(e) => mudarConfiguracoes({ volume: Number(e.target.value) / 100 })} />
            <output>{porcento === 0 ? 'Mudo' : `${porcento}%`}</output>
          </span>
        </label>
        <div className="ajuste" role="group" aria-labelledby="ajuste-texto">
          <span id="ajuste-texto">Tamanho do texto</span>
          <span className="ajuste-opcoes">
            {TAMANHOS.map((t) => (
              <button key={t.id} type="button" className="filtro controle" aria-pressed={c.tamanhoTexto === t.id} onClick={() => mudarConfiguracoes({ tamanhoTexto: t.id })}>
                {t.nome}
              </button>
            ))}
          </span>
        </div>
        <Chave nome="Reduzir movimento" detalhe="Para o vento, a neblina e o balanço da câmera." ligada={c.reduzirMovimento} aoMudar={(v) => mudarConfiguracoes({ reduzirMovimento: v })} />
        {document.fullscreenEnabled && (
          <Chave
            nome="Tela cheia"
            ligada={cheia}
            aoMudar={(v) => {
              // O navegador pode recusar; a chave só muda quando a tela mudar de fato.
              void (v ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => {})
            }}
          />
        )}
      </div>
      <section className="creditos">
        <h3>Créditos</h3>
        <p>Ronda da Meia-Noite, Caçadores em Segredo. Universo e história de Gabriel e da mesa da Ronda.</p>
        <p>
          Ícones de <a href="https://game-icons.net" target="_blank" rel="noreferrer">game-icons.net</a>, de seus vários autores, sob a
          licença <a href="https://creativecommons.org/licenses/by/3.0/deed.pt-br" target="_blank" rel="noreferrer">CC BY 3.0</a>, com cores adaptadas.
        </p>
        <p>Letras Grenze Gotisch, da Omnibus-Type, e Alegreya Sans, da Huerta Tipográfica, sob a licença SIL Open Font 1.1.</p>
      </section>
    </Painel>
  )
}

function Chave({ nome, detalhe, ligada, aoMudar }: { nome: string; detalhe?: string; ligada: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <label className="ajuste">
      <span>
        {nome}
        {detalhe && <small>{detalhe}</small>}
      </span>
      <input className="chave controle" type="checkbox" role="switch" checked={ligada} onChange={(e) => aoMudar(e.target.checked)} />
    </label>
  )
}
