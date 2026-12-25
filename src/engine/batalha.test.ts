import { describe, expect, it } from 'vitest'
import type { Batalha, ClasseId, Combatente } from './tipos'
import { avancarBatalha, criarBatalha, jogarCarta, motivoParaNaoJogar, type PedidoDeBatalha } from './batalha'
import { criarIntegrante } from './integrantes'
import { ENCONTROS } from './dados/criaturas'
import { DUPLAS } from './dados/duplas'
import { CARTAS } from './dados/cartas'
import { jogarBatalha } from './simulador'

const pedido = (mudar: Partial<PedidoDeBatalha> = {}): PedidoDeBatalha => ({
  encontro: ENCONTROS.lobisomem!, semente: 7, noite: false, formacao: 'linha', estrategia: 'equilibrio',
  grupo: ['bento', 'sinha', 'sete'].map((id, n) => ({ integrante: criarIntegrante(id), fileira: (['frente', 'retaguarda', 'meio'] as const)[n]! })),
  cartas: ['golpeDeAdaga', 'lacoDeCouro', 'mateCompartilhado', 'tochaAcesa'],
  municao: 20, escala: 1, destino: [], verdadeDoGeneral: false, aceiro: false, ...mudar,
})
const de = (b: Batalha, id: string): Combatente => b.combatentes.find((c) => c.id === id)!
const ate = (b: Batalha, parar: (b: Batalha) => boolean, cada?: (b: Batalha) => void) => {
  for (let n = 0; n < 5000 && !b.fim && !parar(b); n++) {
    b = b.escolha ? jogarCarta(b, null) : avancarBatalha(b, 100)
    cada?.(b)
  }
  return b
}
/** Batalha com a mão montada para o teste. */
const comMao = (b: Batalha, id: string): Batalha => ({ ...b, escolha: { cartas: [CARTAS[id]!], restanteMs: 9000, totalMs: 9000, duplas: {} } })

describe('tempo e escolha de cartas', () => {
  it('abre três cartas diferentes e desacelera o tempo', () => {
    let b = criarBatalha(pedido())
    while (!b.escolha) b = avancarBatalha(b, 50)
    expect(new Set(b.escolha.cartas.map((c) => c.id)).size).toBe(3)
    const antes = b.tempoMs
    for (let n = 0; n < 10; n++) b = avancarBatalha(b, 100)
    expect(b.tempoMs - antes).toBe(100)
  })

  it('a velocidade 4x acelera a luta e não o prazo da escolha', () => {
    const inicio = criarBatalha(pedido())
    expect(avancarBatalha(inicio, 500, 4).tempoMs).toBe(2000)
    let b = inicio
    while (!b.escolha) b = avancarBatalha(b, 50, 4)
    const prazo = b.escolha.restanteMs
    expect(avancarBatalha(b, 1000, 4).escolha!.restanteMs).toBe(prazo - 1000)
  })

  it('a escolha se fecha sozinha quando o prazo acaba', () => {
    let b = criarBatalha(pedido())
    while (!b.escolha) b = avancarBatalha(b, 50)
    for (let n = 0; n < 12; n++) b = avancarBatalha(b, 1000)
    expect(b.escolha).toBeNull()
  })

  it('a mesma semente dá a mesma batalha, em qualquer ritmo de quadros', () => {
    const jogar = (ms: number) => ate(criarBatalha(pedido()), (b) => b.tempoMs >= 2900).combatentes.map((c) => [c.vida, c.x]) && jogarBatalha(criarBatalha(pedido()), { semente: 3 }, ms)
    expect(jogar(100).combatentes.map((c) => c.vida)).toEqual(jogar(50).combatentes.map((c) => c.vida))
  })

  it('não altera a batalha recebida', () => {
    const b = comMao(criarBatalha(pedido()), 'golpeDeAdaga')
    const copia = structuredClone(b)
    jogarCarta(b, 'golpeDeAdaga')
    avancarBatalha(b, 1000)
    expect(b).toEqual(copia)
  })
})

describe('cartas', () => {
  it('Laço de Couro imobiliza por dez segundos', () => {
    const b = jogarCarta(comMao(criarBatalha(pedido()), 'lacoDeCouro'), 'lacoDeCouro')
    expect(de(b, 'inimigo-0').i.imobilizadoAte).toBe(10000)
  })

  it('Sangue do Jarau dobra o dano e corrompe', () => {
    const b = jogarCarta(comMao(criarBatalha(pedido()), 'sangueDoJarau'), 'sangueDoJarau')
    expect(de(b, 'bento').i.mods).toContainEqual(expect.objectContaining({ tipo: 'forca', vezes: 2 }))
    expect(de(b, 'bento').corrupcao).toBeGreaterThan(0)
  })

  it('Último Galope só funciona com montaria', () => {
    const aPe = comMao(criarBatalha(pedido()), 'ultimoGalope')
    expect(motivoParaNaoJogar(aPe, CARTAS.ultimoGalope!)).toBe('Ninguém tem montaria')
    expect(() => jogarCarta(aPe, 'ultimoGalope')).toThrow('Ninguém tem montaria')
    const montado = { ...criarIntegrante('bento'), equipamento: { arma: null, montaria: 'matungo', acessorio: null } }
    const b = comMao(criarBatalha(pedido({ grupo: [{ integrante: montado, fileira: 'frente' }] })), 'ultimoGalope')
    expect(jogarCarta(b, 'ultimoGalope').fim).toBe('fuga')
  })

  it('cobra munição', () => {
    const b = comMao(criarBatalha(pedido({ municao: 3 })), 'fogoCerrado')
    expect(() => jogarCarta(b, 'fogoCerrado')).toThrow('Falta munição')
  })
})

