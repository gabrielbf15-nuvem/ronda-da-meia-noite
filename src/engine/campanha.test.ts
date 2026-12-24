import { describe, expect, it } from 'vitest'
import type { Batalha, Campanha, EventoAberto } from './tipos'
import { agir, destinosPossiveis, novaCampanha } from './campanha'
import { EVENTOS } from './dados/eventos'
import { criarIntegrante } from './integrantes'
import { APARENCIA_INICIAL, CLASSES_INICIAIS } from './protagonista'
import { jogarBatalha, jogarCampanha } from './simulador'

const abrir = (c: Campanha, id: string): Campanha => {
  const e = EVENTOS[id]!
  const evento: EventoAberto = { id, titulo: e.titulo, tipo: e.tipo, texto: e.texto, fala: null, escolhas: e.escolhas }
  return { ...c, fase: 'evento', evento }
}
/** Já na Ronda, de dia, no acampamento, com Bento e Dona Cota. */
const noAcampamento = (mudar: Partial<Campanha> = {}): Campanha => {
  const c = novaCampanha({ semente: 5 })
  return {
    ...c, fase: 'acampamento', hora: 9, evento: null, fila: [], marcas: ['encontrouTomas'],
    integrantes: [...c.integrantes, criarIntegrante('bento'), criarIntegrante('cota')], ...mudar,
  }
}
const batalhaCom = (c: Campanha, encontro: string): Campanha =>
  agir({ ...c, fase: 'preparacao', encontro }, {
    tipo: 'iniciarBatalha', formacao: 'linha', estrategia: 'equilibrio', cartas: [],
    integrantes: c.integrantes.filter((i) => i.estado === 'ativo').map((i) => ({ id: i.id, fileira: 'frente' })),
  })
const terminar = (c: Campanha, fim: Batalha['fim'], mudar: (b: Batalha) => void = () => {}) => {
  const b = structuredClone(c.batalha!)
  b.fim = fim
  mudar(b)
  return agir(c, { tipo: 'terminarBatalha', batalha: b })
}

describe('começo da história', () => {
  it('o jogador começa sozinho e só depois encontra Tomás', () => {
    let c = novaCampanha({ semente: 1, personagem: { nome: 'Quitéria', classe: 'payador', aparencia: APARENCIA_INICIAL.payador } })
    expect(c.integrantes.map((i) => i.nome)).toEqual(['Quitéria'])
    expect(c.evento!.fala).toBeNull()
    c = agir(c, { tipo: 'escolherCarta', cartaId: 'esconderCapim' })
    while (c.evento?.id !== 'fogueiraDeTomas') c = agir(c, { tipo: 'continuar' })
    expect(c.evento.fala).toMatchObject({ quem: 'Tomás', texto: expect.stringContaining('Puxa um banco, vivente') })
    c = agir(agir(c, { tipo: 'escolherCarta', cartaId: 'sentarCota' }), { tipo: 'continuar' })
    expect(c.fase).toBe('acampamento')
    expect(c.integrantes.map((i) => i.id)).toEqual(['protagonista', 'cota'])
  })

  it('cair antes de encontrar Tomás não encerra a jornada', () => {
    let c = novaCampanha({ semente: 1 })
    c = agir(agir(c, { tipo: 'escolherCarta', cartaId: 'enterrarSoldado' }), { tipo: 'continuar' })
    c = terminar(batalhaCom(c, 'sozinho'), 'derrota', (b) => Object.assign(b.combatentes[0]!, { estado: 'caido', vida: 0 }))
    expect(c.integrantes[0]).toMatchObject({ estado: 'ativo', traumas: [expect.any(String)] })
    expect(agir(c, { tipo: 'continuar' }).evento!.id).toBe('fogueiraDeTomas')
  })

  it('a primeira batalha pode ser vencida sozinho por qualquer uma das seis classes', () => {
    for (const classe of CLASSES_INICIAIS) {
      let vitorias = 0
      for (let semente = 1; semente <= 20; semente++) {
        const c = novaCampanha({ semente, personagem: { nome: 'Teste', classe, aparencia: APARENCIA_INICIAL[classe] } })
        if (jogarBatalha(batalhaCom(c, 'sozinho').batalha!, { semente }).fim === 'vitoria') vitorias++
      }
      expect(vitorias, classe).toBeGreaterThanOrEqual(18)
    }
  })
})

