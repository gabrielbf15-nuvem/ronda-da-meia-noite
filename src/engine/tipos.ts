/**
 * Contrato entre as regras do jogo (src/engine) e a interface.
 * Tudo aqui é JSON puro: dá para salvar, copiar e comparar sem conversão.
 */

import type { Aparencia } from './protagonista'

// ---------------------------------------------------------------- cartas

export type CategoriaCarta =
  | 'narrativa' | 'combate' | 'estrategia' | 'sobrevivencia'
  | 'recrutamento' | 'sobrenatural' | 'destino' | 'equipamento'

export type Raridade = 'comum' | 'incomum' | 'rara' | 'epica' | 'lendaria' | 'amaldicoada'

/** Onde a carta pode ser jogada. As de destino são passivas: ativam sozinhas. */
export type UsoCarta = 'batalha' | 'acampamento' | 'passiva'

export interface Carta {
  id: string
  nome: string
  categoria: CategoriaCarta
  raridade: Raridade
  /** Duas ou três frases curtas para o corpo da carta. */
  linhas: string[]
  /** Nome do ícone em game-icons.net (CC BY 3.0). */
  icone: string
  usos: UsoCarta[]
  /** Pago ao jogar em batalha. A energia sai de quem tiver mais. */
  custo?: { energia?: number; municao?: number }
  efeitosBatalha?: EfeitoBatalha[]
  efeitos?: Efeito[]
  /** Some da coleção depois de usada. */
  consumivel?: boolean
  /** Só aparece depois de descoberta; o Baralho não deve mostrá-la antes. */
  secreta?: boolean
  /** Só se ganha na história; não sai nas recompensas de batalha. */
  premio?: boolean
}

/** Duas cartas que combinam se a segunda sair em até três escolhas depois da primeira. */
export interface Dupla {
  id: string
  nome: string
  primeira: string
  segunda: string
  descricao: string
  efeitos: EfeitoBatalha[]
  noAlvoDaPrimeira?: boolean
}

// ---------------------------------------------------------------- personagens

export type ClasseId =
  | 'lanceiro' | 'benzedeira' | 'payador' | 'rastreador' | 'domador' | 'missioneiro'
  | 'mascate' | 'guerrilheiro' | 'atirador' | 'tropeiro' | 'desertor' | 'ocultista'

export type AtributoId = 'vitalidade' | 'energia' | 'sanidade' | 'coragem' | 'corrupcao'
/** De 0 a 100, menos vitalidade, que vai até `vitalidadeMax`. */
export type Atributos = Record<AtributoId, number>

export interface Classe {
  id: ClasseId
  nome: string
  especialidade: string
  icone: string
  habilidade: { nome: string; descricao: string; recargaMs: number; energia: number; efeitos: EfeitoBatalha[] }
  vitalidade: number
  dano: number
  /** Distância de ataque, na mesma escala de `x` (0 a 1). */
  alcance: number
  intervaloMs: number
  /** Gasta munição da Ronda a cada tiro. */
  usaMunicao: boolean
  tipoDano: TipoDano
}

/** De que jeito a pessoa vê o mundo. Decide do que ela discorda. */
export type Temperamento = 'compassivo' | 'pratico' | 'valente' | 'devoto'

/** `retrato` é o id da pintura de quem fala, quando existe uma. */
export interface Fala { quem: string; texto: string; retrato?: string }

export interface Personagem {
  temperamento: Temperamento
  id: string
  nome: string
  /** O que a pessoa é, no gênero dela: "domadora", "tropeiro". */
  papel: string
  classe: ClasseId
  bio: string
  /** Falas ditas em volta da fogueira, em ordem. */
  falas: string[]
  custo: number
  epilogos: { vivo: string; morto: string; corrompido: string }
}

export type EstadoIntegrante = 'ativo' | 'morto' | 'partiu' | 'transformado'
export type FaixaCorrupcao = 'normal' | 'sussurros' | 'poderes' | 'alteracoes' | 'descontrole' | 'criatura'

