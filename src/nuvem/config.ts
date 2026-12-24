/**
 * Liga o código da jornada no jogo publicado. Enquanto for false, o botão não aparece.
 * Só ligar depois de publicar firestore.rules no console do Firebase: sem as regras, o banco recusa tudo.
 */
const LIGADA = false

/** Só em desenvolvimento: `VITE_NUVEM_EMULADOR=1 npx vite` usa o banco simulado na própria máquina. */
const EMULADOR = import.meta.env.VITE_NUVEM_EMULADOR === '1'

const banco = (origem: string, projeto: string) => ({ origem, documentos: `projects/${projeto}/databases/(default)/documents` })
export type Banco = ReturnType<typeof banco>

/** Nada aqui é segredo: quem protege os dados são as regras em firestore.rules. */
export const BANCO: Banco | null = EMULADOR
  ? banco('http://127.0.0.1:8080', 'demo-ronda')
  : LIGADA ? banco('https://firestore.googleapis.com', 'ronda-da-meia-noite') : null

/** E-mail que aparece no aviso sobre os dados. */
export const CONTATO = 'rondadameianoite@gmail.com'