describe('cartas que combinam', () => {
  /** Joga a primeira, deixa passar `espera` escolhas e joga a segunda. */
  const jogarDupla = (primeira: string, segunda: string, espera = 0) => {
    let b = jogarCarta(comMao(criarBatalha(pedido({ cartas: [] })), primeira), primeira)
    for (let n = 0; n < espera; n++) b = jogarCarta(comMao(b, 'golpeDeAdaga'), null)
    return jogarCarta(comMao(b, segunda), segunda)
  }
  const nomes = (b: Batalha) => b.eventos.flatMap((e) => (e.tipo === 'dupla' ? [e.nome] : []))

  it('as oito duplas ativam, cada uma com o próprio nome', () => {
    for (const d of DUPLAS) expect(nomes(jogarDupla(d.primeira, d.segunda))).toContain(d.nome)
  })
  it('valem até três escolhas depois, nem uma a mais, e só nessa ordem', () => {
    expect(nomes(jogarDupla('lacoDeCouro', 'cargaFarroupilha', 2))).toEqual(['Boleada Certeira'])
    expect(nomes(jogarDupla('lacoDeCouro', 'cargaFarroupilha', 3))).toEqual([])
    expect(nomes(jogarDupla('cargaFarroupilha', 'lacoDeCouro'))).toEqual([])
  })
  it('Boleada Certeira pega o alvo laçado mesmo que ele já tenha se soltado', () => {
    let b = jogarCarta(comMao(criarBatalha(pedido({ encontro: ENCONTROS.alcateia! })), 'lacoDeCouro'), 'lacoDeCouro', 'inimigo-1')
    de(b, 'inimigo-1').i.imobilizadoAte = 0
    b = jogarCarta(comMao(b, 'cargaFarroupilha'), 'cargaFarroupilha', 'inimigo-0')
    expect(de(b, 'inimigo-1').i.mods).toContainEqual(expect.objectContaining({ tipo: 'vulneravel', vezes: 1.6 }))
    expect(de(b, 'inimigo-0').i.mods).toEqual([])
  })
  it('a segunda carta aparece já na escolha seguinte, com a dupla anunciada', () => {
    const cartas = ['golpeDeAdaga', 'tochaAcesa', 'fecharOCirculo', 'aceiro', 'olhoNoAlvo', 'mateCompartilhado', 'cargaFarroupilha']
    for (let semente = 1; semente <= 15; semente++) {
      let b = jogarCarta(comMao(criarBatalha(pedido({ semente, cartas })), 'lacoDeCouro'), 'lacoDeCouro')
      while (!b.escolha) b = avancarBatalha(b, 100)
      expect(b.escolha.duplas).toEqual({ cargaFarroupilha: 'Boleada Certeira' })
    }
  })
})

describe('laços, rixas e Lugar Vago', () => {
  it('o laço protege uma vez por batalha quem cai abaixo de 30%', () => {
    let lacos = 0
    for (let semente = 1; semente <= 10; semente++) {
      let daVez = 0
      const b = criarBatalha(pedido({ semente, lacos: [{ a: 'bento', b: 'sinha' }] }))
      de(b, 'sinha').vida = 30
      de(b, 'inimigo-0').x = 0.1
      ate(b, () => false, (x) => { daVez += x.eventos.filter((e) => e.tipo === 'laco').length })
      expect(daVez).toBeLessThanOrEqual(1)
      lacos += daVez
    }
    expect(lacos).toBeGreaterThan(0)
  })
  it('a rixa tira 10 de coragem só se os dois forem', () => {
    const inicial = pedido({ rixas: [{ a: 'bento', b: 'sinha' }] })
    expect(de(criarBatalha(inicial), 'bento').coragem).toBe(65)
    expect(de(criarBatalha({ ...inicial, grupo: inicial.grupo.slice(0, 1) }), 'bento').coragem).toBe(75)
  })
  it('Lugar Vago levanta com metade da vida e 15 de corrupção', () => {
    let b = comMao(criarBatalha(pedido()), 'lugarVago')
    expect(motivoParaNaoJogar(b, CARTAS.lugarVago!)).toBe('Nenhum companheiro caiu')
    Object.assign(de(b, 'bento'), { estado: 'caido', vida: 0 })
    b = jogarCarta(b, 'lugarVago')
    expect(de(b, 'bento')).toMatchObject({ estado: 'lutando', vida: 63, corrupcao: 15 })
    expect(b.esqueceram).toEqual(['bento'])
  })
})

