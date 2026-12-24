/**
 * Endereço do projeto no Firebase. Não é segredo: ele é feito para ir junto com a página,
 * e quem protege os dados são as regras em firestore.rules.
 * Enquanto for null, o jogo funciona sem contas e o botão Conta não aparece.
 */
export interface ConfigFirebase { apiKey: string; authDomain: string; projectId: string; appId: string }

const PROJETO: ConfigFirebase | null = null

/** Só em desenvolvimento: `VITE_CONTA_EMULADOR=1 npx vite` usa o Firebase simulado na própria máquina. */
export const EMULADOR = import.meta.env.VITE_CONTA_EMULADOR === '1'

export const CONFIG: ConfigFirebase | null = EMULADOR
  ? { apiKey: 'demo', authDomain: 'demo-ronda.firebaseapp.com', projectId: 'demo-ronda', appId: 'demo' }
  : PROJETO

/** E-mail que aparece no aviso de privacidade. Precisa existir antes de ligar as contas. */
export const CONTATO: string | null = EMULADOR ? 'contato@exemplo.com.br' : null