describe('ações', () => {
  it('não altera a campanha recebida', () => {
    const c = noAcampamento()
    const copia = structuredClone(c)
    agir(c, { tipo: 'descansar' })
    expect(c).toEqual(copia)
  })
  it('recusa ação fora de hora com mensagem em português', () => {
    expect(() => agir(noAcampamento(), { tipo: 'continuar' })).toThrow('Isso não pode ser feito agora')
    expect(() => agir(noAcampamento({ hora: 22 }), { tipo: 'comprarItem', itemId: 'poncho' })).toThrow('De noite ninguém abre a porta')
  })
  it('viaja só pelas ligações do mapa', () => {
    const c = noAcampamento({ percurso: ['estancia'] })
    expect(destinosPossiveis(c)).toEqual(['vila', 'acampamentoFarroupilha'])
    expect(() => agir(c, { tipo: 'viajar', regiaoId: 'cerro' })).toThrow('Não há caminho direto')
  })
  it('equipar troca a peça e devolve a antiga', () => {
    let c = noAcampamento({ itens: ['matungo', 'crioulo'] })
    c = agir(c, { tipo: 'equipar', personagemId: 'bento', itemId: 'matungo' })
    c = agir(c, { tipo: 'equipar', personagemId: 'bento', itemId: 'crioulo' })
    expect(c.integrantes[1]!.equipamento.montaria).toBe('crioulo')
    expect(c.itens).toEqual(['matungo'])
  })
})

describe('cartas dos eventos', () => {
  it('sem o necessário, a carta aparece bloqueada com o motivo', () => {
    const noFundo = noAcampamento({ fase: 'consequencia', fila: ['coracaoDoJarau'], local: 'cerro' })
    const c = agir({ ...noFundo, evento: { ...abrir(noFundo, 'portaAberta').evento! } }, { tipo: 'continuar' })
    expect(c.evento!.escolhas.find((e) => e.id === 'verdade')!.bloqueada).toBe('Tu ainda sabes pouco sobre Tomás')
    expect(() => agir(c, { tipo: 'escolherCarta', cartaId: 'verdade' })).toThrow('Tu ainda sabes pouco sobre Tomás')
  })
})

describe('consequências que aparecem missões depois', () => {
  it('queimar a estância traz o filho do porão duas viagens depois, sem aviso', () => {
    let c = agir(abrir(noAcampamento(), 'estanciaSilenciosa'), { tipo: 'escolherCarta', cartaId: 'incendiar' })
    expect(c.agendados).toEqual([{ evento: 'filhoDoPorao', viagens: 2 }])
    expect(JSON.stringify(c.consequencia)).not.toContain('orão')
    c = { ...c, fase: 'acampamento', evento: null, percurso: ['estancia'] }
    c = agir(c, { tipo: 'viajar', regiaoId: 'vila' })
    expect(c.evento!.id).not.toBe('filhoDoPorao')
    c = agir({ ...c, fase: 'acampamento' }, { tipo: 'viajar', regiaoId: 'igreja' })
    expect(c.evento!.id).toBe('filhoDoPorao')
  })
  it('a Dívida de Sangue é cobrada uma vez só', () => {
    const c = noAcampamento({ destino: ['dividaDeSangue'] })
    const emBatalha = batalhaCom(c, 'patrulha')
    const depois = agir(emBatalha, { tipo: 'terminarBatalha', batalha: emBatalha.batalha! })
    expect(depois.fase).toBe('recompensa')
    expect(depois.destino).toEqual([])
  })
  it('Gratidão poupa a comida e Cinzas encarece as compras', () => {
    const base = noAcampamento()
    base.recursos.moedas = 100
    expect(agir({ ...base, destino: ['gratidao'] }, { tipo: 'descansar' }).recursos.comida).toBe(base.recursos.comida)
    const gastou = (c: Campanha) => c.recursos.moedas - agir(c, { tipo: 'comprarItem', itemId: 'poncho' }).recursos.moedas
    expect(gastou({ ...base, destino: ['cinzasDaEstancia'] })).toBeGreaterThan(gastou(base))
  })
})

