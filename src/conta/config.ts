/**
 * Endereço do projeto no Firebase. Não é segredo: ele é feito para ir junto com a página,
 * e quem protege os dados são as regras em firestore.rules.
 */
export interface ConfigFirebase { apiKey: string; authDomain: string; projectId: string; appId: string }

const PROJETO: ConfigFirebase = {
  apiKey: 'AIzaSyDjo0pu6F6ZBICnUgmXSv5hrsv047ij7DY',
  authDomain: 'ronda-da-meia-noite.firebaseapp.com',
  projectId: 'ronda-da-meia-noite',
  appId: '1:867588431569:web:8e54189d578cbdd0352ff0',
}

/**
 * Liga as contas no jogo publicado. Enquanto for false, o botão Conta não aparece.
 * Só ligar depois de publicar firestore.rules no console do Firebase: sem as regras, o banco recusa tudo.
 */
const LIGADA = false

/** Só em desenvolvimento: `VITE_CONTA_EMULADOR=1 npx vite` usa o Firebase simulado na própria máquina. */
export const EMULADOR = import.meta.env.VITE_CONTA_EMULADOR === '1'

export const CONFIG: ConfigFirebase | null = EMULADOR
  ? { apiKey: 'demo', authDomain: 'demo-ronda.firebaseapp.com', projectId: 'demo-ronda', appId: 'demo' }
  : LIGADA ? PROJETO : null

/** E-mail que aparece no aviso de privacidade. */
export const CONTATO = EMULADOR ? 'contato@exemplo.com.br' : 'rondadameianoite@gmail.com'
