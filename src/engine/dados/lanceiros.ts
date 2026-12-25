import type { Carta, Desfecho, Efeito, Encontro, Evento } from '../tipos'

// História dos Lanceiros Negros (Porongos, 14 de novembro de 1844).
// Cuidados que valem para qualquer mudança neste arquivo:
// - os lanceiros nunca são inimigos nem monstros, e não precisam ser salvos por ninguém;
// - a Ronda não muda o que aconteceu, só decide se os nomes serão lembrados;
// - os nomes e as falas são inventados, e nenhum personagem histórico fala;
// - o jogo não afirma que houve um trato: os historiadores divergem.

const sargento = (texto: string) => ({ quem: 'Sargento Damião', texto })
const agendar = (evento: string, viagens: number): Efeito => ({ tipo: 'agendar', evento, viagens })
const carta = (id: string): Efeito => ({ tipo: 'carta', carta: id })
const marca = (id: string): Efeito => ({ tipo: 'marca', marca: id })
const batalha: Efeito = { tipo: 'batalha', encontro: 'antesDeClarear' }
const todos = (atributo: 'coragem' | 'sanidade' | 'corrupcao', valor: number): Efeito =>
  ({ tipo: 'atributo', alvo: 'todos', atributo, valor })
const confianca = (valor: number): Efeito => ({ tipo: 'confianca', alvo: 'todos', valor })
const povo = (valor: number): Efeito => ({ tipo: 'reputacao', faccao: 'povo', valor })
const so = (texto: string, ...efeitos: Efeito[]): Desfecho[] => [{ peso: 1, texto, efeitos }]