export interface Integrante {
  id: string
  nome: string
  classe: ClasseId
  estado: EstadoIntegrante
  atributos: Atributos
  vitalidadeMax: number
  /** 0 a 100. Abaixo de 15 pode abandonar a Ronda. */
  confianca: number
  traumas: TraumaId[]
  /** Quantas partes do passado o Homem do Lampião já levou. */
  esquecimentos: number
  equipamento: Record<Encaixe, string | null>
  conversas: number
  /** Personagem criado pelo jogador: não morre nem abandona a Ronda. */
  protagonista?: boolean
  aparencia?: Aparencia
}

export type TraumaId = 'tremor' | 'pesadelos' | 'medoDoFogo' | 'desconfianca'
export interface Trauma { id: TraumaId; nome: string; descricao: string }

// ---------------------------------------------------------------- itens e acampamento

export type Encaixe = 'arma' | 'montaria' | 'acessorio'
export interface Item {
  id: string
  nome: string
  encaixe: Encaixe
  descricao: string
  icone: string
  preco: number
  dano?: number
  vitalidade?: number
  tipoDano?: TipoDano
  /** Reduz a perda de coragem e de sanidade (0,2 = 20%). */
  firmeza?: number
  /** Multiplica o dano do primeiro ataque. */
  investida?: number
  /** Só se acha na história; a barraca e o curral não vendem. */
  raro?: boolean
}

export type RecursoId = 'moedas' | 'comida' | 'erva' | 'municao' | 'prata' | 'ervasMedicinais'
export type Recursos = Record<RecursoId, number>

export type MelhoriaId = 'barraca' | 'curral' | 'altar' | 'paiol' | 'cozinha'
export interface Melhoria { id: MelhoriaId; nome: string; descricao: string; icone: string; precos: number[] }

export type FaccaoId = 'povo' | 'imperiais' | 'farroupilhas'

// ---------------------------------------------------------------- mapa

export type LocalId =
  | 'estancia' | 'vila' | 'acampamentoFarroupilha' | 'mata' | 'igreja'
  | 'campoDeBatalha' | 'cemiterio' | 'passoDoRio' | 'cerro'
export type AreaId = 'campos' | 'ruinas' | 'jarau'

/** Um ponto do mapa. `x` e `y` vão de 0 a 1 sobre o pergaminho. */
export interface Regiao {
  id: LocalId
  nome: string
  area: AreaId
  chamada: string
  perigo: 1 | 2 | 3 | 4 | 5
  horasDeViagem: number
  x: number
  y: number
  /** Para onde se pode ir a partir daqui. */
  ligacoes: LocalId[]
  /** Evento da missão principal do lugar. */
  missao: string
  icone: string
}

// ---------------------------------------------------------------- efeitos fora da batalha

export type AlvoEfeito = 'todos' | 'aleatorio' | 'maisFerido' | 'maisCorrompido' | 'escolhido' | 'daRixa'

export type Efeito =
  | { tipo: 'recurso'; recurso: RecursoId; valor: number }
  | { tipo: 'reputacao'; faccao: FaccaoId; valor: number }
  | { tipo: 'atributo'; alvo: AlvoEfeito; atributo: AtributoId; valor: number }
  | { tipo: 'confianca'; alvo: AlvoEfeito; valor: number }
  | { tipo: 'marca'; marca: string }
  | { tipo: 'carta'; carta: string }
  | { tipo: 'recrutar'; personagem: string }
  | { tipo: 'item'; item: string }
  | { tipo: 'agendar'; evento: string; viagens: number }
  | { tipo: 'batalha'; encontro: string }
  | { tipo: 'tempo'; horas: number }
  /** Leva o relógio até a próxima vez que der essa hora. */
  | { tipo: 'ateAHora'; hora: number }
  | { tipo: 'ameaca'; valor: number }
  | { tipo: 'pista'; sobre: 'tomas' | 'general'; valor: number }
  | { tipo: 'trauma'; alvo: AlvoEfeito }
  | { tipo: 'curarTrauma'; alvo: AlvoEfeito }
  | { tipo: 'esquecer' }
  | { tipo: 'ressuscitar' }
  | { tipo: 'final'; final: FinalId }
  | { tipo: 'rixaResolvida' }
  /** Um dos dois da rixa grave vai embora. */
  | { tipo: 'rixaSeparada' }
  /** Um animal passa a andar com a Ronda. */
  | { tipo: 'bicho'; bicho: BichoId; nome: string }
  | { tipo: 'confiancaDe'; personagem: string; valor: number }

