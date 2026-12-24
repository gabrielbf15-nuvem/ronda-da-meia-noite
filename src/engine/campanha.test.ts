import { describe, expect, it } from 'vitest'
import type { Batalha, Campanha, EventoAberto } from './tipos'
import { agir, destinosPossiveis, falasDaFogueira, novaCampanha } from './campanha'
import { EVENTOS } from './dados/eventos'
import { passarHoras } from './efeitos'
import { criarIntegrante } from './integrantes'
import { APARENCIA_INICIAL, CLASSES_INICIAIS } from './protagonista'
import { PERFIL_VAZIO } from './salvar'
import { jogarBatalha, jogarCampanha } from './simulador'

const abrir = (c: Campanha, id: string): Campanha => {
  const e = EVENTOS[id]!
  const evento: EventoAberto = { id, titulo: e.titulo, tipo: e.tipo, texto: e.texto, fala: null, escolhas: e.escolhas }
  return { ...c, fase: 'evento', evento }
}
/** Já na Ronda, de dia, no acampamento, com Bento e Dona Sinhá. */
const noAcampamento = (mudar: Partial<Campanha> = {}): Campanha => {
  const c = novaCampanha({ semente: 5 })
  return {
    ...c, fase: 'acampamento', hora: 9, evento: null, fila: [], marcas: ['encontrouTomas'], batalhas: 5,
    integrantes: [...c.integrantes, criarIntegrante('bento'), criarIntegrante('sinha')], ...mudar,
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
    c = agir(agir(c, { tipo: 'escolherCarta', cartaId: 'sentarSinha' }), { tipo: 'continuar' })
    expect(c.fase).toBe('acampamento')
    expect(c.integrantes.map((i) => i.id)).toEqual(['protagonista', 'sinha'])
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
  it('o jogador que vira criatura e cai volta ferido, com trauma', () => {
    const c = terminar(batalhaCom(noAcampamento(), 'lobisomem'), 'vitoria', (b) =>
      Object.assign(b.combatentes.find((f) => f.id === 'protagonista')!, { criatura: 'transformado', lado: 'inimigo', corrupcao: 100, estado: 'caido', vida: 0 }))
    expect(c.integrantes[0]).toMatchObject({ estado: 'ativo', atributos: { vitalidade: 1, corrupcao: 90 } })
    expect(c.integrantes[0]!.traumas).toHaveLength(1)
    expect(c.final).toBeNull()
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

describe('amizades e rixas', () => {
  const vencer = (c: Campanha) => terminar(batalhaCom(c, 'lobisomem'), 'vitoria')
  it('três batalhas lado a lado criam laço, com o motivo no diário', () => {
    let c = noAcampamento()
    for (let n = 0; n < 3; n++) c = vencer({ ...c, fase: 'acampamento' })
    expect(c.lacos).toHaveLength(1)
    expect(c.diario.some((d) => d.texto.includes('três batalhas lado a lado'))).toBe(true)
  })
  it('discordar de uma escolha pode criar rixa leve, e dois mates resolvem', () => {
    let rixa: Campanha | undefined
    for (let semente = 1; semente <= 30 && !rixa; semente++) {
      // Dona Sinhá é devota; revirar os mortos ofende.
      const c = agir(abrir(noAcampamento({ semente }), 'batalhaSemFim'), { tipo: 'escolherCarta', cartaId: 'revirarMortos' })
      if (c.rixas.length) rixa = c
    }
    expect(rixa!.rixas[0]).toMatchObject({ a: 'sinha', b: 'bento', grave: false })
    const mate = (c: Campanha) => agir({ ...c, fase: 'acampamento' }, { tipo: 'tomarMate' })
    expect(mate(rixa!).rixas).toHaveLength(1)
    expect(mate(mate(rixa!)).rixas).toHaveLength(0)
  })
  const grave = () => terminar(batalhaCom(noAcampamento({ batalhas: 0, semente: 3 }), 'lobisomem'), 'vitoria', (b) => {
    b.combatentes.find((f) => f.id === 'bento')!.estado = 'caido'
    b.combatentes.find((f) => f.id === 'sinha')!.estado = 'fugiu'
  })
  it('abandonar alguém no chão cria rixa grave, que o mate não resolve e o evento sim', () => {
    let c = grave()
    expect(c.rixas[0]).toMatchObject({ grave: true })
    for (let n = 0; n < 3; n++) c = agir({ ...c, fase: 'acampamento' }, { tipo: 'tomarMate' })
    expect(c.rixas).toHaveLength(1)
    c = agir({ ...c, fase: 'acampamento' }, { tipo: 'viajar', regiaoId: 'estancia' })
    expect(c.evento).toMatchObject({ id: 'umDosDois', texto: expect.stringContaining('Bento Ferraz') })
    c = agir(c, { tipo: 'escolherCarta', cartaId: 'mandarEmbora' })
    expect(c.rixas).toHaveLength(0)
    expect(c.integrantes.filter((i) => i.estado === 'partiu')).toHaveLength(1)
  })
  it('discordar de novo pode tornar a rixa grave', () => {
    const leve = { a: 'bento', b: 'sinha', grave: false, mates: 0, motivo: '' }
    const rixas = Array.from({ length: 60 }, (_, semente) =>
      agir(abrir(noAcampamento({ semente, rixas: [leve] }), 'batalhaSemFim'), { tipo: 'escolherCarta', cartaId: 'revirarMortos' }))
    const graves = rixas.filter((c) => c.rixas[0]!.grave)
    expect(graves.length).toBeGreaterThan(0)
    expect(graves.length).toBeLessThan(30)
    for (const c of graves) expect(c.agendados.map((x) => x.evento)).toContain('umDosDois')
  })
  it('com duas rixas graves, resolver uma deixa a outra marcada', () => {
    const rixa = (a: string, b: string) => ({ a, b, grave: true, mates: 0, motivo: '' })
    for (const cartaId of ['mandarEmbora', 'dueloDeFaca']) {
      const base = noAcampamento({ rixas: [rixa('bento', 'sinha'), rixa('gumercindo', 'inacio')] })
      base.integrantes.push(criarIntegrante('gumercindo'), criarIntegrante('inacio'))
      const c = agir(abrir(base, 'umDosDois'), { tipo: 'escolherCarta', cartaId })
      expect(c.rixas).toHaveLength(1)
      expect(c.agendados.map((x) => x.evento)).toContain('umDosDois')
    }
  })
  it('quem o jogador manda embora não aparece como quem fugiu', () => {
    const c = agir(abrir(grave(), 'umDosDois'), { tipo: 'escolherCarta', cartaId: 'mandarEmbora' })
    expect(c.diario.some((d) => d.texto.includes('foi embora para a rixa acabar'))).toBe(true)
    expect(c.diario.some((d) => d.texto.includes('sem se despedir'))).toBe(false)
  })
  it('à noite, a corrupção que já entrou cresce', () => {
    const noite = (corrupcao: number) => {
      const c = noAcampamento({ hora: 20 })
      c.integrantes[1]!.atributos.corrupcao = corrupcao
      passarHoras(c, 2)
      return c.integrantes[1]!.atributos.corrupcao - corrupcao
    }
    expect(noite(10)).toBe(0)
    expect(noite(30)).toBeCloseTo(1.6)
    expect(noite(70)).toBeCloseTo(3.2)
  })
  it('perder quem tem laço custa 25 de coragem', () => {
    for (let semente = 1; semente <= 40; semente++) {
      const c = batalhaCom(noAcampamento({ semente, lacos: [{ a: 'bento', b: 'sinha', motivo: '' }] }), 'lobisomem')
      const depois = terminar(c, 'vitoria', (b) => Object.assign(b.combatentes[1]!, { estado: 'caido', vida: 0 }))
      if (depois.integrantes[1]!.estado !== 'morto') continue
      // Os 6 vêm da vitória.
      expect(depois.integrantes[2]!.atributos.coragem).toBe(c.integrantes[2]!.atributos.coragem - 25 + 6)
      expect(depois.lacos).toEqual([])
      return
    }
    throw new Error('Bento não morreu em nenhuma das tentativas')
  })
})

describe('noites mais longas', () => {
  it('cada nível soma a sua regra', () => {
    expect(novaCampanha({ nivel: 2 }).recursos).toMatchObject({ comida: 8, erva: 2 })
    expect(() => agir(noAcampamento({ hora: 17, nivel: 3 }), { tipo: 'comprarItem', itemId: 'poncho' })).toThrow('De noite')
    const inimigos = (mudar: Partial<Campanha>, encontro = 'lobisomem') =>
      batalhaCom(noAcampamento({ dia: 5, ...mudar }), encontro).batalha!.combatentes.filter((f) => f.lado === 'inimigo')
    expect(inimigos({ nivel: 4 })).toHaveLength(inimigos({ nivel: 3 }).length + 1)
    expect(inimigos({ nivel: 4 }, 'mula')).toHaveLength(1)
    const caidos = [{ nome: 'Sete', classe: 'rastreador' as const, causa: '' }]
    expect(inimigos({ nivel: 5, caidos }, 'general').map((f) => f.nome)).toContain('Sete')
  })
  it('na Primeira Ronda ninguém morre nas primeiras batalhas', () => {
    for (let semente = 1; semente <= 30; semente++) {
      const c = terminar(batalhaCom(noAcampamento({ semente, batalhas: 1 }), 'lobisomem'), 'vitoria', (b) => Object.assign(b.combatentes[1]!, { estado: 'caido', vida: 0 }))
      expect(c.integrantes[1]!.estado).toBe('ativo')
    }
  })
  it('só abre o nível que o perfil liberou', () => {
    expect(() => novaCampanha({ nivel: 2, perfil: PERFIL_VAZIO })).toThrow('ainda não foi liberada')
  })
})

describe('lembranças de outras campanhas', () => {
  const perfil = { ...PERFIL_VAZIO, ultimoFinal: 'guardiao' as const, segredos: ['lugarVago'], caidos: [{ nome: 'Cirilo', classe: 'payador' as const, causa: 'Caiu em "Dois Uivos"' }] }
  it('Tomás comenta o final anterior e os caídos viram causo', () => {
    expect(falasDaFogueira(novaCampanha())).toEqual([])
    const falas = falasDaFogueira(novaCampanha({ perfil }))
    expect(falas[0]!.quem).toBe('Tomás')
    expect(falas[1]!.texto).toContain('Cirilo')
  })
  it('um caído pode voltar entre os Esquecidos com o mesmo nome', () => {
    const nomes = new Set<string>()
    for (let semente = 1; semente <= 20; semente++) {
      const c = noAcampamento({ semente, legado: { eventosVistos: [], ultimoFinal: null, caidos: perfil.caidos } })
      for (const f of batalhaCom(c, 'mortosDoCampo').batalha!.combatentes) nomes.add(f.nome)
    }
    expect(nomes).toContain('Cirilo')
  })
  it('Lugar Vago entra na coleção; quem volta por ela perde laços e lembranças', () => {
    expect(novaCampanha({ perfil }).colecao).toContain('lugarVago')
    let c = noAcampamento({ colecao: ['lugarVago'], lacos: [{ a: 'bento', b: 'sinha', motivo: '' }] })
    Object.assign(c.integrantes[1]!, { confianca: 90, conversas: 3 })
    c = batalhaCom(c, 'lobisomem')
    c = terminar(c, 'vitoria', (b) => { b.esqueceram.push('bento'); b.gastas.push('lugarVago') })
    // Volta ao valor inicial, 50, e ganha os 2 da vitória.
    expect(c.integrantes[1]).toMatchObject({ confianca: 52, conversas: 0 })
    expect(c.lacos).toEqual([])
    expect(c.colecao).toEqual([])
  })
})

describe('armadilha', () => {
  it('gasta munição e fere os inimigos só na próxima batalha', () => {
    const c = noAcampamento()
    const com = agir(c, { tipo: 'prepararArmadilha' })
    expect(com.recursos.municao).toBe(c.recursos.municao - 4)
    const lobo = (x: Campanha) => batalhaCom(x, 'lobisomem')
    expect(lobo(com).batalha!.combatentes.at(-1)!.vida).toBeLessThan(lobo(c).batalha!.combatentes.at(-1)!.vida)
    expect(lobo(com).marcas).not.toContain('armadilha')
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
    const so = terminar(c, 'vitoria', (b) => { for (const f of b.combatentes) if (['bento', 'sinha'].includes(f.id)) f.estado = 'caido' })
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
