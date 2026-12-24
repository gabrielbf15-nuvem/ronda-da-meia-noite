import { useEffect, useId, useRef, useState } from 'react'
import { REGIOES } from '../../engine'
import type { Campanha } from '../../engine/tipos'
import { CONTATO, mostrarCodigo, type EstadoDaNuvem, type Nuvem } from '../../nuvem'
import { Botao, Confirmar, Painel } from '../comum'
import './nuvem.css'

interface Props { nuvem: Nuvem; estado: EstadoDaNuvem }

export function PainelNuvem({ nuvem, estado, aoFechar }: Props & { aoFechar: () => void }) {
  return (
    <Painel titulo="Código da jornada" aoFechar={aoFechar}>
      {estado.conflito ? <Escolha nuvem={nuvem} estado={estado} /> : estado.codigo ? <ComCodigo nuvem={nuvem} estado={estado} /> : <SemCodigo nuvem={nuvem} />}
    </Painel>
  )
}

/** Roda uma ação da nuvem, com espera e mensagem de erro. */
function usarAcao() {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const viva = useRef(true)
  useEffect(() => {
    viva.current = true
    return () => { viva.current = false }
  }, [])
  const fazer = async (f: () => Promise<unknown>) => {
    setOcupado(true)
    setErro(null)
    try {
      await f()
    } catch (e) {
      if (viva.current) setErro(e instanceof Error ? e.message : 'Algo deu errado. Tenta de novo.')
    } finally {
      if (viva.current) setOcupado(false)
    }
  }
  return { ocupado, erro, fazer }
}

function SemCodigo({ nuvem }: { nuvem: Nuvem }) {
  const [texto, setTexto] = useState('')
  const { ocupado, erro, fazer } = usarAcao()
  const id = useId()
  return (
    <div className="nuvem">
      <p>O jogo já salva sozinho neste aparelho. Com um código, a jornada fica guardada também na internet, e dá para continuar em outro aparelho. Sem e-mail nem senha.</p>
      <div className="nuvem-botoes">
        <Botao tipo="principal" disabled={ocupado} onClick={() => void fazer(() => nuvem.criarCodigo())}>Criar meu código</Botao>
      </div>
      <form className="nuvem-usar" onSubmit={(e) => { e.preventDefault(); void fazer(() => nuvem.usarCodigo(texto)) }}>
        <label htmlFor={id}>Já tens um código?</label>
        <span>
          <input id={id} className="nuvem-campo controle" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX-XXXX" maxLength={24} value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button type="submit" className="botao botao-simples" disabled={ocupado}>Continuar</button>
        </span>
      </form>
      <p className="nuvem-erro" role="alert">{erro}</p>
      <Dados />
    </div>
  )
}

function ComCodigo({ nuvem, estado }: Props) {
  const [apagando, setApagando] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const { ocupado, erro, fazer } = usarAcao()
  const codigo = mostrarCodigo(estado.codigo!)
  return (
    <div className="nuvem">
      <div className="nuvem-codigo">
        <strong>{codigo}</strong>
        {navigator.clipboard && <Botao onClick={() => void navigator.clipboard.writeText(codigo).then(() => setCopiado(true)).catch(() => undefined)}>{copiado ? 'Copiado' : 'Copiar'}</Botao>}
      </div>
      <p>Anota ou tira uma foto. No outro aparelho, abre esta mesma tela e digita o código. Não o mostres a ninguém: quem tem o código mexe na tua jornada. E se o perderes, não dá para recuperar.</p>
      <p role="status">
        {estado.progresso === 'guardado' && 'Tua jornada está guardada na internet.'}
        {estado.progresso === 'enviando' && 'Guardando tua jornada na internet...'}
        {estado.progresso === 'pendente' && (estado.erro ?? 'Tua jornada está salva neste aparelho e vai para a internet daqui a pouco.')}
      </p>
      <p className="nuvem-erro" role="alert">{erro}</p>
      <div className="nuvem-botoes">
        {estado.progresso === 'pendente' && <Botao onClick={() => void nuvem.sincronizar()}>Guardar agora</Botao>}
        <Botao disabled={ocupado} onClick={() => void fazer(() => nuvem.parar())}>Tirar o código daqui</Botao>
        <Botao disabled={ocupado} onClick={() => setApagando(true)}>Apagar da internet</Botao>
      </div>
      <Dados />
      {apagando && (
        <Confirmar
          titulo="Apagar da internet?"
          texto="O código deixa de funcionar em todos os aparelhos. A jornada salva neste aparelho continua aqui."
          sim="Apagar da internet"
          nao="Manter"
          aoSim={() => { setApagando(false); void fazer(() => nuvem.apagar()) }}
          aoNao={() => setApagando(false)}
        />
      )}
    </div>
  )
}

function Escolha({ nuvem, estado }: Props) {
  const { ocupado, erro, fazer } = usarAcao()
  const { daqui, daNuvem } = estado.conflito!
  return (
    <div className="nuvem">
      <p>Há duas jornadas, uma neste aparelho e outra no código. Só uma pode continuar, e a outra será apagada. As criaturas e cartas descobertas nas duas ficam contigo.</p>
      <div className="nuvem-jornadas">
        <Jornada titulo="Neste aparelho" c={daqui} parado={ocupado} aoEscolher={() => void fazer(() => nuvem.escolher('daqui'))} />
        <Jornada titulo="No código" c={daNuvem} parado={ocupado} aoEscolher={() => void fazer(() => nuvem.escolher('daNuvem'))} />
      </div>
      <p className="nuvem-erro" role="alert">{erro}</p>
      <div className="nuvem-botoes"><Botao disabled={ocupado} onClick={() => void fazer(() => nuvem.parar())}>Não usar este código</Botao></div>
    </div>
  )
}

function Jornada({ titulo, c, parado, aoEscolher }: { titulo: string; c: Campanha; parado: boolean; aoEscolher: () => void }) {
  const eu = c.integrantes.find((i) => i.protagonista)
  return (
    <section className="nuvem-jornada">
      <h3>{titulo}</h3>
      <p>{eu && `${eu.nome}. `}Dia {c.dia}, {REGIOES.find((r) => r.id === c.local)?.nome}</p>
      <Botao tipo="principal" disabled={parado} onClick={aoEscolher}>Ficar com esta</Botao>
    </section>
  )
}

function Dados() {
  return (
    <details className="nuvem-dados">
      <summary className="controle">O que fica guardado na internet</summary>
      <p>Só a jornada, o que descobriste e o nome que deste ao personagem. O jogo não pede teu nome, idade nem e-mail, então prefere um nome inventado.</p>
      <p>Quem guarda é o Firebase, serviço do Google, que também registra o endereço de internet de quem acessa. Não há anúncios, e nada é vendido.</p>
      <p>Fica guardado até apagares, com o botão Apagar da internet. Dúvidas: <a href={`mailto:${CONTATO}`}>{CONTATO}</a>.</p>
    </details>
  )
}