export const EVENTOS_DOS_LANCEIROS: Evento[] = [
  {
    id: 'acampamentoSemFogo', titulo: 'O Acampamento sem Fogo', tipo: 'aleatorio',
    areas: ['ruinas'], peso: 3,
    se: [{ tipo: 'noite', valor: true }, { tipo: 'marca', marca: 'encontrouLanceiros', ausente: true }],
    texto: 'São lanceiros negros, mais de cem, de braçadeira vermelha e lança comprida. Afiam o ferro no escuro, sem acender fogo. As cartucheiras estão vazias. Um deles diz que é novembro de 1844. Pelas contas de vocês, ainda faltam anos.',
    fala: sargento('— Prometeram a liberdade no fim da guerra. Dizem que o fim está perto. Senta, que a noite é nossa.'),
    escolhas: [
      {
        id: 'ouvirNomes', nome: 'Ouvir os nomes', categoria: 'narrativa', raridade: 'rara', icone: 'conversation', discorda: 'pratico',
        linhas: ['Consome tempo', 'Conhece quem está ali', 'Eles vão lembrar de ti'],
        desfechos: [
          { peso: 1, bonusClasse: { classe: 'payador', peso: 2 },
            texto: 'Damião, Domingos, Firmino, Zacarias, Tibúrcio. Cada um diz o nome, de onde veio e o que vai fazer quando for livre. O payador guarda tudo de cor.',
            se: { tipo: 'classe', classe: 'payador' },
            efeitos: [{ tipo: 'tempo', horas: 2 }, todos('coragem', 10), marca('encontrouLanceiros'), agendar('madrugadaDosLanceiros', 1)] },
          { peso: 1,
            texto: 'Damião, Domingos, Firmino, Zacarias, Tibúrcio. Cada um diz o nome, de onde veio e o que vai fazer quando for livre. Um quer terra. Outro quer achar a mãe. Quando clareia, o capim está em pé, como se ninguém tivesse pisado ali.',
            efeitos: [{ tipo: 'tempo', horas: 2 }, todos('coragem', 6), marca('encontrouLanceiros'), agendar('madrugadaDosLanceiros', 1)] },
        ],
      },
      {
        id: 'repartirMunicao', nome: 'Repartir a munição', categoria: 'sobrevivencia', raridade: 'incomum', icone: 'powder-bag', discorda: 'pratico',
        linhas: ['Custa 8 de munição', 'Eles não pediram', 'Pode fazer diferença'],
        se: { tipo: 'recurso', recurso: 'municao', minimo: 8 },
        desfechos: so(
          'O sargento pesa o saquinho de pólvora na mão e olha para as barracas dos oficiais, do outro lado da sanga. — Recolheram a nossa hoje de tarde. Disseram que era para guardar. Ele não diz mais nada.',
          { tipo: 'recurso', recurso: 'municao', valor: -8 }, confianca(5),
          marca('encontrouLanceiros'), marca('repartiuMunicao'), agendar('madrugadaDosLanceiros', 1)),
      },
      {
        id: 'passarACuia', nome: 'Passar a cuia', categoria: 'sobrevivencia', raridade: 'comum', icone: 'shaking-hands', discorda: 'valente',
        linhas: ['Um mate, sem perguntas', 'Todos descansam um pouco'],
        desfechos: so(
          'A cuia dá a volta inteira, devagar. O mate está frio, porque não tem fogo. Ninguém reclama. O último a tomar agradece em nome da companhia.',
          { tipo: 'tempo', horas: 1 }, todos('sanidade', 6), todos('coragem', 4),
          marca('encontrouLanceiros'), agendar('madrugadaDosLanceiros', 1)),
      },
      {
        id: 'mostrarLanca', nome: 'Apresentar o Lanceiro', categoria: 'narrativa', raridade: 'epica', icone: 'spears', discorda: 'pratico',
        linhas: ['Precisa de um Lanceiro', 'Eles reconhecem os seus'],
        se: { tipo: 'classe', classe: 'lanceiro' },
        desfechos: so(
          'Damião corre o dedo pela lista da companhia, linha por linha, procurando o nome do lanceiro da Ronda. Não acha. — Que bom, ele diz. E fecha o caderno.',
          confianca(10), todos('coragem', 8), marca('encontrouLanceiros'), agendar('madrugadaDosLanceiros', 1)),
      },
      {
        id: 'seguirViagem', nome: 'Seguir viagem', categoria: 'destino', raridade: 'amaldicoada', icone: 'run', discorda: 'compassivo',
        linhas: ['Não perde tempo', 'Ninguém vai saber', 'Tu vais saber'],
        desfechos: so(
          'Vocês passam ao largo. O sargento levanta a mão, num aceno de quem já viu muita gente passar ao largo.',
          carta('nomesCalados'), confianca(-6), marca('encontrouLanceiros')),
      },
    ],
  },
  {
    id: 'madrugadaDosLanceiros', titulo: 'Antes de Clarear', tipo: 'consequencia', hora: 5,
    texto: 'O mesmo acampamento, a mesma noite. Falta pouco para o dia. Do lado de lá do cerro vem um tropel abafado, de quem enrolou pano nos cascos. Os lanceiros já estão de pé.',
    fala: sargento('— Eu sei o que vem. Não vim pedir que tu mude isso. Vim pedir que alguém conte.'),
    escolhas: [
      {
        id: 'lutarAoLado', nome: 'Lutar ao lado deles', categoria: 'combate', raridade: 'rara', icone: 'crossed-swords', discorda: 'pratico',
        linhas: ['Batalha certa', 'Dá tempo a quem puder fugir'],
        desfechos: so(
          'Damião aponta o teu lugar na linha. Não é na frente. — Na frente vamos nós.',
          todos('coragem', 8), agendar('osQueFicaram', 0), batalha),
      },
      {
        id: 'usarMunicao', nome: 'A pólvora que tu deste', categoria: 'destino', raridade: 'lendaria', icone: 'musket', discorda: 'devoto',
        linhas: ['Eles têm com que atirar', 'Batalha certa'],
        se: { tipo: 'marca', marca: 'repartiuMunicao' },
        desfechos: so(
          'Oito tiros não ganham uma batalha. Mas quem vinha contando com o silêncio ouve oito tiros, e para. Nesse intervalo, um punhado de homens alcança o mato.',
          carta('fogoCerrado'), todos('coragem', 12), agendar('osQueFicaram', 0), batalha),
      },
      {
        id: 'levarCaderno', nome: 'Levar o caderno', categoria: 'narrativa', raridade: 'epica', icone: 'knapsack', discorda: 'valente',
        linhas: ['Evita a batalha', 'Cumpre o que ele pediu', 'Vai doer ir embora'],
        desfechos: so(
          'O caderno da companhia ainda está morno da mão dele. Vocês descem o cerro sem correr. Atrás, começa. Ninguém da Ronda fala até o sol estar alto.',
          todos('coragem', -8), todos('sanidade', -6), agendar('osQueFicaram', 0)),
      },
      {
        id: 'perguntarOrdem', nome: 'Perguntar quem mandou', categoria: 'narrativa', raridade: 'incomum', icone: 'human-ear', discorda: 'valente',
        linhas: ['Por que tiraram a munição?', 'A resposta não vem inteira', 'Batalha certa'],
        desfechos: so(
          '— Uns dizem que foi descuido, outros dizem que foi trato, responde Damião. — Vão discutir isso por muito tempo. Só não deixa discutirem se a gente existiu.',
          todos('sanidade', -4), marca('perguntouQuemMandou'), agendar('osQueFicaram', 0), batalha),
      },
    ],
  },
  {
    id: 'osQueFicaram', titulo: 'Os que Ficaram', tipo: 'consequencia', hora: 6,
    texto: 'Quando clareia, o cerro é só capim, pedra e vento. Nenhum corpo, nenhum rastro. Mas o caderno da companhia está no alforje da Ronda, com os nomes escritos em letra firme. Mais de cem.',
    escolhas: [
      {
        id: 'lerNomes', nome: 'Ler em voz alta', categoria: 'narrativa', raridade: 'lendaria', icone: 'prayer', discorda: 'pratico',
        linhas: ['Leva a tarde inteira', 'Alivia o peso', 'Os nomes ficam contigo'],
        desfechos: so(
          'Nome por nome, até a voz falhar. Aí outro da Ronda continua. No último, o vento para, e o capim se deita todo para o mesmo lado, como tropa que descansa.',
          { tipo: 'tempo', horas: 4 }, carta('cadernoDosNomes'), todos('sanidade', 12), todos('corrupcao', -5)),
      },
      {
        id: 'levarAsFamilias', nome: 'Levar às famílias', categoria: 'destino', raridade: 'epica', icone: 'envelope', discorda: 'pratico',
        linhas: ['Consome muito tempo', 'O povo fica sabendo', 'Os nomes ficam contigo'],
        desfechos: so(
          'Numa casa, uma mulher pede para ler de novo a linha do Firmino. Depois pede mais uma vez. Na saída, ela copia o nome na parede, com carvão.',
          { tipo: 'tempo', horas: 8 }, carta('cadernoDosNomes'), povo(20), confianca(6)),
      },
      {
        id: 'cravarLanca', nome: 'Cravar uma lança', categoria: 'sobrenatural', raridade: 'rara', icone: 'spears', discorda: 'pratico',
        linhas: ['Marca o lugar', 'Quem passar vai perguntar', 'Os nomes ficam contigo'],
        desfechos: so(
          'A lança fica de pé no alto do cerro, com a tira vermelha batendo no vento. Quem passar vai perguntar. É para isso que ela está ali.',
          { tipo: 'tempo', horas: 1 }, carta('cadernoDosNomes'), todos('coragem', 12)),
      },
    ],
  },
]

