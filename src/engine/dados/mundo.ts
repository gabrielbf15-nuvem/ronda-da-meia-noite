import type { Final, FinalId, Item, LocalId, Melhoria, MelhoriaId, RecursoId, Regiao } from '../tipos'

const regioes: Regiao[] = [
  { id: 'estancia', nome: 'Estância abandonada', area: 'campos', perigo: 1, horasDeViagem: 4, x: 0.1, y: 0.62,
    chamada: 'O fogo passou faz dois dias. A fumaça ainda não parou de subir.', ligacoes: ['vila', 'acampamentoFarroupilha'],
    missao: 'estanciaSilenciosa', icone: 'house' },
  { id: 'vila', nome: 'Vila dos desaparecidos', area: 'campos', perigo: 2, horasDeViagem: 5, x: 0.29, y: 0.4,
    chamada: 'Some um por noite. Sempre alguém que ouviu a mãe chamar.', ligacoes: ['mata', 'igreja'],
    missao: 'vilaDosDesaparecidos', icone: 'village' },
  { id: 'acampamentoFarroupilha', nome: 'Acampamento farroupilha', area: 'campos', perigo: 2, horasDeViagem: 6, x: 0.3, y: 0.8,
    chamada: 'A sentinela jura que os mortos de ontem responderam à chamada.', ligacoes: ['campoDeBatalha'],
    missao: 'chamadaDosMortos', icone: 'camping-tent' },
  { id: 'mata', nome: 'Mata fechada', area: 'ruinas', perigo: 3, horasDeViagem: 6, x: 0.49, y: 0.22,
    chamada: 'A coruja repete tudo o que se diz ali, com voz de gente.', ligacoes: ['cemiterio'],
    missao: 'coracaoDaMata', icone: 'forest' },
  { id: 'igreja', nome: 'Igreja em ruínas', area: 'ruinas', perigo: 4, horasDeViagem: 5, x: 0.51, y: 0.5,
    chamada: 'O sino toca toda madrugada. Faz dez anos que não tem badalo.', ligacoes: ['cemiterio'],
    missao: 'sinoDaMadrugada', icone: 'church' },
  { id: 'campoDeBatalha', nome: 'Campo de batalha', area: 'ruinas', perigo: 3, horasDeViagem: 6, x: 0.52, y: 0.86,
    chamada: 'A batalha acabou há uma semana. O barulho, não.', ligacoes: ['passoDoRio'],
    missao: 'batalhaSemFim', icone: 'crossed-swords' },
  { id: 'cemiterio', nome: 'Cemitério antigo', area: 'ruinas', perigo: 4, horasDeViagem: 5, x: 0.71, y: 0.33,
    chamada: 'As covas estão abertas por dentro.', ligacoes: ['cerro'],
    missao: 'covasAbertas', icone: 'graveyard' },
  { id: 'passoDoRio', nome: 'Passo do rio', area: 'ruinas', perigo: 4, horasDeViagem: 6, x: 0.73, y: 0.72,
    chamada: 'O balseiro só atravessa de dia. De noite, a água pega fogo.', ligacoes: ['cerro'],
    missao: 'passoEmChamas', icone: 'river' },
  { id: 'cerro', nome: 'Cerro do Jarau', area: 'jarau', perigo: 5, horasDeViagem: 8, x: 0.9, y: 0.5,
    chamada: 'Tudo o que anda de noite veio daqui. Tomás não quer que tu entres.', ligacoes: [],
    missao: 'bocaDoJarau', icone: 'cave-entrance' },
]
export const REGIOES = Object.fromEntries(regioes.map((r) => [r.id, r])) as Record<LocalId, Regiao>