describe('medo e corrupção', () => {
  const comAtributos = (atributos: object, classe?: ClasseId) =>
    ['bento', 'sinha', 'sete'].map((id) => {
      const i = criarIntegrante(id)
      if (classe) i.classe = classe
      Object.assign(i.atributos, atributos)
      return { integrante: i, fileira: 'frente' as const }
    })

  it('quem está sem coragem recusa, foge, alucina ou ataca um companheiro', () => {
    const reacoes = new Set<string>()
    for (let semente = 1; semente <= 40; semente++) {
      ate(criarBatalha(pedido({ semente, grupo: comAtributos({ coragem: 0, sanidade: 5 }) })), () => false, (b) => {
        for (const e of b.eventos) if (e.tipo === 'medo') reacoes.add(e.reacao)
      })
    }
    expect([...reacoes].sort()).toEqual(['alucinou', 'atacouCompanheiro', 'fugiu', 'recusou'])
  })

  it('com coragem e sanidade altas ninguém entra em pânico', () => {
    let medos = 0
    ate(criarBatalha(pedido()), (b) => b.tempoMs > 5000, (b) => { medos += b.eventos.filter((e) => e.tipo === 'medo').length })
    expect(medos).toBe(0)
  })

  it('cem por cento de corrupção transforma o companheiro em inimigo', () => {
    const grupo = comAtributos({})
    grupo[0]!.integrante.atributos.corrupcao = 100
    const b = avancarBatalha(criarBatalha(pedido({ grupo })), 100)
    expect(de(b, 'bento')).toMatchObject({ lado: 'inimigo', criatura: 'transformado', chefe: true, integranteId: 'bento' })
    expect(b.eventos).toContainEqual({ tipo: 'transformou', alvo: 'bento' })
  })

  it('acima de 40% desbloqueia o poder sombrio', () => {
    const poderes = (corrupcao: number) => {
      let n = 0
      ate(criarBatalha(pedido({ grupo: comAtributos({ corrupcao }) })), (b) => b.tempoMs > 9000, (b) => {
        n += b.eventos.filter((e) => e.tipo === 'habilidade' && e.nome === 'Garra do Jarau').length
      })
      return n
    }
    expect(poderes(40)).toBe(0)
    expect(poderes(45)).toBeGreaterThan(0)
  })
})

describe('criaturas', () => {
  const eventosDe = (mudar: Partial<PedidoDeBatalha>, tipo: string) => {
    let n = 0
    ate(criarBatalha(pedido(mudar)), () => false, (b) => { n += b.eventos.filter((e) => e.tipo === tipo).length })
    return n
  }
  it('Mula e Boitatá deixam fogo no chão', () => {
    expect(eventosDe({ encontro: ENCONTROS.mula! }, 'fogo')).toBeGreaterThan(0)
    expect(eventosDe({ encontro: ENCONTROS.cobraDeFogo! }, 'fogo')).toBeGreaterThan(0)
  })
  it('o General se levanta, a não ser que se saiba por que ele luta', () => {
    const matar = (verdadeDoGeneral: boolean) => {
      let b = criarBatalha(pedido({ encontro: ENCONTROS.general!, verdadeDoGeneral }))
      de(b, 'inimigo-0').vida = 1
      b = jogarCarta(comMao(b, 'golpeDeAdaga'), 'golpeDeAdaga', 'inimigo-0')
      return de(b, 'inimigo-0').estado
    }
    expect(matar(false)).toBe('lutando')
    expect(matar(true)).toBe('caido')
  })
  it('o Corpo-Seco resiste a ataque comum e teme fogo', () => {
    const dano = (carta: string) => {
      const antes = criarBatalha(pedido({ encontro: ENCONTROS.poraoDaEstancia! }))
      return de(antes, 'inimigo-0').vida - de(jogarCarta(comMao(antes, carta), carta, 'inimigo-0'), 'inimigo-0').vida
    }
    expect(dano('golpeDeAdaga')).toBeLessThan(35 * 0.5)
    expect(dano('tochaAcesa')).toBeGreaterThan(32 * 1.5)
  })
})

describe('Baralho do Destino em batalha', () => {
  it('Dívida de Sangue encerra a patrulha sem luta', () => {
    const b = criarBatalha(pedido({ encontro: ENCONTROS.patrulha!, destino: ['dividaDeSangue'] }))
    expect(b.fim).toBe('vitoria')
    expect(b.eventos[0]).toMatchObject({ tipo: 'destino', cartaId: 'dividaDeSangue' })
  })
  it('Procurado soma um caçador às batalhas contra gente', () => {
    const n = (destino: string[]) => criarBatalha(pedido({ encontro: ENCONTROS.patrulha!, destino })).combatentes.filter((c) => c.lado === 'inimigo').length
    expect(n(['procurado'])).toBe(n([]) + 1)
  })
})