export const ENCONTRO_DOS_LANCEIROS: Encontro = {
  id: 'antesDeClarear', titulo: 'Antes de Clarear',
  texto: 'Vultos a cavalo sobem o cerro, calados. O da frente não tem rosto. Os lanceiros baixam as lanças todos juntos.',
  inimigos: ['cavaleiroSemRosto', 'soldado', 'soldado'], moedas: 0, premio: 'rara',
}

/**
 * Cartas de destino, passivas.
 * cadernoDosNomes: uma vez por batalha que tenha 'esquecido' (a do General também), quando o primeiro
 *   da Ronda cair ou aos 15 segundos, os lanceiros carregam: 60 de dano sagrado em todos os inimigos
 *   e mais 10 de coragem para a Ronda. Também acrescenta uma página ao final da campanha.
 * nomesCalados: em batalha à noite, a Ronda começa com 8 a menos de coragem.
 */
export const CARTAS_DOS_LANCEIROS: Carta[] = [
  { id: 'cadernoDosNomes', nome: 'Caderno dos Nomes', categoria: 'destino', raridade: 'lendaria', icone: 'spears',
    linhas: ['Tu guardaste os nomes', 'Os lanceiros vêm contra os Esquecidos'], usos: ['passiva'] },
  { id: 'nomesCalados', nome: 'Nomes Calados', categoria: 'destino', raridade: 'amaldicoada', icone: 'broken-heart',
    linhas: ['Tu passaste ao largo', 'À noite, a Ronda tem menos coragem'], usos: ['passiva'] },
]

