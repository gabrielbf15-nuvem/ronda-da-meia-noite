import { describe, expect, it } from 'vitest'
import { APARENCIA_INICIAL } from './protagonista'
import { agir, epilogo, falasDaFogueira, novaCampanha } from './campanha'
import { EVENTOS } from './dados/eventos'
import { criarIntegrante } from './integrantes'
import type { Acao, Campanha } from './tipos'

/** O que o texto diz tem que bater com o que o jogo fez. */
function noAcampamento(mudar: Partial<Campanha> = {}): Campanha {
  const c = novaCampanha({ semente: 7, personagem: { nome: 'Leocádia', classe: 'rastreador', aparencia: APARENCIA_INICIAL.rastreador } })
  return {
    ...c, fase: 'acampamento', hora: 15, evento: null, fila: [], marcas: ['encontrouTomas'], batalhas: 5,
    integrantes: [c.integrantes[0]!, criarIntegrante('firmina'), criarIntegrante('rosa')], ...mudar,
  }
}
const fazer = (c: Campanha, ...acoes: Acao[]) => acoes.reduce(agir, c)
const abrir = (id: string, mudar: Partial<Campanha> = {}) =>
  agir(noAcampamento({ fase: 'consequencia', fila: [id], ...mudar }), { tipo: 'continuar' })
const escolher = (cartaId: string): Acao => ({ tipo: 'escolherCarta', cartaId })
/** Garante a escolha na mesa, porque só três das opções são sorteadas. */
const comNaMesa = (id: string, escolha: string, mudar: Partial<Campanha> = {}) => {
  for (let semente = 1; semente < 60; semente++) {
    const c = abrir(id, { semente, ...mudar })
    if (c.evento!.escolhas.some((e) => e.id === escolha)) return c
  }
  throw new Error(`${escolha} nunca aparece`)
}

describe('o relógio acompanha o texto', () => {
  it('se as vozes chegam à meia-noite, é meia-noite', () => {
    const vila = comNaMesa('vilaDosDesaparecidos', 'guardarPortas')
    expect(vila.hora).toBe(20)
    const c = agir(vila, escolher('guardarPortas'))
    expect([c.dia, c.hora]).toEqual([vila.dia + 1, 0])
    expect(c.consequencia!.mudancas[0]!.texto).toBe('Passaram 4 h')
  })

  it('quem fica com o lampião de Sete até clarear vê clarear', () => {
    const c = noAcampamento()
    const sete = [...c.integrantes, criarIntegrante('sete')]
    const noite = comNaMesa('historia-sete', 'segurarOLampiao', { integrantes: sete })
    expect(agir(noite, escolher('segurarOLampiao')).hora).toBe(6)
  })
})

describe('gente certa no texto certo', () => {
  it('a ajuda e o causo falam da pessoa, no gênero dela', () => {
    const potro = comNaMesa('coracaoDaMata', 'pouparFilhote')
    expect(potro.evento!.escolhas.find((e) => e.id === 'pouparFilhote')!.ajuda).toBe('Firmina melhora as chances')
    const c = noAcampamento({ legado: { eventosVistos: [], ultimoFinal: null, caidos: [{ nome: 'Firmina', classe: 'domador', causa: 'Caiu em "A Visita"' }] } })
    expect(falasDaFogueira(c)[0]!.texto).toContain('Firmina, domadora.')
  })

  it('quem virou criatura é chamado pelo nome', () => {
    const c = noAcampamento()
    c.integrantes[1]!.estado = 'transformado'
    const rosto = comNaMesa('umRostoConhecido', 'acabarSofrimento', { integrantes: c.integrantes })
    expect(agir(rosto, escolher('acabarSofrimento')).consequencia!.texto).toContain('Firmina sorri')
  })

  it('no duelo sangram os dois da rixa, e mais ninguém', () => {
    const antes = comNaMesa('umDosDois', 'dueloDeFaca', { rixas: [{ a: 'firmina', b: 'rosa', grave: true, mates: 0, motivo: 'teste' }] })
    const depois = agir(antes, escolher('dueloDeFaca'))
    const perdeu = (n: number) => antes.integrantes[n]!.atributos.vitalidade - depois.integrantes[n]!.atributos.vitalidade
    expect([perdeu(0), perdeu(1), perdeu(2)]).toEqual([0, 18, 18])
    expect(depois.rixas).toHaveLength(0)
  })
})

describe('consequências que fazem sentido', () => {
  it('quem vendeu o acampamento não recebe pedido do sargento, e o mapa abre', () => {
    const c = noAcampamento({ local: 'acampamentoFarroupilha', percurso: ['estancia', 'acampamentoFarroupilha'] })
    expect(agir(c, { tipo: 'abrirMapa' }).evento!.id).toBe('cartasDosMortos')
    expect(agir({ ...c, marcas: [...c.marcas, 'traiuFarrapos'] }, { tipo: 'abrirMapa' }).fase).toBe('mapa')
  })

  it('perder no osso cobra a aposta, sem falar de quem voltou dos mortos', () => {
    const efeitos = EVENTOS.jogoDeOsso!.escolhas.flatMap((o) => o.desfechos.flatMap((d) => d.efeitos))
    expect(efeitos).toContainEqual({ tipo: 'agendar', evento: 'quartoHomem', viagens: 1 })
    expect(EVENTOS.quartoHomem!.texto).not.toMatch(/mortos/)
  })

  it('o traidor não ganha o epílogo de quem ficou até o fim, nem quem ele entregou', () => {
    const c = comNaMesa('bocaDoJarau', 'entregarRonda', { marcas: ['encontrouTomas', 'contatoImperial'], local: 'cerro' })
    const { epilogos } = fazer(c, escolher('entregarRonda'), { tipo: 'continuar' }).final!
    expect(epilogos.map((e) => e.nome)).toEqual(['Leocádia', 'Os nomes da lista'])
    expect(epilogos[0]!.texto).not.toContain('ficou até o fim')
    expect(epilogos[1]!.texto).toContain('Firmina, Rosa Guará')
    expect(epilogo(c.integrantes[0]!, [], 'guardiao')).toContain('ficou até o fim')
  })
})
