import { describe, expect, it } from 'vitest'
import type { Acao, Campanha } from './tipos'
import { agir, epilogo, novaCampanha } from './campanha'
import { PERSONAGENS } from './dados/personagens'
import { criarIntegrante } from './integrantes'
import { jogarCampanha } from './simulador'

const naEstancia = (mudar: Partial<Campanha> = {}): Campanha => {
  const c = novaCampanha({ semente: 5 })
  return {
    ...c, fase: 'acampamento', hora: 9, evento: null, fila: [], marcas: ['encontrouTomas'], percurso: ['estancia'], vistos: ['estanciaSilenciosa'],
    integrantes: [...c.integrantes, criarIntegrante('bento')], ...mudar,
  }
}
const fazer = (c: Campanha, ...acoes: Acao[]) => acoes.reduce(agir, c)
const escolher = (cartaId: string): Acao => ({ tipo: 'escolherCarta', cartaId })
const abrirMapa: Acao = { tipo: 'abrirMapa' }
const seguir: Acao = { tipo: 'continuar' }
const comCachorro = (mudar: Partial<Campanha> = {}) => naEstancia({ bichos: [{ id: 'ovelheiro', nome: 'Sereno' }], ...mudar })

describe('missões secundárias', () => {
  it('chamam na hora de partir, uma vez por lugar, e voltam ao acampamento', () => {
    let c = fazer(naEstancia(), abrirMapa)
    expect(c.evento).toMatchObject({ id: 'cachorroNoPortao', tipo: 'secundaria' })
    c = fazer(c, escolher('deixarCachorro'), seguir)
    expect(c.fase).toBe('acampamento')
    expect(fazer(c, abrirMapa).fase).toBe('mapa')
  })

  it('o cachorro ganha o nome que o jogador escolhe', () => {
    const c = fazer(naEstancia(), abrirMapa, escolher('seguirCachorro'), seguir, escolher('soOCachorro'), seguir, escolher('chamarGuaipeca'))
    expect(c.bichos).toEqual([{ id: 'ovelheiro', nome: 'Guaipeca' }])
    expect(c.colecao).toContain('latidoNoEscuro')
    expect(c.consequencia!.mudancas).toContainEqual({ texto: 'Guaipeca agora anda com a Ronda', bom: true })
    expect(fazer(c, seguir).fase).toBe('acampamento')
  })

  it('dar nome ao cachorro não é motivo de briga', () => {
    const c = naEstancia({ fase: 'consequencia', fila: ['nomeDoCachorro'] })
    const evento = fazer({ ...c, integrantes: [...c.integrantes, criarIntegrante('sete')] }, seguir).evento!
    expect(evento.escolhas.filter((e) => e.desagrada)).toEqual([])
  })

  it('quem recusa o cachorro o reencontra na viagem seguinte', () => {
    const c = fazer(naEstancia(), abrirMapa, escolher('deixarCachorro'), seguir, abrirMapa, { tipo: 'viajar', regiaoId: 'vila' })
    expect(c.evento!.id).toBe('cachorroVoltou')
  })

  it('depois de uma derrota a missão continua', () => {
    let c = fazer(naEstancia(), abrirMapa, escolher('seguirCachorro'), seguir, escolher('esperarOsOutros'), seguir)
    c = agir(c, { tipo: 'iniciarBatalha', formacao: 'linha', estrategia: 'equilibrio', cartas: [], integrantes: [{ id: 'bento', fileira: 'frente' }] })
    c = fazer(agir(c, { tipo: 'terminarBatalha', batalha: { ...c.batalha!, fim: 'derrota' } }), seguir)
    expect(c.evento!.id).toBe('nomeDoCachorro')
  })

  it('só quem ajudou duas pessoas encontra gente na subida do Jarau', () => {
    const ate = (marcas: string[]) => {
      const c = naEstancia({ local: 'cemiterio', percurso: ['estancia', 'vila', 'mata', 'cemiterio'], fase: 'mapa', marcas: ['encontrouTomas', ...marcas] })
      return agir(c, { tipo: 'viajar', regiaoId: 'cerro' }).fila
    }
    expect(ate(['bem:nico', 'bem:zulmira']).slice(-2)).toEqual(['osQueVieram', 'bocaDoJarau'])
    expect(ate(['bem:nico', 'mal:zulmira'])).not.toContain('osQueVieram')
  })
})