export type Condicao =
  | { tipo: 'marca'; marca: string; ausente?: boolean }
  | { tipo: 'cartaDestino'; carta: string }
  | { tipo: 'classe'; classe: ClasseId }
  | { tipo: 'recurso'; recurso: RecursoId; minimo: number }
  | { tipo: 'pistas'; sobre: 'tomas' | 'general'; minimo: number }
  | { tipo: 'noite'; valor: boolean }
  | { tipo: 'integrantes'; exatos?: number; minimo?: number }
  | { tipo: 'corrupcao'; minimo: number }
  | { tipo: 'morto' }
  /** A pessoa nunca fez parte desta Ronda. */
  | { tipo: 'desconhecido'; personagem: string }
  /** A pessoa está na Ronda agora. */
  | { tipo: 'presente'; personagem: string }
  | { tipo: 'bicho'; bicho: BichoId }

// ---------------------------------------------------------------- eventos

export interface Desfecho {
  /** Chance relativa entre os desfechos possíveis da mesma escolha. */
  peso: number
  /** Peso somado se a Ronda tiver alguém desta classe. */
  bonusClasse?: { classe: ClasseId; peso: number }
  se?: Condicao
  texto: string
  efeitos: Efeito[]
}

export interface Escolha {
  id: string
  nome: string
  categoria: CategoriaCarta
  raridade: Raridade
  linhas: string[]
  icone: string
  /** Quem não gosta desta escolha. Pode nascer uma rixa daí. Sem isso, ninguém reclama. */
  discorda?: Temperamento
  se?: Condicao
  desfechos: Desfecho[]
}

export type BichoId = 'ovelheiro'
/** Um animal que anda com a Ronda. O nome é o jogador que escolhe. */
export interface Bicho { id: BichoId; nome: string }

export interface Evento {
  id: string
  titulo: string
  /** `secundaria`: missão opcional de um lugar. `historia`: de um companheiro. `sonho`: os sonhos de 1828. */
  tipo: 'missao' | 'aleatorio' | 'consequencia' | 'secundaria' | 'historia' | 'sonho'
  texto: string
  fala?: Fala
  /** Hora em que a cena acontece (0 a 23), quando o texto diz a hora. O relógio anda até ela. */
  hora?: number
  se?: Condicao[]
  areas?: AreaId[]
  peso?: number
  escolhas: Escolha[]
}

/** O evento aberto na tela, com as três cartas já sorteadas. */
export interface EventoAberto {
  id: string
  titulo: string
  tipo: Evento['tipo']
  texto: string
  fala: Fala | null
  /**
   * Sempre três. `ajuda` diz qual classe presente melhora as chances;
   * `bloqueada` diz por que a carta aparece apagada e não pode ser escolhida;
   * `desagrada` diz quem da Ronda é contra.
   */
  escolhas: (Omit<Escolha, 'desfechos' | 'se' | 'discorda'> & { ajuda?: string; bloqueada?: string; desagrada?: string })[]
}

/** O que aconteceu depois da escolha. Mostrar na fase 'consequencia'. */
export interface Consequencia {
  titulo: string
  texto: string
  /** Mudanças já aplicadas, prontas para exibir: "Moedas +20", "Perdeu Dona Sinhá". */
  mudancas: { texto: string; bom: boolean }[]
  /** Por que deu nisso, quando uma classe pesou na sorte. */
  motivo?: string
}

// ---------------------------------------------------------------- batalha

export type TipoDano = 'comum' | 'fogo' | 'sagrado' | 'prata' | 'sombrio'
export type FormacaoId = 'linha' | 'cunha' | 'circulo' | 'emboscada' | 'retirada' | 'fogueira'
export type Fileira = 'frente' | 'meio' | 'retaguarda'
export type EstrategiaId = 'cautela' | 'equilibrio' | 'furia'

export interface Formacao { id: FormacaoId; nome: string; vantagem: string; icone: string }

export type CriaturaId =
  | 'lobisomem' | 'corpoSeco' | 'bruxa' | 'esquecido' | 'boitata' | 'cavaleiroSemRosto'
  | 'soldado' | 'cacador' | 'mula' | 'general' | 'transformado'

