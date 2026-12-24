import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { CONTATO, ErroDeConta, type EstadoDaConta } from '../../conta'
import type { Conta } from '../../conta/conta'
import { REGIOES } from '../../engine'
import type { Campanha } from '../../engine/tipos'
import { Botao, Confirmar, Painel } from '../comum'
import './conta.css'

type Vista = 'entrar' | 'criar' | 'recuperar'

const TITULOS: Record<Vista, string> = {
  entrar: 'Entrar na conta', criar: 'Criar conta', recuperar: 'Recuperar a senha',
}

export function PainelConta({ conta, estado, aoFechar }: { conta: Conta; estado: EstadoDaConta; aoFechar: () => void }) {
  const [vista, setVista] = useState<Vista>('entrar')
  const [email, setEmail] = useState('')
  // Abre por cima, para o formulário não perder o que já foi preenchido.
  const [verDados, setVerDados] = useState(false)
  const dados = verDados && <Painel titulo="Teus dados" aoFechar={() => setVerDados(false)}><Privacidade /></Painel>
  if (estado.usuario) {
    return (
      <Painel titulo="Tua conta" aoFechar={aoFechar}>
        <Dentro conta={conta} estado={estado} aoVerPrivacidade={() => setVerDados(true)} />
        {dados}
      </Painel>
    )
  }
  return (
    <Painel titulo={TITULOS[vista]} aoFechar={vista === 'recuperar' ? () => setVista('entrar') : aoFechar}>
      {/* A chave limpa senha e erro ao trocar de tela; o e-mail digitado continua. */}
      <Fora key={vista} conta={conta} vista={vista} aoMudarVista={setVista} email={email} aoMudarEmail={setEmail} aoVerPrivacidade={() => setVerDados(true)} />
      {dados}
    </Painel>
  )
}

/** Roda uma ação da conta, com espera e mensagem de erro. */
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
      if (viva.current) setErro(e instanceof ErroDeConta ? e.message : 'Algo deu errado. Tenta de novo.')
    } finally {
      if (viva.current) setOcupado(false)
    }
  }
  return { ocupado, erro, setErro, fazer }
}

function Fora({ conta, vista, aoMudarVista, email, aoMudarEmail, aoVerPrivacidade }: {
  conta: Conta; vista: Vista; aoMudarVista: (v: Vista) => void; email: string; aoMudarEmail: (e: string) => void; aoVerPrivacidade: () => void
}) {
  const [senha, setSenha] = useState('')
  const [aceito, setAceito] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const { ocupado, erro, setErro, fazer } = usarAcao()

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const limpo = email.trim()
    if (!/^\S+@\S+\.\S+$/.test(limpo)) return setErro('Confere o e-mail, parece que falta alguma coisa.')
    if (vista === 'recuperar') {
      return void fazer(async () => {
        await conta.recuperarSenha(limpo)
        setEnviado(true)
      })
    }
    if (!senha) return setErro('Falta a senha.')
    if (vista === 'entrar') return void fazer(() => conta.entrar(limpo, senha))
    if (senha.length < 8) return setErro('A senha precisa de pelo menos 8 caracteres.')
    if (!aceito) return setErro('Falta marcar a caixa sobre a idade e os teus dados.')
    void fazer(() => conta.criar(limpo, senha))
  }

  if (enviado) {
    return (
      <div className="conta">
        <p role="status">Se existe uma conta com {email.trim()}, mandamos um link para criar outra senha. Olha também a caixa de spam.</p>
        <div className="conta-botoes"><Botao tipo="principal" onClick={() => aoMudarVista('entrar')}>Voltar para entrar</Botao></div>
      </div>
    )
  }

  return (
    <form className="conta" onSubmit={enviar} noValidate>
      <p>
        {vista === 'criar' && 'Com uma conta, tua jornada, o Bestiário e o Baralho te seguem em qualquer aparelho. O que já jogaste aqui vai junto.'}
        {vista === 'entrar' && 'Entra para continuar tua jornada neste aparelho.'}
        {vista === 'recuperar' && 'Diz o e-mail da conta e mandamos um link para criar outra senha.'}
      </p>
      <Campo rotulo="E-mail">
        {(id) => (
          <input id={id} className="conta-campo controle" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" value={email} onChange={(e) => aoMudarEmail(e.target.value)} />
        )}
      </Campo>
      {vista !== 'recuperar' && <Senha valor={senha} aoMudar={setSenha} nova={vista === 'criar'} />}
      {vista === 'criar' && (
        <>
          <label className="conta-aceite">
            <input className="controle" type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} />
            <span>Tenho 18 anos ou mais, ou meu pai, mãe ou responsável deixou eu criar esta conta. Li como meus dados são usados.</span>
          </label>
          <button type="button" className="conta-link controle" onClick={aoVerPrivacidade}>Ver como meus dados são usados</button>
        </>
      )}
      <p className="conta-erro" role="alert">{erro}</p>
      <div className="conta-botoes">
        <button type="submit" className="botao botao-principal" disabled={ocupado}>
          {ocupado ? 'Só um momento...' : vista === 'criar' ? 'Criar conta' : vista === 'entrar' ? 'Entrar' : 'Mandar o link'}
        </button>
        {vista === 'entrar' && <Botao onClick={() => aoMudarVista('criar')}>Criar conta</Botao>}
        {vista === 'criar' && <Botao onClick={() => aoMudarVista('entrar')}>Já tenho conta</Botao>}
        {vista === 'entrar' && <button type="button" className="conta-link controle" onClick={() => aoMudarVista('recuperar')}>Esqueci a senha</button>}
      </div>
    </form>
  )
}