describe('a hora da cena', () => {
  it('o relógio anda até a hora que o texto diz, sem desgastar ninguém', () => {
    const c = naEstancia({ local: 'cemiterio', percurso: ['estancia', 'vila', 'mata', 'cemiterio'], hora: 15 })
    const noite = fazer(c, abrirMapa, escolher('contarCovas'), seguir)
    expect([noite.evento!.id, noite.dia, noite.hora]).toEqual(['quemCava', c.dia + 1, 2])
    expect(noite.integrantes[1]!.atributos).toEqual(c.integrantes[1]!.atributos)
  })

  it('carreira de cavalo é de dia', () => {
    const c = naEstancia({ fase: 'consequencia', fila: ['canchaReta'] })
    expect(fazer({ ...c, hora: 10 }, seguir).evento!.id).toBe('canchaReta')
    expect(fazer({ ...c, hora: 22 }, seguir).fase).toBe('acampamento')
  })
})

describe('sonhos e histórias', () => {
  it('a primeira noite em cada parada traz um sonho, em ordem', () => {
    let c = agir(naEstancia(), { tipo: 'descansar' })
    expect(c.evento!.id).toBe('sonhoDaOrdem')
    c = fazer(c, escolher('perguntarQuantoFalta'), seguir)
    expect(c.fase).toBe('acampamento')
    expect(agir(c, { tipo: 'descansar' }).fase).toBe('acampamento')
    expect(agir({ ...c, local: 'vila', percurso: ['estancia', 'vila'] }, { tipo: 'descansar' }).evento!.id).toBe('sonhoDoCavalo')
  })

  it('só conta a própria história quem está na Ronda e confia no jogador', () => {
    const fila = (confianca: number) => {
      const c = naEstancia({ fase: 'mapa' })
      c.integrantes[1]!.confianca = confianca
      return agir(c, { tipo: 'viajar', regiaoId: 'vila' }).fila
    }
    expect(fila(80)).toContain('historia-bento')
    expect(fila(40)).not.toContain('historia-bento')
  })

  it('quem foi ouvido tem outro epílogo, se viver', () => {
    const bento = criarIntegrante('bento')
    expect(epilogo(bento, ['honrou:bento'])).toContain('seis cuias')
    expect(epilogo(bento)).toBe(PERSONAGENS.bento!.epilogos.vivo)
    expect(epilogo({ ...bento, estado: 'morto' }, ['honrou:bento'])).toBe(PERSONAGENS.bento!.epilogos.morto)
  })
})

describe('bichos', () => {
  it('o cachorro segura o primeiro inimigo e avisa no começo da batalha', () => {
    const lutar = (c: Campanha) => agir({ ...c, fase: 'preparacao', encontro: 'mortosDoCampo' }, {
      tipo: 'iniciarBatalha', formacao: 'linha', estrategia: 'equilibrio', cartas: [], integrantes: [{ id: 'bento', fileira: 'frente' }],
    }).batalha!
    const presos = (c: Campanha) => lutar(c).combatentes.filter((x) => x.lado === 'inimigo' && x.i.imobilizadoAte > 0)
    expect(presos(naEstancia())).toHaveLength(0)
    expect(presos(comCachorro())).toHaveLength(1)
    expect(lutar(comCachorro()).eventos).toContainEqual(expect.objectContaining({ texto: expect.stringContaining('Sereno') }))
  })

  it('o faro dele vale por um rastreador, e o nome aparece nos textos', () => {
    const c = comCachorro({ fase: 'consequencia', fila: ['cachorroParou', 'estanciaSilenciosa'] })
    expect(fazer(c, seguir).evento!.texto).toMatch(/^Sereno para no meio/)
    const casa = fazer({ ...c, fila: ['estanciaSilenciosa'] }, seguir).evento!
    expect(casa.escolhas.find((e) => e.id === 'circular')!.ajuda).toBe('Sereno melhora as chances')
  })

  it('cavalo raro não se compra', () => {
    expect(() => agir(naEstancia(), { tipo: 'comprarItem', itemId: 'tordilho' })).toThrow('Ninguém vende isso')
  })
})

it('campanhas inteiras não deixam nenhum nome sem trocar', () => {
  for (let semente = 1; semente <= 25; semente++) {
    jogarCampanha({ semente }, (c) => expect(JSON.stringify([c.evento, c.consequencia])).not.toMatch(/\{(a|b|cachorro|quem)\}/))
  }
}, 60000)
