import { describe, expect, it } from 'vitest'
import {
  APARENCIA_INICIAL, CLASSES_INICIAIS, NOME_MAXIMO, limparNome, nomeDaClasse, problemaDoPersonagem, sortearAparencia, sortearNome,
} from './protagonista'

const base = { nome: 'Quitéria', classe: 'lanceiro' as const, aparencia: APARENCIA_INICIAL.lanceiro }

describe('personagem do jogador', () => {
  it('as seis classes começam com uma aparência válida', () => {
    expect(CLASSES_INICIAIS).toHaveLength(6)
    for (const classe of CLASSES_INICIAIS)
      expect(problemaDoPersonagem({ nome: 'Honório', classe, aparencia: APARENCIA_INICIAL[classe] })).toBeNull()
  })

  it('limpa o nome sem perder acento, hífen e apóstrofo', () => {
    expect(limparNome("  João   d'Ávila-Sá 3<b>")).toBe("João d'Ávila-Sá b")
    expect(Array.from(limparNome('ã'.repeat(40)))).toHaveLength(NOME_MAXIMO)
  })

  it('recusa nome vazio, curto ou longo demais', () => {
    for (const nome of ['', '   ', 'A', "-'-", 'Q'.repeat(NOME_MAXIMO + 1), 'Zé 2'])
      expect(problemaDoPersonagem({ ...base, nome })).toBeTypeOf('string')
    expect(problemaDoPersonagem({ ...base, nome: 'Zé' })).toBeNull()
  })

  it('recusa classe e aparência que não existem', () => {
    expect(problemaDoPersonagem({ ...base, classe: 'mascate' as never })).toBeTypeOf('string')
    expect(problemaDoPersonagem({ ...base, aparencia: { ...base.aparencia, pele: 6 } })).toBeTypeOf('string')
    expect(problemaDoPersonagem({ ...base, aparencia: { ...base.aparencia, cabelo: 'azul' as never } })).toBeTypeOf('string')
  })

  it('sorteia sempre algo válido, e um nome diferente do atual', () => {
    for (const r of [0, 0.37, 0.5, 0.999, 1])
      for (const corpo of ['homem', 'mulher'] as const) {
        const nome = sortearNome(corpo, 'Anastácio', () => r)
        expect(nome).not.toBe('Anastácio')
        expect(problemaDoPersonagem({ nome, classe: 'payador', aparencia: sortearAparencia(corpo, () => r) })).toBeNull()
      }
  })

  it('o nome da classe acompanha o corpo', () => {
    expect(nomeDaClasse('benzedeira', 'homem')).toBe('Benzedor')
    expect(nomeDaClasse('lanceiro', 'mulher')).toBe('Lanceira')
  })
})