export interface Tradicao { texto: string; fonte: { nome: string; url: string } }

export interface Criatura {
  id: CriaturaId
  nome: string
  tipo: 'criatura' | 'humano' | 'chefe'
  mecanica: string
  /** Como o jogo apresenta a criatura. Texto de ficção. */
  lenda: string
  /** O que o povo conta, com a fonte. Sem isso, é criação do jogo. */
  tradicao?: Tradicao
  icone: string
  sobrenatural: boolean
  vitalidade: number
  dano: number
  alcance: number
  intervaloMs: number
  velocidade: number
  tipoDano: TipoDano
  /** Coragem tirada do alvo a cada golpe. */
  medo: number
  /** Multiplicador por tipo de dano recebido; ausente vale 1. */
  resistencias?: Partial<Record<TipoDano, number>>
}

export type AlvoBatalha = 'aliados' | 'inimigos' | 'aliadoMaisFerido' | 'inimigoFoco' | 'quemUsa'

export type EfeitoBatalha =
  | { tipo: 'dano'; alvo: AlvoBatalha; valor: number; tipoDano: TipoDano }
  | { tipo: 'curar'; alvo: AlvoBatalha; valor: number }
  | { tipo: 'coragem'; alvo: AlvoBatalha; valor: number }
  | { tipo: 'sanidade'; alvo: AlvoBatalha; valor: number }
  | { tipo: 'energia'; alvo: AlvoBatalha; valor: number }
  | { tipo: 'corrupcao'; alvo: AlvoBatalha; valor: number }
  | { tipo: 'escudo'; alvo: AlvoBatalha; valor: number }
  | { tipo: 'imobilizar'; alvo: AlvoBatalha; ms: number }
  | { tipo: 'forca'; alvo: AlvoBatalha; vezes: number; ms: number; so?: 'montados' | 'contraSobrenatural' | 'porMorte'; maximo?: number }
  | { tipo: 'converter'; alvo: AlvoBatalha; tipoDano: TipoDano; ms: number }
  | { tipo: 'vulneravel'; alvo: AlvoBatalha; vezes: number; ms: number }
  | { tipo: 'proteger'; ms: number }
  | { tipo: 'focar'; ms: number }
  | { tipo: 'apagarFogo' }
  | { tipo: 'municao'; valor: number }
  | { tipo: 'levantar' }
  /** Levanta um companheiro com metade da vida e o corrompe; ele esquece a campanha. */
  | { tipo: 'lugarVago' }
  | { tipo: 'tiroCerteiro'; vezes: number }
  | { tipo: 'fugir' }

export interface Combatente {
  id: string
  nome: string
  lado: 'ronda' | 'inimigo'
  /** Um dos dois está sempre preenchido. */
  classe: ClasseId | null
  criatura: CriaturaId | null
  /** Integrante correspondente na campanha. */
  integranteId: string | null
  chefe: boolean
  vida: number
  vidaMax: number
  escudo: number
  energia: number
  coragem: number
  sanidade: number
  corrupcao: number
  /** 0 é a ponta da Ronda, 1 a do inimigo. */
  x: number
  /** Profundidade no cenário, de 0 (fundo) a 4 (perto da câmera). */
  faixa: number
  estado: 'lutando' | 'caido' | 'fugiu'
  acao: 'parado' | 'andando' | 'atacando' | 'imobilizado' | 'apavorado'
  montado: boolean
  alvoId: string | null
  /** Uso interno do motor. */
  i: {
    dano: number; alcance: number; intervaloMs: number; velocidade: number; tipoDano: TipoDano
    medo: number; firmeza: number; investida: number; usaMunicao: boolean; sobrenatural: boolean
    proximoAtaque: number; proximaHabilidade: number; proximoPoder: number; imobilizadoAte: number
    protetorAte: number; focoAte: number; levantou: boolean; golpes: number
    traumas: TraumaId[]
    fileira: Fileira; recuando: boolean; ultimoFogo: number
    mods: { tipo: 'forca' | 'vulneravel' | 'converter'; vezes: number; ate: number; so?: string; tipoDano?: TipoDano }[]
  }
}

