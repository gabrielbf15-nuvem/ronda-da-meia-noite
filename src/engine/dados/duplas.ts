import type { Dupla } from '../tipos'

const FURIA_MS = 8000

/** Duas cartas que, jogadas em sequência, rendem um efeito extra. Os números são ponto de partida. */
export const DUPLAS: Dupla[] = [
  { id: 'boleadaCerteira', nome: 'Boleada Certeira', primeira: 'lacoDeCouro', segunda: 'cargaFarroupilha',
    descricao: 'O alvo laçado recebe 60% mais dano', noAlvoDaPrimeira: true,
    efeitos: [{ tipo: 'vulneravel', alvo: 'inimigoFoco', vezes: 1.6, ms: FURIA_MS }] },
  { id: 'tiroParado', nome: 'Tiro Parado', primeira: 'lacoDeCouro', segunda: 'balaDePrata',
    descricao: 'O próximo tiro não erra e causa 50% mais dano', efeitos: [{ tipo: 'tiroCerteiro', vezes: 1.5 }] },
  { id: 'prataBenta', nome: 'Prata Benta', primeira: 'rezaAntiga', segunda: 'balaDePrata',
    descricao: 'Mais 40% de dano contra criaturas por oito segundos',
    efeitos: [{ tipo: 'forca', alvo: 'aliados', vezes: 1.4, ms: FURIA_MS, so: 'contraSobrenatural' }] },
  { id: 'gritoDeQuerencia', nome: 'Grito de Querência', primeira: 'mateCompartilhado', segunda: 'cargaFarroupilha',
    descricao: 'Todos ganham 10 de coragem', efeitos: [{ tipo: 'coragem', alvo: 'aliados', valor: 10 }] },
  { id: 'vigilia', nome: 'Vigília', primeira: 'mateCompartilhado', segunda: 'rezaAntiga',
    descricao: 'Escudo de 15 para todos', efeitos: [{ tipo: 'escudo', alvo: 'aliados', valor: 15 }] },
  { id: 'penitencia', nome: 'Penitência', primeira: 'sangueDoJarau', segunda: 'rezaAntiga',
    descricao: 'Tira metade da corrupção que o Sangue deu', efeitos: [{ tipo: 'corrupcao', alvo: 'aliados', valor: -4.5 }] },
  { id: 'lutoAGalope', nome: 'Luto a Galope', primeira: 'promessaDeVinganca', segunda: 'cargaFarroupilha',
    descricao: 'Mais 10% de dano por companheiro caído, até 30%',
    efeitos: [{ tipo: 'forca', alvo: 'aliados', vezes: 1.1, ms: FURIA_MS, so: 'porMorte', maximo: 1.3 }] },
  { id: 'furiaMaldita', nome: 'Fúria Maldita', primeira: 'sangueDoJarau', segunda: 'promessaDeVinganca',
    descricao: 'Mais 50% de dano por oito segundos e 5 de corrupção para todos',
    efeitos: [{ tipo: 'forca', alvo: 'aliados', vezes: 1.5, ms: FURIA_MS }, { tipo: 'corrupcao', alvo: 'aliados', valor: 5 }] },
]
/** Quantas escolhas a segunda carta pode demorar para a dupla ainda valer. */
export const PRAZO_DA_DUPLA = 3