function Dentro({ conta, estado, aoVerPrivacidade }: { conta: Conta; estado: EstadoDaConta; aoVerPrivacidade: () => void }) {
  const [saindo, setSaindo] = useState(false)
  const [apagando, setApagando] = useState(false)
  const [reenviado, setReenviado] = useState(false)
  const { ocupado, erro, fazer } = usarAcao()
  const usuario = estado.usuario!

  if (estado.deOutraConta) {
    return (
      <div className="conta">
        <p className="conta-quem">{usuario.email}</p>
        <p>O progresso guardado neste aparelho era de outra conta. Queres trazer para esta, ou começar sem ele?</p>
        <p>Se começares sem ele, a jornada, o Bestiário e o Baralho deste aparelho serão apagados.</p>
        <p className="conta-erro" role="alert">{erro}</p>
        <div className="conta-botoes">
          <Botao tipo="principal" disabled={ocupado} onClick={() => void fazer(() => conta.resolverOutraConta(true))}>Trazer para esta conta</Botao>
          <Botao disabled={ocupado} onClick={() => void fazer(() => conta.resolverOutraConta(false))}>Apagar e começar sem ele</Botao>
          <Botao disabled={ocupado} onClick={() => void fazer(() => conta.sair())}>Sair da conta</Botao>
        </div>
      </div>
    )
  }
  if (estado.conflito) {
    const { daqui, daConta } = estado.conflito
    return (
      <div className="conta">
        <p>Há duas jornadas, uma neste aparelho e outra na tua conta. Só uma pode continuar, e a outra será apagada. As criaturas e cartas descobertas nas duas ficam contigo.</p>
        <div className="conta-jornadas">
          <Jornada titulo="Neste aparelho" c={daqui} parado={ocupado} aoEscolher={() => void fazer(() => conta.escolher('daqui'))} />
          <Jornada titulo="Na tua conta" c={daConta} parado={ocupado} aoEscolher={() => void fazer(() => conta.escolher('daConta'))} />
        </div>
        <p className="conta-erro" role="alert">{erro}</p>
      </div>
    )
  }
  if (apagando) return <Apagar conta={conta} aoDesistir={() => setApagando(false)} />

  return (
    <div className="conta">
      <p className="conta-quem">{usuario.email}</p>
      <p role="status">
        {estado.progresso === 'guardado' && 'Teu progresso está guardado na conta.'}
        {estado.progresso === 'enviando' && 'Guardando teu progresso na conta...'}
        {estado.progresso === 'pendente' && (estado.erro ?? 'Teu progresso está salvo neste aparelho e vai para a conta daqui a pouco.')}
      </p>
      {estado.progresso === 'pendente' && <div className="conta-botoes"><Botao onClick={() => void conta.sincronizar()}>Guardar agora</Botao></div>}
      {!usuario.confirmado && (
        <p>
          {reenviado ? 'Mandamos outro link. Olha também a caixa de spam. ' : 'Mandamos um link para confirmar teu e-mail. Sem isso dá para jogar, mas confirma: é por ele que se recupera a senha. '}
          {!reenviado && <button type="button" className="conta-link controle" disabled={ocupado} onClick={() => void fazer(async () => { await conta.confirmarEmail(); setReenviado(true) })}>Mandar de novo</button>}
        </p>
      )}
      <p className="conta-erro" role="alert">{erro}</p>
      <div className="conta-botoes">
        <Botao disabled={ocupado} onClick={() => void fazer(async () => { if (!(await conta.sair())) setSaindo(true) })}>{ocupado ? 'Só um momento...' : 'Sair da conta'}</Botao>
        <Botao disabled={ocupado} onClick={() => setApagando(true)}>Apagar a conta</Botao>
        <button type="button" className="conta-link controle" onClick={aoVerPrivacidade}>Como meus dados são usados</button>
      </div>
      {saindo && (
        <Confirmar
          titulo="Sair sem guardar?"
          texto="Parte do teu progresso ainda não chegou à conta. Se saíres agora, ela se perde."
          sim="Sair mesmo assim"
          nao="Ficar"
          aoSim={() => { setSaindo(false); void fazer(() => conta.sair(true)) }}
          aoNao={() => setSaindo(false)}
        />
      )}
    </div>
  )
}