/** Fala do evento 'destino' quando o Caderno dos Nomes ativa. */
export const TEXTO_DO_CADERNO = 'Um tropel que vocês conhecem. "Damião, presente!" E a linha inteira responde.'

/** Acrescentado aos epílogos de quem termina com o Caderno dos Nomes. */
export const EPILOGO_DO_CADERNO = {
  nome: 'Os Lanceiros',
  texto: 'O caderno passou de mão em mão. Quem não sabia ler decorou. Muito depois da guerra, ainda havia quem dissesse os nomes em voz alta, um por um, até o último.',
}

/** Página do bestiário e do diário, na parte "o que aconteceu de verdade". Abre ao encontrar o acampamento. */
export const NOTA_HISTORICA = {
  titulo: 'Os Lanceiros Negros',
  texto: [
    'Os Lanceiros Negros existiram. Eram homens negros, muitos deles escravizados, que lutaram a cavalo pelos farroupilhas com a promessa de liberdade no fim da guerra.',
    'Na madrugada de 14 de novembro de 1844, no Cerro de Porongos, hoje Pinheiro Machado, tropas imperiais atacaram o acampamento. Mais de cem soldados negros foram mortos.',
    'Vários relatos dizem que a munição deles tinha sido recolhida na véspera. Uma carta atribuída ao Barão de Caxias sugere um acordo com a chefia farroupilha. Há historiadores que veem traição e outros que contestam a carta.',
    'Desde 2024, os Lanceiros Negros estão no Livro dos Heróis e Heroínas da Pátria, pela Lei 14.795.',
    'O sargento Damião, os outros nomes, o caderno e as falas foram criados para este jogo.',
  ],
  fontes: [
    { nome: 'National Geographic Brasil', url: 'https://www.nationalgeographicbrasil.com/historia/2022/06/lanceiros-negros-projeto-resgata-historia-de-escravizados-traidos-na-revolucao-farroupilha' },
    { nome: 'Jornal do Comércio', url: 'https://www.jornaldocomercio.com/especiais/semana-farroupilha/2025/09/1218517-a-redescoberta-da-participacao-dos-lanceiros-negros-na-revolucao-farroupilha.html' },
    { nome: 'Instituto Humanitas Unisinos', url: 'https://ihu.unisinos.br/categorias/635849-lanceiros-negros-sao-considerados-herois-da-patria-em-lei-sancionada-por-lula' },
    { nome: 'Brasil de Fato', url: 'https://www.brasildefato.com.br/2026/11/16/182-anos-apos-traicao-aos-lanceiros-negros-cerro-de-porongos-avanca-para-tombamento/' },
  ],
}