describe('perdas', () => {
  const derrubar = (...ids: string[]) => (b: Batalha) => {
    for (const f of b.combatentes) if (ids.includes(f.id)) Object.assign(f, { estado: 'caido', vida: 0 })
  }
  it('companheiros podem morrer; o personagem do jogador nunca', () => {
    let mortes = 0
    for (let semente = 1; semente <= 40; semente++) {
      const c = terminar(batalhaCom(noAcampamento({ semente, percurso: ['estancia', 'vila'] }), 'lobisomem'), 'vitoria', derrubar('protagonista', 'bento'))
      expect(c.integrantes[0]!.estado).toBe('ativo')
      expect(c.integrantes[0]!.traumas).toHaveLength(1)
      if (c.integrantes[1]!.estado === 'morto') mortes++
    }
    expect(mortes).toBeGreaterThan(0)
    expect(mortes).toBeLessThan(40)
  })
  it('a jornada acaba quando a Ronda inteira cai', () => {
    const c = noAcampamento({ percurso: ['estancia', 'vila'] })
    const so = { ...c, integrantes: [c.integrantes[0]!] }
    expect(terminar(batalhaCom(so, 'lobisomem'), 'derrota', derrubar('protagonista')).final!.id).toBe('fogueiraApagada')
  })
  it('companheiro transformado some e volta como chefe', () => {
    let c = noAcampamento({ percurso: ['estancia'] })
    c = terminar(batalhaCom(c, 'lobisomem'), 'fuga', (b) => Object.assign(b.combatentes[1]!, { criatura: 'transformado', lado: 'inimigo', corrupcao: 100 }))
    expect(c.integrantes[1]!.estado).toBe('transformado')
    c = agir({ ...c, fase: 'acampamento' }, { tipo: 'viajar', regiaoId: 'vila' })
    expect(c.evento!.id).toBe('umRostoConhecido')
    const b = batalhaCom(c, 'reencontro').batalha!
    expect(b.combatentes.find((f) => f.criatura === 'transformado')!.nome).toBe('Bento Ferraz')
  })
})

describe('finais', () => {
  const noCerro = (mudar: Partial<Campanha>) => abrir(noAcampamento({ local: 'cerro', percurso: ['estancia', 'vila', 'mata', 'cemiterio', 'cerro'], ...mudar }), 'coracaoDoJarau')
  const escolher = (c: Campanha, cartaId: string) => agir(agir(c, { tipo: 'escolherCarta', cartaId }), { tipo: 'continuar' })
  it('Senhor do Jarau, A Verdade de Tomás e Traidor vêm das escolhas', () => {
    expect(escolher(noCerro({}), 'aceitarPacto').final!.id).toBe('senhorDoJarau')
    expect(escolher(noCerro({}), 'verdade').final!.id).toBe('verdadeDeTomas')
    expect(escolher(abrir(noCerro({}), 'bocaDoJarau'), 'entregarRonda').final!.id).toBe('traidor')
  })
  it('Guardião com companheiros vivos, Último Caçador se só o jogador ficou de pé', () => {
    const c = batalhaCom(noCerro({}), 'general')
    expect(terminar(c, 'vitoria').final!.id).toBe('guardiao')
    const so = terminar(c, 'vitoria', (b) => { for (const f of b.combatentes) if (['bento', 'cota'].includes(f.id)) f.estado = 'caido' })
    expect(so.final!.id).toBe('ultimoCacador')
    expect(so.final!.epilogos).toHaveLength(3)
  })
})

describe('campanhas inteiras no automático', () => {
  it('sessenta campanhas terminam, sem estado inválido e com finais variados', () => {
    const finais = new Set<string>()
    for (let semente = 1; semente <= 60; semente++) {
      const classe = CLASSES_INICIAIS[semente % 6]!
      const fim = jogarCampanha({ semente: semente * 101, personagem: { nome: 'Teste', classe, aparencia: APARENCIA_INICIAL[classe] } }, (c) => {
        for (const v of Object.values(c.recursos)) expect(v).toBeGreaterThanOrEqual(0)
        for (const i of c.integrantes) for (const [nome, v] of Object.entries(i.atributos)) {
          expect(Number.isFinite(v)).toBe(true)
          expect(v).toBeGreaterThanOrEqual(0)
          if (nome !== 'vitalidade') expect(v).toBeLessThanOrEqual(100)
        }
        if (c.fase === 'evento') expect(c.evento!.escolhas).toHaveLength(3)
        expect(c.integrantes[0]!.estado).toBe('ativo')
      })
      expect(JSON.parse(JSON.stringify(fim))).toEqual(fim)
      finais.add(fim.final!.id)
    }
    expect(finais.size).toBeGreaterThanOrEqual(4)
  }, 60000)
  it('a mesma semente conta a mesma história', () => {
    expect(jogarCampanha({ semente: 42 })).toEqual(jogarCampanha({ semente: 42 }))
  })
  it('sorteia primeiro os eventos que o jogador nunca viu', () => {
    const c = noAcampamento({ hora: 8 })
    const vistos = Object.values(EVENTOS).filter((e) => e.tipo === 'aleatorio' && !['temporal', 'criancaNoPoco'].includes(e.id)).map((e) => e.id)
    const depois = agir({ ...c, legado: { ...c.legado, eventosVistos: vistos } }, { tipo: 'viajar', regiaoId: 'estancia' })
    expect([depois.evento!.id, depois.fila[0]].sort()).toEqual(['criancaNoPoco', 'temporal'])
  })
})