const itens: Item[] = [
  { id: 'lancaFerro', nome: 'Lança de ferro', encaixe: 'arma', descricao: 'Mais 3 de dano', icone: 'spear-hook', preco: 30, dano: 3 },
  { id: 'adagaPrata', nome: 'Adaga de prata', encaixe: 'arma', descricao: 'Mais 1 de dano, do tipo prata', icone: 'plain-dagger', preco: 70, dano: 1, tipoDano: 'prata' },
  { id: 'garrucha', nome: 'Garrucha', encaixe: 'arma', descricao: 'Mais 5 de dano', icone: 'pistol-gun', preco: 60, dano: 5 },
  { id: 'crucifixo', nome: 'Crucifixo das Missões', encaixe: 'arma', descricao: 'Mais 2 de dano, do tipo sagrado', icone: 'crucifix', preco: 75, dano: 2, tipoDano: 'sagrado' },
  { id: 'matungo', nome: 'Matungo', encaixe: 'montaria', descricao: 'Investida 30% mais forte', icone: 'horse-head', preco: 25, investida: 1.3 },
  { id: 'crioulo', nome: 'Cavalo crioulo', encaixe: 'montaria', descricao: 'Investida 80% mais forte e mais 10 de vitalidade', icone: 'horse-head', preco: 65, investida: 1.8, vitalidade: 10 },
  { id: 'poncho', nome: 'Poncho bento', encaixe: 'acessorio', descricao: 'Perde 25% menos coragem e sanidade', icone: 'poncho', preco: 40, firmeza: 0.25 },
  { id: 'patua', nome: 'Patuá', encaixe: 'acessorio', descricao: 'Perde 40% menos coragem e sanidade', icone: 'gem-pendant', preco: 75, firmeza: 0.4 },
  { id: 'couraca', nome: 'Couraça de couro', encaixe: 'acessorio', descricao: 'Mais 25 de vitalidade', icone: 'leather-armor', preco: 50, vitalidade: 25 },

  // só na história
  { id: 'sabreDoValerio', nome: 'Sabre do Valério', encaixe: 'arma', descricao: 'Mais 6 de dano e 10 de vitalidade', icone: 'saber-slash', preco: 0, raro: true, dano: 6, vitalidade: 10 },
  { id: 'paDaEulalia', nome: 'Pá da Eulália', encaixe: 'arma', descricao: 'Mais 4 de dano, do tipo sagrado', icone: 'spade', preco: 0, raro: true, dano: 4, tipoDano: 'sagrado' },
  { id: 'lampiaoDaZulmira', nome: 'Lampião da Zulmira', encaixe: 'acessorio', descricao: 'Perde 35% menos coragem e sanidade, e mais 15 de vitalidade', icone: 'old-lantern', preco: 0, raro: true, firmeza: 0.35, vitalidade: 15 },
  { id: 'mantaLavada', nome: 'Manta das Lavadeiras', encaixe: 'acessorio', descricao: 'Perde 55% menos coragem e sanidade', icone: 'rolled-cloth', preco: 0, raro: true, firmeza: 0.55 },

  // cavalos raros, cada um com a sua história
  { id: 'gateado', nome: 'Gateado', encaixe: 'montaria', descricao: 'Investida 60% mais forte e mais 25 de vitalidade. Morre antes de cansar', icone: 'horse-head', preco: 0, raro: true, investida: 1.6, vitalidade: 25 },
  { id: 'lobuno', nome: 'Lobuno', encaixe: 'montaria', descricao: 'Investida 90% mais forte e perde 25% menos coragem e sanidade', icone: 'horse-head', preco: 0, raro: true, investida: 1.9, firmeza: 0.25 },
  { id: 'tordilho', nome: 'Tordilho', encaixe: 'montaria', descricao: 'Investida 130% mais forte. Ninguém ganha dele na reta', icone: 'horse-head', preco: 0, raro: true, investida: 2.3 },
  { id: 'baioDoNegrinho', nome: 'Baio do Negrinho', encaixe: 'montaria', descricao: 'Investida 100% mais forte e mais 15 de vitalidade', icone: 'horse-head', preco: 0, raro: true, investida: 2, vitalidade: 15 },
  { id: 'picaco', nome: 'Picaço do oficial', encaixe: 'montaria', descricao: 'Investida 80% mais forte e mais 3 de dano', icone: 'horse-head', preco: 0, raro: true, investida: 1.8, dano: 3 },
]
export const ITENS: Record<string, Item> = Object.fromEntries(itens.map((i) => [i.id, i]))

