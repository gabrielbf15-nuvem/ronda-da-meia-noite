import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence, connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, initializeAuth,
  reauthenticateWithCredential, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User,
} from 'firebase/auth'
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore/lite'
import type { ConfigFirebase } from './config'
import type { Servico, Usuario } from './servico'

const usuario = (u: User): Usuario => ({ uid: u.uid, email: u.email ?? '', confirmado: u.emailVerified })

export function servicoFirebase(config: ConfigFirebase, emulador: boolean): Servico {
  const app = initializeApp(config)
  const auth = initializeAuth(app, { persistence: browserLocalPersistence })
  auth.languageCode = 'pt-BR'
  const banco = getFirestore(app)
  if (emulador) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(banco, '127.0.0.1', 8080)
  }
  const ficha = (uid: string) => doc(banco, 'jogadores', uid)
  const eu = () => {
    if (!auth.currentUser) throw Object.assign(new Error('sem usuário'), { code: 'auth/user-token-expired' })
    return auth.currentUser
  }

  return {
    async atual() {
      await auth.authStateReady()
      const u = auth.currentUser
      // Quem confirmou o e-mail em outra aba só aparece confirmado depois de recarregar.
      if (u && !u.emailVerified) await u.reload().catch(() => undefined)
      return auth.currentUser && usuario(auth.currentUser)
    },
    async criar(email, senha) {
      const { user } = await createUserWithEmailAndPassword(auth, email, senha)
      // A conta já vale; se o e-mail não sair, dá para pedir outro no painel.
      await sendEmailVerification(user).catch(() => undefined)
      return usuario(user)
    },
    entrar: async (email, senha) => usuario((await signInWithEmailAndPassword(auth, email, senha)).user),
    recuperarSenha: (email) => sendPasswordResetEmail(auth, email),
    confirmarEmail: () => sendEmailVerification(eu()),
    sair: () => signOut(auth),
    async apagar(senha) {
      const u = eu()
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email ?? '', senha))
      await deleteDoc(ficha(u.uid))
      await deleteUser(u)
    },
    async ler(uid) {
      const d = (await getDoc(ficha(uid))).data()
      return d ? { revisao: d.revisao, campanha: d.campanha, perfil: d.perfil } : null
    },
    gravar: (uid, base, dados) => runTransaction(banco, async (t) => {
      const antes = await t.get(ficha(uid))
      if ((antes.data()?.revisao ?? 0) !== base) return false
      t.set(ficha(uid), { ...dados, revisao: base + 1, quando: serverTimestamp() })
      return true
    }),
  }
}
