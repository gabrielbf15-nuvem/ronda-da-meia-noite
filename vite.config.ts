import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Ícones que não existem no game-icons.net, desenhados para o jogo. */
const PROPRIOS: Record<string, string> = {
  'bala-redonda': '<circle cx="256" cy="290" r="150" fill="currentColor"/><path fill="currentColor" d="M420 40l14 40 40 14-40 14-14 40-14-40-40-14 40-14zM92 70l10 28 28 10-28 10-10 28-10-28-28-10 28-10z"/>',
  chumbo: '<g fill="currentColor"><circle cx="150" cy="350" r="98"/><circle cx="362" cy="350" r="98"/><circle cx="256" cy="166" r="98"/></g>',
  ruina: '<g fill="currentColor"><path d="M20 470V330l22-46 24 26 26-84 34 32 30-58 34 78 30-20 26 74 34-18v176h-86v-70a34 34 0 0 0-68 0v70zM300 470V150l28-36 18 50 26-74 28 92 18 40 30 46v202zM344 216l-14 44 30 40 34-30-10-46z" fill-rule="evenodd"/><path d="M12 474h488v18H12zM462 474l12-26 26 4 8 22zM232 474l14-22 30 4 10 18z"/><path transform="translate(30 20)" d="M296 112l-34-74 13-6 11 24 24-11 6 13-24 11 17 37z"/><path d="M100 214l78-78 10 10-80 82zM214 262l44-84 13 7-42 88z"/></g>',
}

/**
 * `virtual:icones` traz só os ícones cujo nome aparece entre aspas em src/.
 * O conjunto inteiro do game-icons.net tem mais de 4 mil desenhos.
 */
function icones(): Plugin {
  const id = '\0virtual:icones'
  const raiz = join(import.meta.dirname, 'src')
  return {
    name: 'icones-usados',
    resolveId: (n) => (n === 'virtual:icones' ? id : undefined),
    load(n) {
      if (n !== id) return
      const todos = JSON.parse(
        readFileSync(createRequire(import.meta.url).resolve('@iconify-json/game-icons/icons.json'), 'utf8'),
      ).icons as Record<string, { body: string }>
      const usados: Record<string, string> = { ...PROPRIOS }
      for (const arq of readdirSync(raiz, { recursive: true, encoding: 'utf8' })) {
        if (!/\.tsx?$/.test(arq)) continue
        this.addWatchFile(join(raiz, arq))
        for (const [, nome] of readFileSync(join(raiz, arq), 'utf8').matchAll(/['"`]([a-z0-9-]+)['"`]/g))
          if (nome && todos[nome]) usados[nome] = todos[nome].body
      }
      return `export default ${JSON.stringify(usados)}`
    },
  }
}

/** `virtual:arte` diz quais imagens existem em public/arte, para a tela usar uma pintura assim que ela aparecer. */
function arte(): Plugin {
  const id = '\0virtual:arte'
  const pasta = join(import.meta.dirname, 'public/arte')
  return {
    name: 'arte-existente',
    resolveId: (n) => (n === 'virtual:arte' ? id : undefined),
    load(n) {
      if (n !== id) return
      return `export default ${JSON.stringify(readdirSync(pasta).filter((a) => /^(retrato|pintura|sentado)-/.test(a)).map((a) => a.replace('.webp', '')))}`
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), icones(), arte()],
  build: { chunkSizeWarningLimit: 1200 },
})