export const MELHORIAS: Record<MelhoriaId, Melhoria> = {
  barraca: { id: 'barraca', nome: 'Barracas', descricao: 'Descansar recupera mais vitalidade', icone: 'camping-tent', precos: [30, 60] },
  curral: { id: 'curral', nome: 'Curral', descricao: 'Viagens uma hora mais curtas por nível', icone: 'barn', precos: [35, 65] },
  altar: { id: 'altar', nome: 'Altar', descricao: 'Rezar remove mais corrupção', icone: 'candles', precos: [35, 70] },
  paiol: { id: 'paiol', nome: 'Paiol', descricao: 'Ganha munição a cada descanso', icone: 'powder-bag', precos: [30, 55] },
  cozinha: { id: 'cozinha', nome: 'Cozinha', descricao: 'Descansar gasta menos comida', icone: 'camp-cooking-pot', precos: [25, 50] },
}

export const RECURSOS: Record<RecursoId, { nome: string; icone: string; preco: number; lote: number }> = {
  moedas: { nome: 'Moedas', icone: 'two-coins', preco: 0, lote: 0 },
  comida: { nome: 'Comida', icone: 'meat', preco: 8, lote: 4 },
  erva: { nome: 'Erva-mate', icone: 'coffee-mug', preco: 8, lote: 2 },
  municao: { nome: 'Munição', icone: 'cannon-ball', preco: 10, lote: 10 },
  prata: { nome: 'Prata', icone: 'metal-bar', preco: 18, lote: 1 },
  ervasMedicinais: { nome: 'Ervas medicinais', icone: 'herbs-bundle', preco: 12, lote: 1 },
}

export const FINAIS: Record<FinalId, Final> = {
  guardiao: { id: 'guardiao', nome: 'O Guardião do Pampa',
    texto: 'O General baixa a espada. A gruta se fecha como um olho cansado. No dia seguinte o povo acende o fogo sem trancar a porta, e ninguém sabe a quem agradecer. É assim que a Ronda gosta.' },
  ultimoCacador: { id: 'ultimoCacador', nome: 'O Último Caçador',
    texto: 'O Jarau se cala. Tu voltas para a fogueira e serves o mate por costume, uma cuia para cada um. Elas esfriam. Alguém precisa continuar rondando, e só sobrou um.' },
  senhorDoJarau: { id: 'senhorDoJarau', nome: 'O Senhor do Jarau',
    texto: 'A Salamanca sorri e te entrega a coroa que ninguém vê. Lá fora, tudo o que uiva se cala e espera a tua voz. O pampa tem dono novo. A tua sombra já não acompanha o teu passo.' },
  traidor: { id: 'traidor', nome: 'O Traidor da Ronda',
    texto: 'O oficial confere os nomes um por um e te paga em ouro. Ao amanhecer não existe mais Ronda. À meia-noite, algo bate na tua porta com a mão de alguém que tu conheces.' },
  verdadeDeTomas: { id: 'verdadeDeTomas', nome: 'A Verdade de Tomás', secreto: true,
    texto: 'Tomás tira do poncho a carta que esconde desde 1828: a ordem de paz. Por medo, nunca a entregou, e uma tropa inteira morreu esperando. Ele atravessa a gruta, se ajoelha diante do General e lê em voz alta. Os mortos largam as armas. Tomás não volta. A guerra dele, enfim, acabou.' },
  fogueiraApagada: { id: 'fogueiraApagada', nome: 'A Fogueira Apagada', derrota: true,
    texto: 'Não sobrou ninguém para botar lenha. A brasa dura até de madrugada, depois o pampa fica escuro de vez. Em algum lugar, uma nova Ronda ouve um uivo e se levanta.' },
}
