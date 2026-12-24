/** O que o jogo precisa de um serviço de contas. O Firebase cumpre isto em firebase.ts. */
export interface Usuario { uid: string; email: string; confirmado: boolean }

/** O progresso como fica na conta. `revisao` sobe de um em um a cada gravação. */
export interface Registro { revisao: number; campanha: string | null; perfil: string }

export interface Servico {
  /** Quem já estava conectado neste navegador, ou null. */
  atual(): Promise<Usuario | null>
  criar(email: string, senha: string): Promise<Usuario>
  entrar(email: string, senha: string): Promise<Usuario>
  recuperarSenha(email: string): Promise<void>
  confirmarEmail(): Promise<void>
  sair(): Promise<void>
  /** Apaga o progresso e a conta. Pede a senha de novo. */
  apagar(senha: string): Promise<void>
  ler(uid: string): Promise<Registro | null>
  /** Grava só se a conta ainda estiver em `base`; false quer dizer que outro aparelho gravou antes. */
  gravar(uid: string, base: number, dados: Omit<Registro, 'revisao'>): Promise<boolean>
}

const MENSAGENS: Record<string, string> = {
  'auth/email-already-in-use': 'Já existe uma conta com este e-mail. Tenta entrar com ela.',
  'auth/invalid-email': 'Confere o e-mail, parece que falta alguma coisa.',
  'auth/invalid-credential': 'E-mail ou senha não conferem.',
  'auth/wrong-password': 'E-mail ou senha não conferem.',
  'auth/user-not-found': 'E-mail ou senha não conferem.',
  'auth/weak-password': 'Senha fraca. Usa pelo menos 8 caracteres.',
  'auth/password-does-not-meet-requirements': 'Senha fraca. Usa pelo menos 8 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas seguidas. Espera uns minutos e tenta de novo.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/user-token-expired': 'Tua entrada venceu. Entra de novo na conta.',
  'auth/network-request-failed': 'Sem conexão com a conta. Confere a internet e tenta de novo.',
  unavailable: 'Sem conexão com a conta. Confere a internet e tenta de novo.',
  'resource-exhausted': 'As contas chegaram ao limite de uso de hoje. O jogo segue salvo neste aparelho.',
  'auth/quota-exceeded': 'As contas chegaram ao limite de uso de hoje. Tenta amanhã.',
  versao: 'Tua conta tem uma jornada de uma versão mais nova do jogo. Recarrega a página.',
}

export class ErroDeConta extends Error {
  constructor(readonly codigo: string) {
    super(MENSAGENS[codigo] ?? 'Algo deu errado com a conta. Tenta de novo daqui a pouco.')
  }
}

export function traduzir(e: unknown): ErroDeConta {
  if (e instanceof ErroDeConta) return e
  const codigo = (e as { code?: unknown } | null)?.code
  return new ErroDeConta(typeof codigo === 'string' ? codigo : e instanceof TypeError ? 'unavailable' : 'desconhecido')
}