function Jornada({ titulo, c, parado, aoEscolher }: { titulo: string; c: Campanha; parado: boolean; aoEscolher: () => void }) {
  const eu = c.integrantes.find((i) => i.protagonista)
  return (
    <section className="conta-jornada">
      <h3>{titulo}</h3>
      {eu && <p>{eu.nome}</p>}
      <p>Dia {c.dia}, {REGIOES.find((r) => r.id === c.local)?.nome}</p>
      <Botao tipo="principal" disabled={parado} onClick={aoEscolher}>Ficar com esta</Botao>
    </section>
  )
}

function Apagar({ conta, aoDesistir }: { conta: Conta; aoDesistir: () => void }) {
  const [senha, setSenha] = useState('')
  const { ocupado, erro, setErro, fazer } = usarAcao()
  return (
    <form className="conta" noValidate onSubmit={(e) => { e.preventDefault(); if (senha) void fazer(() => conta.apagar(senha)); else setErro('Falta a senha.') }}>
      <p>Apagar a conta remove teu e-mail e o progresso guardado nela, para sempre. O que está salvo neste aparelho continua aqui.</p>
      <Senha valor={senha} aoMudar={setSenha} rotulo="Tua senha, para confirmar" />
      <p className="conta-erro" role="alert">{erro}</p>
      <div className="conta-botoes">
        <button type="submit" className="botao botao-principal" disabled={ocupado}>{ocupado ? 'Só um momento...' : 'Apagar para sempre'}</button>
        <Botao onClick={aoDesistir}>Manter a conta</Botao>
      </div>
    </form>
  )
}

function Campo({ rotulo, dica, children }: { rotulo: string; dica?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="conta-linha">
      <label htmlFor={id}>{rotulo}{dica && <small>{dica}</small>}</label>
      {children(id)}
    </div>
  )
}

function Senha({ valor, aoMudar, nova = false, rotulo = 'Senha' }: { valor: string; aoMudar: (v: string) => void; nova?: boolean; rotulo?: string }) {
  const [visivel, setVisivel] = useState(false)
  return (
    <Campo rotulo={rotulo} dica={nova ? 'Pelo menos 8 caracteres' : undefined}>
      {(id) => (
        <span className="conta-senha">
          <input id={id} className="conta-campo controle" type={visivel ? 'text' : 'password'} autoComplete={nova ? 'new-password' : 'current-password'} autoCapitalize="none" value={valor} onChange={(e) => aoMudar(e.target.value)} />
          <button type="button" className="filtro controle" aria-pressed={visivel} onClick={() => setVisivel(!visivel)}>Mostrar</button>
        </span>
      )}
    </Campo>
  )
}

function Privacidade() {
  return (
    <div className="conta conta-privacidade">
      <p>O jogo guarda só o que a conta precisa para funcionar: teu e-mail, tua senha embaralhada (ninguém consegue ler) e teu progresso, com o nome que deste ao personagem.</p>
      <p>Isso serve para reconhecer tua conta, recuperar a senha e levar a jornada de um aparelho a outro. Não há anúncios, e teus dados não são vendidos nem usados para outra coisa.</p>
      <p>Quem guarda é o Firebase, serviço do Google. O e-mail e a senha ficam em servidores do Google que podem estar fora do Brasil. O Google também registra o endereço de internet de quem entra, para evitar abuso.</p>
      <p>Tudo fica guardado enquanto a conta existir. Podes apagar a conta e os dados dela a qualquer hora, aqui mesmo no jogo.</p>
      <p>Menores de 18 anos precisam da permissão do pai, da mãe ou de um responsável, que pode pedir para ver ou apagar os dados.</p>
      <p>Para perguntar, corrigir ou pedir uma cópia dos teus dados, escreve para <a href={`mailto:${CONTATO}`}>{CONTATO}</a>.</p>
    </div>
  )
}