export type EventoBatalha =
  | { tipo: 'ataque'; de: string; para: string; tipoDano: TipoDano; aDistancia: boolean }
  | { tipo: 'dano'; alvo: string; valor: number; tipoDano: TipoDano; critico: boolean }
  | { tipo: 'cura'; alvo: string; valor: number }
  | { tipo: 'errou'; de: string; para: string }
  | { tipo: 'medo'; alvo: string; reacao: 'recusou' | 'fugiu' | 'alucinou' | 'atacouCompanheiro' }
  | { tipo: 'habilidade'; de: string; nome: string }
  | { tipo: 'carta'; cartaId: string }
  | { tipo: 'dupla'; id: string; nome: string }
  | { tipo: 'laco'; de: string; para: string }
  | { tipo: 'destino'; cartaId: string; texto: string }
  | { tipo: 'imobilizado'; alvo: string; ms: number }
  | { tipo: 'fogo'; x: number }
  | { tipo: 'invocacao'; id: string }
  | { tipo: 'levantou'; alvo: string }
  | { tipo: 'transformou'; alvo: string }
  | { tipo: 'queda'; alvo: string }
  | { tipo: 'fim'; resultado: ResultadoBatalha }

export type ResultadoBatalha = 'vitoria' | 'derrota' | 'fuga'

export interface Batalha {
  encontro: string
  titulo: string
  /** Semente própria: a mesma batalha com as mesmas cartas dá o mesmo resultado. */
  semente: number
  tempoMs: number
  noite: boolean
  formacao: FormacaoId
  estrategia: EstrategiaId
  combatentes: Combatente[]
  /** Fogo no chão: fere quem ficar perto. */
  fogos: { x: number; ate: number }[]
  municao: number
  compra: string[]
  descarte: string[]
  /** Cartas consumíveis jogadas, para sair da coleção. */
  gastas: string[]
  /** Aberta a cada ~5 s. Enquanto existir, o tempo corre a 10%. */
  escolha: {
    cartas: Carta[]
    restanteMs: number
    totalMs: number
    /** Por id de carta: a dupla que ela fecha se for jogada agora. */
    duplas: Record<string, string>
  } | null
  proximaEscolha: number
  fim: ResultadoBatalha | null
  /** O que aconteceu na última chamada de avancarBatalha ou jogarCarta. */
  eventos: EventoBatalha[]
  /** Sobra de tempo menor que um passo da simulação. */
  resto: number
  verdadeDoGeneral: boolean
  /** Os lanceiros do Caderno dos Nomes já carregaram nesta batalha. */
  cadernoUsado: boolean
  /** Cartas de destino que valem nesta batalha. */
  destino: string[]
  aceiro: boolean
  invocacoes: number
  escolhasFeitas: number
  jogadas: { carta: string; escolha: number; alvo: string | null }[]
  tiroCerteiro: number | null
  /** Pares de ids com laço; cada um protege o outro uma vez. */
  lacos: { a: string; b: string; usado: boolean }[]
  /** Quem voltou pelo Lugar Vago e não lembra da campanha. */
  esqueceram: string[]
}

export interface Encontro {
  id: string
  titulo: string
  texto: string
  inimigos: CriaturaId[]
  moedas: number
  /** Raridade mínima garantida em uma das cartas da recompensa. */
  premio: Raridade
}

export interface Nivel { id: NivelId; nome: string; regra: string }
export type NivelId = 1 | 2 | 3 | 4 | 5

/** `mates` conta as rodas de mate desde a briga; duas resolvem a rixa leve. */
export interface Rixa { a: string; b: string; grave: boolean; mates: number; motivo: string }
export interface Laco { a: string; b: string; motivo: string }

// ---------------------------------------------------------------- finais e campanha

export type FinalId =
  | 'guardiao' | 'ultimoCacador' | 'senhorDoJarau' | 'traidor' | 'verdadeDeTomas' | 'fogueiraApagada'
export interface Final { id: FinalId; nome: string; texto: string; secreto?: boolean; derrota?: boolean }

export type Fase =
  | 'acampamento' | 'mapa' | 'evento' | 'consequencia' | 'preparacao' | 'batalha' | 'recompensa' | 'final'

export interface Campanha {
  versao: 1
  /** Fixo durante a campanha inteira. */
  id: number
  semente: number
  nivel: NivelId
  fase: Fase
  dia: number
  /** 0 a 23. É noite das 19h às 5h. */
  hora: number
  /** 0 a 100. Sobe com os dias e fortalece os inimigos. */
  ameaca: number
  local: LocalId
  percurso: LocalId[]
  integrantes: Integrante[]
  bichos: Bicho[]
  recursos: Recursos
  reputacao: Record<FaccaoId, number>
  /** Ids das cartas que a Ronda possui; pode repetir. */
  colecao: string[]
  /** O Baralho do Destino: cartas permanentes das decisões tomadas. */
  destino: string[]
  itens: string[]
  melhorias: Record<MelhoriaId, number>
  marcas: string[]
  pistas: { tomas: number; general: number }
  agendados: { evento: string; viagens: number }[]
  /** Eventos que ainda vêm antes de a viagem acabar. */
  fila: string[]
  vistos: string[]
  criaturasVistas: CriaturaId[]
  evento: EventoAberto | null
  consequencia: Consequencia | null
  /** Encontro que espera na preparação ou está em curso. */
  encontro: string | null
  batalha: Batalha | null
  /** `mudancas` traz o saldo da batalha: quem caiu, quem fugiu. */
  recompensa: { cartas: Carta[]; moedas: number; mudancas: Consequencia['mudancas'] } | null
  final: { id: FinalId; nome: string; texto: string; epilogos: { nome: string; texto: string }[] } | null
  diario: { dia: number; hora: number; texto: string }[]
  /** O Quinto Cavaleiro está ao fundo. Mostrar sem nenhum aviso. */
  quintoCavaleiro: boolean
  /** Cartas do acampamento já usadas desde o último descanso. */
  usadasHoje: string[]
  caidos: Caido[]
  lacos: Laco[]
  rixas: Rixa[]
  /** Batalhas que cada par venceu lado a lado. Chave: ids em ordem, com "+". */
  juntos: Record<string, number>
  batalhas: number
  /** O que veio de campanhas anteriores. */
  legado: { eventosVistos: string[]; caidos: Caido[]; ultimoFinal: FinalId | null }
}

export interface Caido { nome: string; classe: ClasseId; causa: string }

export type Acao =
  // acampamento
  | { tipo: 'descansar' }
  | { tipo: 'tomarMate' }
  | { tipo: 'conversar'; personagemId: string }
  | { tipo: 'rezar'; personagemId: string }
  | { tipo: 'recrutar'; personagemId: string }
  | { tipo: 'comprarItem'; itemId: string }
  | { tipo: 'comprarRecurso'; recurso: Exclude<RecursoId, 'moedas'> }
  | { tipo: 'equipar'; personagemId: string; itemId: string }
  | { tipo: 'desequipar'; personagemId: string; encaixe: Encaixe }
  | { tipo: 'melhorar'; melhoria: MelhoriaId }
  | { tipo: 'usarCarta'; cartaId: string; personagemId?: string }
  | { tipo: 'prepararArmadilha' }
  | { tipo: 'abrirMapa' }
  | { tipo: 'fecharMapa' }
  // mapa, evento e batalha
  | { tipo: 'viajar'; regiaoId: LocalId }
  | { tipo: 'escolherCarta'; cartaId: string }
  | {
      tipo: 'iniciarBatalha'
      integrantes: { id: string; fileira: Fileira }[]
      formacao: FormacaoId
      estrategia: EstrategiaId
      cartas: string[]
    }
  | { tipo: 'terminarBatalha'; batalha: Batalha }
  | { tipo: 'continuar' }

/** Lembrado entre campanhas. */
export interface Perfil {
  versao: 1
  criaturas: CriaturaId[]
  cartas: string[]
  finais: FinalId[]
  /** Campanhas terminadas. */
  campanhas: number
  eventos: string[]
  caidos: Caido[]
  ultimoFinal: FinalId | null
  /** Id da última campanha contada, para não contar duas vezes. */
  ultimaCampanha: number | null
  nivelLiberado: NivelId
  /** Cartas secretas já descobertas. */
  segredos: string[]
}
