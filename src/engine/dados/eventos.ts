import type {
  AlvoEfeito, AtributoId, CategoriaCarta, ClasseId, Condicao, Desfecho, Efeito, Escolha, Evento,
  FaccaoId, Raridade, RecursoId, Temperamento,
} from '../tipos'
import { EVENTOS_DOS_LANCEIROS } from './lanceiros'

// Atalhos para os textos ficarem legíveis.
const rec = (recurso: RecursoId, valor: number): Efeito => ({ tipo: 'recurso', recurso, valor })
const rep = (faccao: FaccaoId, valor: number): Efeito => ({ tipo: 'reputacao', faccao, valor })
const atr = (alvo: AlvoEfeito, atributo: AtributoId, valor: number): Efeito => ({ tipo: 'atributo', alvo, atributo, valor })
const conf = (valor: number, alvo: AlvoEfeito = 'todos'): Efeito => ({ tipo: 'confianca', alvo, valor })
const carta = (id: string): Efeito => ({ tipo: 'carta', carta: id })
const marca = (id: string): Efeito => ({ tipo: 'marca', marca: id })
const batalha = (encontro: string): Efeito => ({ tipo: 'batalha', encontro })
const agendar = (evento: string, viagens: number): Efeito => ({ tipo: 'agendar', evento, viagens })
const tempo = (horas: number): Efeito => ({ tipo: 'tempo', horas })
const pista = (sobre: 'tomas' | 'general', valor = 1): Efeito => ({ tipo: 'pista', sobre, valor })
const item = (id: string): Efeito => ({ tipo: 'item', item: id })
const recrutar = (personagem: string): Efeito => ({ tipo: 'recrutar', personagem })
const trauma: Efeito = { tipo: 'trauma', alvo: 'aleatorio' }
const ameaca = (valor: number): Efeito => ({ tipo: 'ameaca', valor })

const d = (peso: number, texto: string, efeitos: Efeito[], extra: { com?: [ClasseId, number]; se?: Condicao } = {}): Desfecho => ({
  peso, texto, efeitos,
  ...(extra.com ? { bonusClasse: { classe: extra.com[0], peso: extra.com[1] } } : {}),
  ...(extra.se ? { se: extra.se } : {}),
})
/** Quem costuma torcer o nariz para cada tipo de escolha. As exceções estão em DISCORDA. */
const DISCORDA_POR_CATEGORIA: Record<CategoriaCarta, Temperamento> = {
  narrativa: 'pratico', combate: 'compassivo', estrategia: 'valente', sobrevivencia: 'valente',
  recrutamento: 'pratico', sobrenatural: 'devoto', destino: 'compassivo', equipamento: 'devoto',
}
const DISCORDA: Record<string, Temperamento> = {
  // Quem quer agir não gosta de rezar nem de esperar.
  acenderVela: 'valente', fecharCovas: 'valente', benzerCaixao: 'pratico', tirarChapeu: 'valente', fecharOlhos: 'valente',
  // Tirar proveito dos outros pesa para quem se importa.
  revirarMortos: 'devoto', pegarArmas: 'devoto', saquearSoldado: 'compassivo', interrogar: 'compassivo', deixarBrigar: 'compassivo',
  // Dar o que é da Ronda incomoda quem faz as contas.
  dividirComida: 'pratico', repartirTudo: 'pratico', pagarOuro: 'valente', salvarSoldado: 'pratico', desobedecer: 'pratico',
  // Gastar força onde não precisa.
  enfrentarMortos: 'pratico', cavar: 'devoto', atravessar: 'pratico', atirarCavaleiro: 'pratico', forcarPonte: 'pratico',
  apagarLampiao: 'pratico', acabarSofrimento: 'devoto', entrarJuntos: 'pratico', lembrarMorto: 'pratico',
  confessarOutro: 'compassivo', desafiarRaio: 'pratico', agradecer: 'pratico', taparPoco: 'compassivo',
}

const op = (
  id: string, nome: string, categoria: CategoriaCarta, raridade: Raridade, icone: string,
  linhas: string[], desfechos: Desfecho[], se?: Condicao,
): Escolha => ({
  id, nome, categoria, raridade, icone, linhas, desfechos, discorda: DISCORDA[id] ?? DISCORDA_POR_CATEGORIA[categoria], ...(se ? { se } : {}),
})

const dizendo = (quem: string, retrato: string) => (texto: string) => ({ quem, retrato, texto })
const tomas = dizendo('Tomás', 'tomas')
/** O encontro só acontece enquanto a pessoa nunca andou com a Ronda. */
const desconhecido = (personagem: string): Condicao => ({ tipo: 'desconhecido', personagem })

// ================================================================ missões

const encontroComTomas = agendar('fogueiraDeTomas', 0)
const sentar = (id: string) => [marca('encontrouTomas'), recrutar(id), atr('todos', 'coragem', 15), atr('todos', 'vitalidade', 25)]

const missoes: Evento[] = [
  { id: 'sozinhoNaEstrada', titulo: 'Sozinho na Estrada', tipo: 'missao',
    texto: 'Ano de 1835. A guerra passou pela tua casa e não deixou casa. Faz três dias que tu andas sozinho pelo pampa. Hoje, na beira da estrada, há um soldado morto dentro de uma vala. A farda dele é de outra guerra.',
    escolhas: [
      op('enterrarSoldado', 'Enterrar o morto', 'narrativa', 'comum', 'spade',
        ['É o que se faz com gente', 'A terra dele está inquieta'], [
          d(1, 'Na primeira pá de terra, ele abre os olhos. Não parece zangado. Parece de serviço.',
            [atr('todos', 'coragem', 5), encontroComTomas, batalha('sozinho')]),
        ]),
      op('pegarArmas', 'Pegar as armas dele', 'sobrevivencia', 'comum', 'musket',
        ['Ganha munição e moedas', 'Ele pode querer de volta'], [
          d(1, 'A cartucheira está cheia e a pólvora, seca. Quando tu puxas a correia, ele puxa também.',
            [rec('municao', 8), rec('moedas', 10), encontroComTomas, batalha('sozinho')]),
        ]),
      op('esconderCapim', 'Deitar no capim e olhar', 'estrategia', 'incomum', 'high-grass',
        ['Evita a batalha', 'Custa coragem', 'Revela uma pista'], [
          d(1, 'À meia-noite ele se levanta, bate o pó da farda e marcha para o norte, junto com outros vinte. Na frente vai um oficial a cavalo, só osso. Tu só voltas a respirar quando a última bota some.',
            [atr('todos', 'coragem', -12), pista('general'), tempo(3), encontroComTomas]),
        ]),
    ] },

  { id: 'estanciaSilenciosa', titulo: 'A Estância Silenciosa', tipo: 'missao',
    texto: 'A estância queimou faz dois dias, e os ranchos ainda soltam fumaça. Nenhum cachorro late. Nenhum cavalo se movimenta. Na pedra da entrada, as marcas de casco continuam em brasa.',
    fala: tomas('— Tem coisa errada aí, vivente...'),
    escolhas: [
      op('investigarCasa', 'Investigar a casa', 'narrativa', 'incomum', 'house',
        ['Grande recompensa possível', 'Alto risco de emboscada', 'Pode encontrar sobreviventes'], [
          d(3, 'Debaixo dos caibros queimados, a mesa está posta para oito. A comida ainda solta vapor. Atrás de vocês, a porta se fecha devagar, e o assoalho começa a estalar.',
            [rec('moedas', 20), marca('viuACasa'), batalha('poraoDaEstancia')]),
          d(2, 'Debaixo das cinzas há um alçapão. Lá dentro, uma família inteira segura a respiração faz dois dias. A menina menor pergunta se vocês são de verdade.',
            [carta('gratidao'), rep('povo', 15), agendar('portaAberta', 2)], { com: ['rastreador', 2] }),
        ]),
      op('circular', 'Circular a propriedade', 'estrategia', 'comum', 'footprint',
        ['Revela informações', 'Consome tempo', 'Pode descobrir uma passagem'], [
          d(3, 'Os rastros saem da casa e vão até o poço. São pés descalços, oito pares, em fila. Nenhum volta. Na beira do poço alguém gravou uma insígnia militar de 1828.',
            [tempo(3), pista('general'), rec('municao', 6)], { com: ['rastreador', 3] }),
          d(2, 'Atrás do galpão há um túnel que leva ao porão. A família escondida ali quase morre de susto, e depois quase morre de alívio.',
            [tempo(3), carta('gratidao'), rep('povo', 10), agendar('portaAberta', 2)]),
          d(2, 'Enquanto vocês contornam o potreiro, algo contorna vocês.', [tempo(2), batalha('lobisomem')]),
        ]),
      op('incendiar', 'Queimar o que sobrou', 'destino', 'amaldicoada', 'burning-embers',
        ['Evita uma batalha imediata', 'Perde reputação', 'Pode matar inocentes'], [
          d(1, 'A palha que restou pega depressa. Alguma coisa grita lá dentro, e grita por muito tempo. Tomás tira o chapéu e não diz por quê.',
            [rep('povo', -15), marca('queimouEstancia'), atr('todos', 'sanidade', -6), agendar('filhoDoPorao', 2)]),
        ]),
    ] },

  { id: 'vilaDosDesaparecidos', titulo: 'A Vila dos Desaparecidos', tipo: 'missao',
    texto: 'Na vila do Umbu, as portas estão pregadas por fora. Uma velha ergue o lampião e olha bem o rosto de cada um. "Se alguém te chamar pelo nome hoje de noite, não responde", avisa Tomás. "Nem se for eu."',
    fala: dizendo('Dona Zulmira', 'zulmira')('— Fui eu que preguei as portas. É para ninguém sair quando ouvir a mãe chamando no campo.'),
    escolhas: [
      op('seguirAVoz', 'Seguir a voz', 'sobrenatural', 'rara', 'ghost',
        ['Encontra quem sumiu', 'Alto risco de batalha', 'Custa sanidade'], [
          d(3, 'A voz vem de um corpo pendurado na cerca, seco como graveto. Ele imita cada um de vocês. E não está sozinho.',
            [atr('todos', 'sanidade', -8), batalha('bruxaDaMata')]),
          d(2, 'O missioneiro que reza nas ruínas chegou antes. Três crianças se agarram no cajado dele. — Demoraram, diz Inácio.',
            [rep('povo', 15), recrutar('inacio'), atr('todos', 'sanidade', -4)], { com: ['benzedeira', 1], se: desconhecido('inacio') }),
        ]),
      op('guardarPortas', 'Guardar as portas', 'combate', 'comum', 'wooden-door',
        ['Batalha certa', 'Protege o povo', 'Boa reputação'], [
          d(1, 'À meia-noite as vozes chegam. Quando ninguém abre, elas desistem de falar e começam a uivar.',
            [rep('povo', 20), batalha('lobisomem')]),
        ]),
      op('acenderVela', 'Acender vela ao Negrinho', 'narrativa', 'incomum', 'candle-light',
        ['Evita a batalha', 'Consome tempo', 'Precisa de uma luz e de fé'], [
          d(3, 'Um menino passa a galope num baio, com uma vela na mão, e some no banhado. De manhã, quatro dos desaparecidos dormem na porta da capela.',
            [tempo(6), rep('povo', 15), atr('todos', 'coragem', 10), carta('velaDoNegrinho')], { com: ['benzedeira', 2] }),
          d(1, 'A vela queima até o fim e ninguém vem. De manhã, falta mais um.', [tempo(6), rep('povo', -8), ameaca(4)]),
        ]),
    ] },

  { id: 'chamadaDosMortos', titulo: 'A Chamada dos Mortos', tipo: 'missao',
    texto: 'O sargento farroupilha lê a lista toda manhã. Faz três dias que os mortos respondem "presente", de baixo da terra.',
    fala: dizendo('Sargento Valério', 'valerio')('— Eu continuo chamando porque tenho medo do que acontece no dia em que eu parar.'),
    escolhas: [
      op('cavar', 'Cavar as covas', 'combate', 'incomum', 'spade',
        ['Resolve de uma vez', 'Batalha certa', 'Ganha respeito dos farrapos'], [
          d(1, 'Debaixo da primeira pá de terra, uma mão agarra o cabo. Depois todas as covas se abrem juntas.',
            [rep('farroupilhas', 20), rec('municao', 8), batalha('mortosDoCampo')]),
        ]),
      op('lerLista', 'Ler a lista ao contrário', 'sobrenatural', 'rara', 'scroll-unfurled',
        ['Pode dispensar os mortos', 'Risco para a sanidade', 'Revela informações'], [
          d(3, 'Nome por nome, vocês dispensam a tropa. O último da lista não é farrapo: é um general morto em 1828. Esse não responde. Só ri.',
            [rep('farroupilhas', 15), pista('general'), atr('todos', 'sanidade', -5)], { com: ['payador', 3] }),
          d(2, 'No meio da leitura alguém embaixo da terra corrige a pronúncia. E diz o nome de um de vocês.',
            [trauma, batalha('mortosDoCampo')]),
        ]),
      op('entregarSargento', 'Avisar os imperiais', 'destino', 'amaldicoada', 'envelope',
        ['Ganha ouro sem lutar', 'Trai os farrapos', 'O Império vai lembrar'], [
          d(1, 'Um bilhete, um mensageiro, uma bolsa de moedas. À noite, vocês ouvem de longe o tiroteio. O oficial imperial guarda o teu nome.',
            [rec('moedas', 60), rep('imperiais', 25), rep('farroupilhas', -30), marca('contatoImperial'), conf(-12)]),
        ]),
    ] },

  { id: 'coracaoDaMata', titulo: 'O Coração da Mata', tipo: 'missao',
    texto: 'Ali não canta passarinho. Uma coruja de olhos muito humanos repete a última palavra de cada frase de vocês.',
    fala: tomas('— Não fala nada que tu não queira que ela saiba.'),
    escolhas: [
      op('cacarBruxa', 'Caçar a coruja', 'combate', 'incomum', 'witch-face',
        ['Batalha certa', 'A mata fica livre'], [
          d(1, 'O tiro acerta. O que cai do galho é grande demais para ser coruja.', [batalha('bruxaDaMata'), ameaca(-6)]),
        ]),
      op('trocarSegredo', 'Trocar um segredo', 'sobrenatural', 'epica', 'conversation',
        ['Ela sabe quem é Tomás', 'Cobra um pedaço de ti', 'Evita a batalha'], [
          d(1, 'Tu contas o que nunca contaste. Ela lambe os beiços e paga: "Em 1828 Tomás desceu o Jarau com uma carta no poncho. Subiu soldado. Desceu líder."',
            [pista('tomas', 2), atr('aleatorio', 'corrupcao', 15), atr('todos', 'sanidade', -6)]),
        ]),
      op('pouparFilhote', 'Seguir o choro no mato', 'narrativa', 'rara', 'paw',
        ['Uma criatura está presa', 'Pode ser armadilha'], [
          d(3, 'É um lobisomem novo, preso numa armadilha de ferro, chorando como guri. Ao soltar a pata, ele olha para vocês por muito tempo e vai embora mancando.',
            [carta('misericordia'), agendar('olhosAmigos', 1)], { com: ['domador', 3] }),
          d(2, 'O choro era isca. O pai estava em cima da árvore. A mãe, atrás de vocês.', [batalha('alcateia')]),
        ]),
    ] },

  { id: 'sinoDaMadrugada', titulo: 'O Sino da Madrugada', tipo: 'missao',
    texto: 'O reboco da capela cai aos pedaços, e faz dez anos que ninguém reza ali. O sino não tem badalo. Ainda assim, ele toca. A cada badalada, um clarão corre por trás das paredes.',
    fala: tomas('— Ela foi mulher, um dia. Lembra disso se tu conseguires.'),
    escolhas: [
      op('esperarNaNave', 'Esperar dentro da igreja', 'combate', 'epica', 'church',
        ['Enfrenta a Mula sem Cabeça', 'Recompensa épica'], [
          d(1, 'Na terceira badalada a parede vem abaixo. Fogo, casco e um choro que não tem de onde sair.', [batalha('mula')]),
        ]),
      op('aceiroNaIgreja', 'Preparar um aceiro', 'estrategia', 'incomum', 'spade',
        ['Consome tempo', 'Enfraquece a Mula', 'Batalha certa'], [
          d(1, 'Vocês roçam o capim em volta e molham o chão até a mão sangrar. Quando ela chega, o fogo tem menos onde pegar.',
            [tempo(5), atr('todos', 'energia', -12), marca('aceiro'), batalha('mula')]),
        ]),
      op('tirarFreio', 'Tirar o freio de ferro', 'sobrenatural', 'lendaria', 'horse-head',
        ['Dizem que quebra a maldição', 'Só alguém com muita coragem', 'Se falhar, ela ataca'], [
          d(2, 'Uma mão firme no meio das chamas, um puxão, e o freio cai no chão. No lugar da Mula há uma mulher nua, de joelhos, perguntando que ano é.',
            [carta('misericordia'), rep('povo', 15), atr('aleatorio', 'vitalidade', -30), ameaca(-10)], { com: ['domador', 3] }),
          d(3, 'A mão chega perto. O freio está em brasa, e ela sente.', [atr('aleatorio', 'vitalidade', -20), batalha('mula')]),
        ]),
    ] },

  { id: 'batalhaSemFim', titulo: 'A Batalha sem Fim', tipo: 'missao',
    texto: 'O campo está vazio, mas se ouve o tiroteio, as ordens, os cavalos caindo. Às vezes alguém leva um tiro que ninguém deu.',
    fala: tomas('— Eu conheço essa voz dando ordem. Vamos embora daqui.'),
    escolhas: [
      op('atravessar', 'Atravessar o campo', 'combate', 'incomum', 'crossed-swords',
        ['Batalha certa', 'Armas largadas no caminho'], [
          d(1, 'No meio do caminho o barulho para. Um cavaleiro sem rosto levanta o sabre, e o capim se enche de soldados.',
            [rec('municao', 10), batalha('cavaleiro')]),
        ]),
      op('desobedecer', 'Ficar e escutar a voz', 'destino', 'epica', 'human-ear',
        ['Desobedece Tomás', 'Revela um segredo', 'Custa sanidade'], [
          d(1, 'A voz do General grita sempre a mesma coisa: "Tomás! Onde está a ordem? Tomás!" Quando tu te viras, Tomás já montou e não olha para ti.',
            [carta('independente'), pista('tomas'), pista('general'), atr('todos', 'sanidade', -8), agendar('cartaNoPoncho', 1)]),
        ]),
      op('soldadoFerido', 'Socorrer um gemido', 'narrativa', 'rara', 'bandage-roll',
        ['Alguém ainda está vivo', 'Usa ervas medicinais', 'Pode mudar o futuro'], [
          d(1, 'É um soldado imperial, quase um guri, com a perna quebrada. Ele espera o tiro de misericórdia. Recebe um torniquete e um gole de canha.',
            [rec('ervasMedicinais', -1), carta('dividaDeSangue'), rep('imperiais', 10), tempo(3)]),
        ], { tipo: 'recurso', recurso: 'ervasMedicinais', minimo: 1 }),
      op('revirarMortos', 'Revirar os mortos', 'sobrevivencia', 'comum', 'knapsack',
        ['Moedas e munição', 'Os mortos percebem'], [
          d(2, 'Bolsos, botas, cartucheiras. Um deles fecha a mão em volta do teu pulso, sem pressa.',
            [rec('moedas', 30), rec('municao', 8), atr('todos', 'coragem', -8), batalha('mortosDoCampo')]),
          d(1, 'Vocês pegam o que serve e saem sem olhar para trás.', [rec('moedas', 30), rec('municao', 8), atr('todos', 'sanidade', -6)]),
        ]),
    ] },

  { id: 'covasAbertas', titulo: 'Covas Abertas', tipo: 'missao',
    texto: 'As tampas foram empurradas de dentro para fora. No centro do cemitério há uma cova nova, funda e vazia, com o nome de Tomás.',
    fala: tomas('— Todo homem tem uma dessas esperando. A minha só tem pressa.'),
    escolhas: [
      op('enfrentarMortos', 'Mandar os mortos de volta', 'combate', 'rara', 'graveyard',
        ['Batalha certa', 'Diminui a ameaça'], [
          d(1, 'Eles saem de trás das lápides em formação. Alguém lhes ensinou a marchar.', [ameaca(-8), batalha('mortosDoCampo')]),
        ]),
      op('abrirCaixao', 'Descer na cova de Tomás', 'narrativa', 'epica', 'coffin',
        ['Revela um segredo', 'Desobedece Tomás', 'Alguém pode se perder'], [
          d(1, 'Dentro da cova há uma farda de estafeta, de 1828, sem nenhum furo de bala. No bolso, um recibo: "Ordem de paz. Entregar em mãos ao General."',
            [carta('independente'), pista('tomas'), pista('general'), atr('todos', 'sanidade', -6), agendar('cartaNoPoncho', 0)]),
        ]),
      op('fecharCovas', 'Benzer cova por cova', 'sobrenatural', 'incomum', 'candles',
        ['Evita a batalha', 'Consome tempo e ervas'], [
          d(3, 'Leva a noite toda. Na última cova, uma voz lá de baixo diz obrigado.',
            [rec('ervasMedicinais', -1), tempo(8), ameaca(-10), atr('todos', 'corrupcao', -5)], { com: ['benzedeira', 3] }),
          d(2, 'As ervas acabam antes das covas.', [rec('ervasMedicinais', -1), tempo(4), batalha('mortosDoCampo')]),
        ], { tipo: 'recurso', recurso: 'ervasMedicinais', minimo: 1 }),
    ] },

  { id: 'passoEmChamas', titulo: 'O Passo em Chamas', tipo: 'missao',
    texto: 'O balseiro aponta para a água sem dizer nada. Do outro lado, um clarão galopa pela margem, para lá e para cá, como quem espera.',
    fala: tomas('— O rio não apaga aquilo. Já tentaram.'),
    escolhas: [
      op('cruzarJa', 'Cruzar agora', 'combate', 'epica', 'river',
        ['Enfrenta a Mula sem Cabeça', 'Recompensa épica'], [
          d(1, 'A balsa encosta. Ela já está vindo.', [batalha('mula')]),
        ]),
      op('vau', 'Procurar um vau', 'estrategia', 'incomum', 'footprint',
        ['Pode evitar a Mula', 'Consome tempo', 'O banhado tem dono'], [
          d(3, 'Rio acima, o fundo é de pedra. Vocês atravessam com a água no peito e o fogo longe, cuidando de vocês.',
            [tempo(6), atr('todos', 'energia', -10), rec('comida', -2)], { com: ['rastreador', 2] }),
          d(2, 'O vau estava ali. A cobra de fogo também.', [tempo(4), batalha('cobraDeFogo')]),
        ]),
      op('pagarBalseiro', 'Entregar o balseiro', 'destino', 'amaldicoada', 'ancient-ruins',
        ['Ela só quer um', 'Passagem livre', 'Ninguém vai esquecer'], [
          d(1, 'Vocês soltam a corda com ele a bordo. O clarão se afasta rio abaixo, atrás da balsa. Ninguém fala até amanhecer.',
            [carta('covardia'), conf(-15), rep('povo', -15), atr('todos', 'sanidade', -10), agendar('quemFicou', 0)]),
        ]),
    ] },

  { id: 'bocaDoJarau', titulo: 'A Boca do Jarau', tipo: 'missao',
    texto: 'A gruta respira. O ar que sai é quente e cheira a pólvora velha. Tomás para na entrada e, pela primeira vez, parece um homem com medo.',
    fala: tomas('— Daqui pra dentro, eu não mando mais em ninguém.'),
    escolhas: [
      op('entrarJuntos', 'Entrar com a Ronda', 'narrativa', 'rara', 'cave-entrance',
        ['Todos juntos, de lampião aceso', 'Recupera coragem'], [
          d(1, 'Um lampião, uma reza, um verso baixinho. O escuro abre caminho, por enquanto.',
            [atr('todos', 'coragem', 15), conf(5), agendar('coracaoDoJarau', 0)]),
        ]),
      op('cercar', 'Cercar as saídas', 'estrategia', 'incomum', 'barricade',
        ['Consome munição', 'Diminui a ameaça'], [
          d(1, 'Vocês entopem as fendas com pedra e pólvora. O que está lá dentro vai ter que sair pela frente.',
            [rec('municao', -8), ameaca(-15), agendar('coracaoDoJarau', 0)]),
        ]),
      op('entregarRonda', 'Entregar a lista de nomes', 'destino', 'amaldicoada', 'envelope',
        ['O oficial imperial está esperando', 'Encerra a campanha', 'Não tem volta'], [
          d(1, 'O oficial está onde disse que estaria. Tu entregas o papel. Ele nem agradece.', [{ tipo: 'final', final: 'traidor' }]),
        ], { tipo: 'marca', marca: 'contatoImperial' }),
      op('dormirNaPorta', 'Descansar na entrada', 'sobrevivencia', 'comum', 'campfire',
        ['Cura um pouco de cada um', 'Os sonhos vêm da gruta'], [
          d(1, 'Todos sonham o mesmo sonho: uma mulher de olhos de salamandra pergunta o que vocês querem.',
            [atr('todos', 'vitalidade', 20), atr('todos', 'energia', 25), atr('todos', 'corrupcao', 5), agendar('coracaoDoJarau', 0)]),
        ]),
    ] },
]

// ================================================================ consequências

const consequencias: Evento[] = [
  { id: 'fogueiraDeTomas', titulo: 'A Fogueira no Meio do Nada', tipo: 'consequencia',
    texto: 'Uma fogueira acesa onde não devia haver ninguém. Quatro silhuetas, cavalos ao fundo. O homem de poncho escuro não se vira. Ele já sabia que tu vinhas.',
    fala: tomas('— Puxa um banco, vivente. A noite é comprida... E hoje tem coisa andando pelo campo que já devia estar enterrada.'),
    escolhas: [
      op('sentarBento', 'Sentar ao lado do lanceiro', 'recrutamento', 'rara', 'spears',
        ['Bento Ferraz fica contigo', 'Protege e bate forte'], [
          d(1, 'O lanceiro abre espaço no tronco sem dizer nada. Tomás aponta com o queixo: "O Bento não vai com a cara de ninguém. Contigo, ele foi." Agora tu fazes parte da Ronda da Meia-Noite.', sentar('bento')),
        ]),
      op('sentarSinha', 'Aceitar o mate da benzedeira', 'recrutamento', 'rara', 'prayer',
        ['Dona Sinhá fica contigo', 'Cura e benze'], [
          d(1, 'Dona Sinhá te passa a cuia e olha a tua mão antes de soltar. "Esse aqui serve, Tomás." Agora tu fazes parte da Ronda da Meia-Noite.', sentar('sinha')),
        ]),
      op('sentarSete', 'Olhar o escuro com o rastreador', 'recrutamento', 'rara', 'deer-track',
        ['Sete fica contigo', 'Atira longe e lê rastros'], [
          d(1, 'Sete aproxima o lampião do chão atrás de ti. Ao lado das tuas pegadas há outras, que tu não tinhas visto. "Vieram contigo até aqui", ele diz, e pela primeira vez não ri. Agora tu fazes parte da Ronda da Meia-Noite.', sentar('sete')),
        ]),
    ] },

  { id: 'coracaoDoJarau', titulo: 'O Coração do Jarau', tipo: 'consequencia',
    texto: 'No fundo da gruta, um general de osso ditando ordens. Ao lado dele, sentada numa pedra, a Salamanca penteia o cabelo e olha para ti como quem já sabe.',
    fala: { quem: 'A Salamanca', texto: '— Ele não morre porque não sabe que acabou. E tu, o que tu queres que não acabe?' },
    escolhas: [
      op('verdade', 'Pedir a carta a Tomás', 'destino', 'lendaria', 'envelope',
        ['Tu sabes o que ele esconde', 'Pode acabar com a guerra dos mortos'], [
          d(1, 'Tu não precisas dizer nada além do ano. Tomás fecha os olhos. — Mil oitocentos e vinte e oito — ele repete, e põe a mão dentro do poncho.',
            [{ tipo: 'final', final: 'verdadeDeTomas' }]),
        ], { tipo: 'pistas', sobre: 'tomas', minimo: 4 }),
      op('enfrentar', 'Enfrentar o General', 'combate', 'epica', 'skull-crossed-bones',
        ['A última batalha', 'Se tu sabes por que ele luta, ele cai de vez'], [
          d(1, 'Vocês formam fileira. Do outro lado, os mortos também.', [batalha('general')]),
        ]),
      op('aceitarPacto', 'Aceitar o pacto', 'sobrenatural', 'amaldicoada', 'salamander',
        ['Ela te dá o Jarau', 'Encerra a campanha', 'Não tem volta'], [
          d(1, 'A mão dela é quente. O General se ajoelha. Atrás de ti, os teus companheiros dão um passo para trás.', [{ tipo: 'final', final: 'senhorDoJarau' }]),
        ]),
    ] },

  { id: 'filhoDoPorao', titulo: 'O Filho do Porão', tipo: 'consequencia',
    texto: 'Um rapaz com metade do rosto queimado fecha a estrada. "Tinha gente no porão", ele diz. "Minha mãe, minhas irmãs. Nós ouvimos vocês rindo lá fora." Ninguém tinha rido.',
    escolhas: [
      op('ajoelhar', 'Pedir perdão', 'narrativa', 'rara', 'prayer',
        ['Ele pode baixar a arma', 'Ele pode não baixar'], [
          d(2, 'Ele chora de raiva, cospe no chão e vai embora. O que ficou contigo pesa mais que a arma dele.',
            [carta('cinzasDaEstancia'), atr('todos', 'sanidade', -8), rep('povo', 5)], { com: ['payador', 2] }),
          d(2, 'Ele escuta até o fim. Depois assobia, e os outros saem do mato.', [carta('cinzasDaEstancia'), batalha('vingador')]),
        ]),
      op('lutar', 'Sacar primeiro', 'combate', 'comum', 'pistol-gun',
        ['Batalha certa', 'Começa com vantagem moral nenhuma'], [
          d(1, 'Alguém atira. Depois disso não há mais conversa.', [carta('cinzasDaEstancia'), conf(-8), batalha('vingador')]),
        ]),
      op('pagarOuro', 'Dar tudo o que têm', 'sobrevivencia', 'incomum', 'two-coins',
        ['Custa 40 moedas', 'Evita a batalha'], [
          d(1, 'Ele joga metade das moedas no barro, uma por uma, dizendo um nome para cada. Guarda o resto e some.',
            [rec('moedas', -40), carta('cinzasDaEstancia')]),
        ], { tipo: 'recurso', recurso: 'moedas', minimo: 40 }),
    ] },

  { id: 'portaAberta', titulo: 'Porta Aberta', tipo: 'consequencia',
    texto: 'Uma menina corre ao encontro dos cavalos. É a do porão da estância. "Eu disse que vocês eram de verdade!" A família tem um rancho novo, sopa no fogo e uma cama sobrando.',
    escolhas: [
      op('pousar', 'Aceitar o pouso', 'sobrevivencia', 'incomum', 'camp-cooking-pot',
        ['Cura a Ronda', 'Consome tempo'], [
          d(1, 'Faz tempo que ninguém dormia com o barulho de gente viva em volta.',
            [tempo(8), atr('todos', 'vitalidade', 35), atr('todos', 'coragem', 20), atr('todos', 'sanidade', 15)]),
        ]),
      op('perguntarGeneral', 'Perguntar o que eles viram', 'narrativa', 'rara', 'talk',
        ['Revela uma pista'], [
          d(1, 'O avô lembra da farda: "Era o General. Ele bateu na porta e perguntou, muito educado, se já tinha chegado a ordem dele."',
            [pista('general'), atr('todos', 'coragem', 8)]),
        ]),
      op('ensinar', 'Ensinar o velho a atirar', 'recrutamento', 'incomum', 'musket',
        ['Ganha a carta Vizinho Armado', 'O povo se defende melhor'], [
          d(1, 'Na terceira tentativa ele acerta a garrafa. Na quarta, acerta o galho onde uma coruja estava ouvindo.',
            [carta('vizinhoArmado'), rep('povo', 10), ameaca(-4)]),
        ]),
    ] },

  { id: 'cabecaAPremio', titulo: 'Cabeça a Prêmio', tipo: 'consequencia',
    texto: 'O teu rosto está pregado numa figueira. O desenho é ruim, mas o valor é bom. Embaixo da árvore, três homens comparam o papel contigo.',
    escolhas: [
      op('enfrentarCacadores', 'Resolver ali mesmo', 'combate', 'comum', 'bandit',
        ['Batalha certa', 'Eles têm moedas'], [d(1, 'O mais velho dobra o cartaz com cuidado, para não estragar.', [batalha('cacadores')])]),
      op('subornar', 'Cobrir a oferta', 'sobrevivencia', 'incomum', 'two-coins',
        ['Custa 45 moedas', 'Evita a batalha'], [d(1, 'Eles contam duas vezes. "Desenho parecido com ninguém", conclui o mais velho.', [rec('moedas', -45)])],
        { tipo: 'recurso', recurso: 'moedas', minimo: 45 }),
      op('fugirCacadores', 'Sair pelo banhado', 'estrategia', 'incomum', 'run',
        ['Cansa a Ronda', 'Eles podem achar o rastro'], [
          d(3, 'Vocês passam a noite com água pela cintura. Eles passam a noite xingando.', [tempo(4), atr('todos', 'energia', -20)], { com: ['guerrilheiro', 3] }),
          d(2, 'Cachorro. Ninguém tinha pensado no cachorro.', [atr('todos', 'energia', -10), batalha('cacadores')]),
        ]),
    ] },

  { id: 'precoDaSalamanca', titulo: 'O Preço da Salamanca', tipo: 'consequencia',
    texto: 'Quem voltou dos mortos não come, não dorme e olha para o Jarau o dia inteiro. À noite, uma voz de mulher sai da boca dele e pede o que é dela.',
    escolhas: [
      op('pagarComCarne', 'Pagar com o próprio corpo', 'sobrenatural', 'amaldicoada', 'bleeding-wound',
        ['Fere todos', 'Encerra a dívida'], [
          d(1, 'Um corte em cada mão. O sangue corre no sentido contrário, na direção do cerro.', [atr('todos', 'vitalidade', -20), atr('todos', 'corrupcao', 4)]),
        ]),
      op('recusarPagar', 'Recusar', 'destino', 'rara', 'crossed-swords',
        ['Ela manda cobrar', 'Batalha certa'], [
          d(1, '— Então eu mando buscar — diz a voz, sem raiva.', [ameaca(6), batalha('cavaleiro')]),
        ]),
      op('aumentarDivida', 'Pedir mais', 'sobrenatural', 'amaldicoada', 'salamander',
        ['Ganha a carta Sangue do Jarau', 'Todos se corrompem'], [
          d(1, 'A voz ri com vontade. — Desse eu gosto.', [carta('sangueDoJarau'), atr('todos', 'corrupcao', 14)]),
        ]),
    ] },

  { id: 'olhosAmigos', titulo: 'Olhos Amigos', tipo: 'consequencia',
    texto: 'Dois olhos brilham no escuro, na beira do acampamento. Não se aproximam. De manhã, há um veado abatido junto à fogueira, sem uma mordida.',
    escolhas: [
      op('agradecer', 'Deixar metade para ele', 'narrativa', 'rara', 'meat',
        ['Ganha comida', 'Fortalece a aliança'], [
          d(1, 'Na noite seguinte a carne sumiu. No lugar, um punhado de moedas velhas, arrumadas em fila.', [rec('comida', 5), rec('moedas', 25), atr('todos', 'coragem', 12)]),
        ]),
      op('seguirOlhos', 'Seguir os olhos', 'estrategia', 'incomum', 'paw',
        ['Ele quer mostrar algo'], [
          d(1, 'Ele para diante de uma pedra e raspa a terra. Embaixo, um baú de campanha com a insígnia do General.', [pista('general'), carta('cartaExtraviada'), tempo(2)]),
        ]),
      op('espantar', 'Espantar a criatura', 'combate', 'comum', 'torch',
        ['A Ronda dorme tranquila'], [
          d(1, 'Um tiro para o alto. Os olhos se apagam devagar, como quem entende.', [conf(5), atr('todos', 'coragem', 5)]),
        ]),
    ] },

  { id: 'quemFicou', titulo: 'Quem Ficou para Trás', tipo: 'consequencia',
    texto: 'O balseiro está sentado na beira da estrada, molhado e queimado ao mesmo tempo. Ele não pisca. "A corda", ele diz. "Vocês esqueceram a minha corda."',
    escolhas: [
      op('devolverCorda', 'Devolver a corda', 'narrativa', 'incomum', 'rope-coil',
        ['Encarar o que fizeram', 'Custa sanidade'], [
          d(1, 'Ele enrola a corda no braço, agradece e desaparece como fumaça de vela. Ninguém consegue tirar o cheiro de queimado da roupa.', [atr('todos', 'sanidade', -10), ameaca(-5)]),
        ]),
      op('enfrentarBalseiro', 'Atacar', 'combate', 'comum', 'crossed-swords',
        ['Batalha certa'], [d(1, 'Ele se levanta. Os outros afogados também.', [batalha('mortosDoCampo')])]),
      op('correrDeNovo', 'Correr de novo', 'destino', 'amaldicoada', 'run',
        ['Funciona, como da outra vez'], [d(1, 'Vocês galopam até os cavalos espumarem. Em cada curva, ele está sentado na beira da estrada.', [atr('todos', 'coragem', -18), trauma])]),
    ] },

  { id: 'umRostoConhecido', titulo: 'Um Rosto Conhecido', tipo: 'consequencia',
    texto: 'Faz dias que alguma coisa segue a Ronda. Hoje ela não se esconde. Usa a roupa de alguém que já comeu ao lado de vocês.',
    fala: tomas('— Eu devia ter feito isso antes. Me perdoa.'),
    escolhas: [
      op('acabarSofrimento', 'Acabar com o sofrimento', 'combate', 'epica', 'half-dead',
        ['Enfrenta quem foi teu companheiro', 'Recompensa épica'], [d(1, 'Por um instante ele sorri, como se agradecesse. Só por um instante.', [batalha('reencontro')])]),
      op('chamarPeloNome', 'Chamar pelo nome', 'narrativa', 'rara', 'talk',
        ['Pode ir embora em paz', 'Pode atacar'], [
          d(2, 'Ele inclina a cabeça, solta o que tinha nas mãos e some no capim. Na manhã seguinte, a cuia dele não está mais na mala.', [atr('todos', 'sanidade', -6), conf(10)], { com: ['payador', 2] }),
          d(2, 'O nome é a última coisa que ele não aguenta ouvir.', [batalha('reencontro')]),
        ]),
      op('oferecerSacrificio', 'Deixar comida e fugir', 'sobrevivencia', 'comum', 'meat',
        ['Perde comida', 'Todos sentem vergonha'], [d(1, 'Atrás de vocês, por muito tempo, alguém mastiga e chora.', [rec('comida', -5), conf(-10), atr('todos', 'coragem', -10)])]),
    ] },

  { id: 'umDosDois', titulo: 'Um dos Dois', tipo: 'consequencia',
    texto: '{a} e {b} não se olham faz dias. Hoje um deles amolou a faca olhando para o outro. A fogueira inteira ficou quieta.',
    fala: tomas('— Isso não se cura com mate. Resolve agora, ou a noite resolve por ti.'),
    escolhas: [
      op('ouvirOsDois', 'Ouvir os dois até o fim', 'narrativa', 'rara', 'conversation',
        ['Pode encerrar a rixa', 'Um dos dois pode ir embora'], [
          d(3, 'Leva a noite inteira. Eles gritam, depois falam, depois ficam sem nada para dizer. De manhã, {a} estende a cuia. {b} aceita.',
            [tempo(6), { tipo: 'rixaResolvida' }], { com: ['payador', 3] }),
          d(2, 'No meio da conversa sai uma palavra que não tem volta. Um deles junta as coisas em silêncio.', [tempo(4), { tipo: 'rixaSeparada' }]),
        ]),
      op('mandarEmbora', 'Mandar um embora', 'destino', 'incomum', 'footprint',
        ['Acaba com a rixa', 'A Ronda perde alguém'], [
          d(1, 'Tu dizes o que ninguém queria dizer. O que vai não discute. O que fica também não agradece.', [{ tipo: 'rixaSeparada' }, conf(-4)]),
        ]),
      op('dueloDeFaca', 'Deixar que briguem', 'combate', 'comum', 'bowie-knife',
        ['Acaba com a rixa', 'Alguém vai sangrar'], [
          d(1, 'Dura menos do que se esperava. Quando os dois param, mal se aguentam em pé, e um segura o outro.',
            [{ tipo: 'rixaResolvida' }, atr('aleatorio', 'vitalidade', -30), atr('todos', 'coragem', -5)]),
        ]),
    ] },

  { id: 'cartaNoPoncho', titulo: 'A Carta no Poncho', tipo: 'consequencia',
    texto: 'Tomás dorme sentado, coisa que nunca faz. Do poncho aparece a ponta de um papel amarelo, com um selo de 1828.',
    escolhas: [
      op('lerCarta', 'Puxar a carta', 'destino', 'epica', 'envelope',
        ['Revela o segredo de Tomás', 'Ele pode acordar'], [
          d(1, '"Cessem as hostilidades. A guerra acabou." Quando tu levantas os olhos, Tomás está acordado, olhando a fogueira. — Agora tu também carrega — ele diz.',
            [pista('tomas', 2), pista('general'), conf(-5)]),
        ], { tipo: 'cartaDestino', carta: 'independente' }),
      op('perguntarManha', 'Perguntar de manhã', 'narrativa', 'incomum', 'talk',
        ['Mais honesto', 'Revela menos'], [
          d(1, '— Fui estafeta — ele admite. — Uma vez cheguei tarde. — E não diz mais nada até o meio-dia.', [pista('tomas'), conf(8)]),
        ]),
      op('cobrirTomas', 'Cobrir ele com o poncho', 'sobrevivencia', 'comum', 'poncho',
        ['A Ronda confia mais em ti'], [d(1, 'Ele murmura um pedido de desculpas a alguém que não está ali.', [conf(12)])]),
    ] },
]

// ================================================================ eventos aleatórios

const aleatorios: Evento[] = [
  { id: 'homemDoLampiao', titulo: 'O Homem do Lampião', tipo: 'aleatorio', se: [{ tipo: 'noite', valor: true }], peso: 2,
    texto: 'Uma luz balança no meio da estrada. O homem que a segura tem o rosto na sombra e a voz muito gentil. "Perdidos? Eu conheço um atalho."',
    escolhas: [
      op('aceitarLampiao', 'Seguir a luz', 'sobrenatural', 'amaldicoada', 'old-lantern',
        ['Chega mais rápido', 'Alguém vai esquecer alguma coisa'], [
          d(1, 'Em meia hora vocês andam o que levaria um dia. Na chegada, um dos teus pergunta, sem aflição, como se chamava o próprio pai.', [tempo(-3), { tipo: 'esquecer' }]),
        ]),
      op('recusarLampiao', 'Agradecer e seguir', 'narrativa', 'comum', 'footprint',
        ['Continua no escuro', 'A estrada fica mais longa'], [
          d(1, '— Fica para a próxima — ele diz. E vocês entendem que vai ter uma próxima.', [tempo(2), atr('todos', 'coragem', -5)]),
        ]),
      op('apagarLampiao', 'Apagar o lampião', 'combate', 'rara', 'candle-light',
        ['Alguém precisa ter coragem', 'O que há no escuro?'], [
          d(2, 'A chama morre com um suspiro. No chão ficam o lampião vazio e dezenas de lembranças que não são de vocês.', [rec('prata', 2), ameaca(-5), pista('tomas')], { com: ['missioneiro', 2] }),
          d(3, 'A luz se apaga. A voz gentil, não. Agora ela vem de todos os lados.', [atr('todos', 'sanidade', -12), atr('todos', 'coragem', -8)]),
        ]),
    ] },
  { id: 'mascateNaEstrada', titulo: 'A Carroça do Mascate', tipo: 'aleatorio', areas: ['campos', 'ruinas'], se: [desconhecido('gumercindo')],
    texto: 'Uma carroça atolada até o eixo. O dono, muito calmo, embaralha umas cartas em cima da carga.',
    fala: dizendo('Gumercindo', 'gumercindo')('— Se me ajudam, eu faço um preço.'),
    escolhas: [
      op('ajudarMascate', 'Desatolar a carroça', 'recrutamento', 'rara', 'old-wagon',
        ['Cansa a Ronda', 'Ele pode querer ir junto'], [
          d(2, 'A carroça sai do barro e ele olha para o céu. "Ando sozinho demais para o que tem andando por aí."', [atr('todos', 'energia', -12), recrutar('gumercindo')]),
          d(1, 'Ele paga com um embrulho e um piscar de olho.', [atr('todos', 'energia', -12), carta('polvoraSeca'), rec('erva', 2)]),
        ]),
      op('comprarMascate', 'Comprar alguma coisa', 'equipamento', 'comum', 'knapsack',
        ['Custa 20 moedas', 'Carta de equipamento'], [d(1, '"Esse aqui era de um padre. Ele não precisa mais."', [rec('moedas', -20), carta('ponchoBento')])],
        { tipo: 'recurso', recurso: 'moedas', minimo: 20 }),
      op('roubarMascate', 'Roubar a carga', 'destino', 'amaldicoada', 'robber-hand',
        ['Muitas moedas', 'Alguém vai te procurar'], [
          d(1, 'Ele nem reage. Só anota alguma coisa num caderninho e pergunta como se escreve o teu nome.', [rec('moedas', 55), rec('comida', 4), carta('procurado'), rep('povo', -10), agendar('cabecaAPremio', 1)]),
        ]),
    ] },
  { id: 'soldadoNaVala', titulo: 'O Soldado na Vala', tipo: 'aleatorio', areas: ['campos', 'ruinas'], se: [{ tipo: 'marca', marca: 'salvouSoldado', ausente: true }],
    texto: 'Um soldado imperial ferido segura a barriga com as duas mãos. Não pede socorro. Pergunta se vocês têm água.',
    escolhas: [
      op('salvarSoldado', 'Salvar a vida dele', 'destino', 'epica', 'bandage-roll',
        ['Consome tempo', 'Ele não vai esquecer'], [
          d(1, 'Três horas de febre, reza e agulha. Ele sobrevive. Antes de ir, aprende o nome de cada um de vocês.', [tempo(3), carta('dividaDeSangue'), marca('salvouSoldado'), rep('imperiais', 10)]),
        ]),
      op('interrogar', 'Trocar água por informação', 'estrategia', 'comum', 'talk',
        ['Revela uma pista', 'Ele não tem muito tempo'], [
          d(1, '"O comando sabe do General. Mandaram a gente não chegar perto e não contar." Ele bebe a água toda.', [pista('general'), marca('salvouSoldado')]),
        ]),
      op('saquearSoldado', 'Pegar as botas e a arma', 'sobrevivencia', 'comum', 'pistol-gun',
        ['Munição e moedas', 'Pesa na consciência'], [
          d(1, 'As botas servem. Ninguém comenta.', [rec('municao', 8), rec('moedas', 15), conf(-6), atr('todos', 'sanidade', -4), marca('salvouSoldado')]),
        ]),
    ] },
  { id: 'payadorNaPulperia', titulo: 'Duelo na Pulperia', tipo: 'aleatorio', areas: ['campos', 'ruinas'], se: [desconhecido('cirilo')],
    texto: 'Na pulperia, um payador desafia qualquer um para um duelo de versos. As cordas do violão dele estão manchadas de sangue seco.',
    fala: dizendo('Cirilo', 'cirilo')('— Quem perder paga a canha. Quem ganhar me conta o que anda caçando.'),
    escolhas: [
      op('duelar', 'Aceitar o desafio', 'narrativa', 'incomum', 'guitar',
        ['Pode ganhar um amigo', 'Pode passar vergonha'], [
          d(3, 'Verso vai, verso vem, até que ele ri e baixa o violão. "Com quem luta assim, eu ando junto."', [recrutar('cirilo'), atr('todos', 'coragem', 8)]),
          d(1, 'A rima não vem. A pulperia inteira ri, e até que faz bem.', [atr('todos', 'coragem', -4), atr('todos', 'sanidade', 6)]),
        ]),
      op('ouvirMilonga', 'Pagar uma canha e ouvir', 'sobrevivencia', 'comum', 'square-bottle',
        ['Custa 8 moedas', 'Descansa a cabeça'], [d(1, 'Por meia hora ninguém pensa no escuro.', [rec('moedas', -8), atr('todos', 'sanidade', 14), atr('todos', 'coragem', 8)])],
        { tipo: 'recurso', recurso: 'moedas', minimo: 8 }),
      op('perguntarBoatos', 'Perguntar dos boatos', 'narrativa', 'comum', 'conversation',
        ['Revela informações', 'Pode chamar atenção'], [
          d(2, 'Um velho cochicha: "Teu chefe não envelhece, guri. Eu era menino e ele já tinha essa cara."', [pista('tomas')]),
          d(1, 'O silêncio que se faz é resposta suficiente. E dois homens saem pelos fundos.', [rep('imperiais', -5), batalha('patrulha')]),
        ]),
    ] },
  { id: 'potroNegro', titulo: 'O Potro Negro', tipo: 'aleatorio', areas: ['campos', 'ruinas'], se: [desconhecido('firmina')],
    texto: 'Um cavalo negro sem marca pasta ao lado da estrada. Uma domadora, com o braço enfaixado, observa de longe.',
    fala: dizendo('Firmina', 'firmina')('— Aquele ali eu não consegui.'),
    escolhas: [
      op('domarPotro', 'Tentar a doma', 'equipamento', 'rara', 'horse-head',
        ['Pode ganhar um bom cavalo', 'Pode machucar'], [
          d(2, 'Ele empina, derruba, empina de novo. Depois encosta a testa no teu peito e fica quieto.', [item('crioulo'), atr('todos', 'coragem', 5)], { com: ['domador', 3] }),
          d(2, 'O coice pega de raspão. De raspão já é bastante.', [atr('aleatorio', 'vitalidade', -28)]),
        ]),
      op('chamarDomador', 'Chamar a domadora', 'recrutamento', 'rara', 'lasso',
        ['Custa 20 moedas', 'Ela conhece bicho estranho'], [d(1, '"Vocês caçam aquilo? Então eu vou. Um deles me deixou uma marca, e eu quero devolver."', [rec('moedas', -20), recrutar('firmina')])],
        { tipo: 'recurso', recurso: 'moedas', minimo: 20 }),
      op('deixarPotro', 'Deixar o bicho em paz', 'narrativa', 'comum', 'high-grass',
        ['Nada se ganha', 'Quase nada'], [d(1, 'O cavalo segue vocês por uma légua, ao longe, como quem confere o caminho.', [atr('todos', 'sanidade', 6), atr('todos', 'coragem', 5)])]),
    ] },
  { id: 'casaDaRosa', titulo: 'A Casa Queimada', tipo: 'aleatorio', areas: ['campos', 'ruinas'], se: [desconhecido('rosa')],
    texto: 'Uma mulher varre o chão de uma casa que não tem mais paredes. Tem um trabuco encostado na vassoura. Ou o contrário.',
    escolhas: [
      op('oferecerJustica', 'Oferecer um lugar na Ronda', 'recrutamento', 'rara', 'hood',
        ['Ela sabe lutar', 'Ela não confia em ninguém'], [
          d(2, 'Ela varre mais um pouco, pensando. Larga a vassoura. Fica com o trabuco.', [recrutar('rosa')]),
          d(1, '"Já me ofereceram justiça. Duas vezes. Olha em volta."', [rep('povo', 5), carta('tocaiaNoCapim')]),
        ]),
      op('ajudarParede', 'Levantar uma parede', 'sobrevivencia', 'comum', 'brick-wall',
        ['Consome tempo e energia', 'O povo fica sabendo'], [d(1, 'Uma parede não é uma casa. Mas ela encosta a mão no barro fresco e fica ali um bom tempo.', [tempo(4), atr('todos', 'energia', -10), rep('povo', 15), conf(6)])]),
      op('perguntarCulpado', 'Perguntar quem queimou', 'narrativa', 'comum', 'burning-embers',
        ['Escolher um lado', 'O outro vai saber'], [
          d(1, '"Os de verde." Vocês contam a história na primeira pulperia, com nome e patente.', [rep('farroupilhas', 10), rep('imperiais', -10), rec('municao', 5)]),
          d(1, '"Os de lenço vermelho." Vocês contam a história na primeira pulperia, com nome e patente.', [rep('imperiais', 10), rep('farroupilhas', -10), rec('municao', 5)]),
        ]),
    ] },
  { id: 'tropaParada', titulo: 'A Tropa Parada', tipo: 'aleatorio', areas: ['campos', 'ruinas'], se: [desconhecido('francisco')],
    texto: 'Duzentas cabeças de gado, todas viradas para o mesmo lado, sem mastigar. O tropeiro segura o cavalo pela rédea e não tira os olhos do escuro.',
    fala: dizendo('Francisco', 'francisco')('— Faz uma hora que elas estão assim. Bicho não reza. Mas isso aí parece reza.'),
    escolhas: [
      op('tocarTropa', 'Tocar a tropa com ele', 'recrutamento', 'rara', 'saddle',
        ['Consome tempo e energia', 'Ele pode querer ir junto'], [
          d(2, 'O gado só anda quando vocês passam na frente. De manhã, ele entrega a tropa a outro capataz e volta a galope. "Boi eu sei contar. Aquilo lá, não."',
            [tempo(4), atr('todos', 'energia', -10), recrutar('francisco')]),
          d(1, 'A tropa anda. Ele agradece com charque e segue para o norte, sem olhar para trás.', [tempo(4), atr('todos', 'energia', -10), rec('comida', 6)]),
        ]),
      op('olharAdiante', 'Ver o que elas olham', 'combate', 'incomum', 'torch',
        ['Batalha provável', 'O tropeiro paga'], [
          d(2, 'O que elas olham também estava olhando.', [rec('moedas', 30), batalha('lobisomem')]),
          d(1, 'Não há nada ali. Quando vocês se viram, as duzentas cabeças estão olhando para vocês.', [rec('moedas', 15), atr('todos', 'sanidade', -7)]),
        ]),
      op('pedirRes', 'Pedir uma rês', 'sobrevivencia', 'comum', 'meat',
        ['Comida para a Ronda', 'A carne pode vir estranha'], [
          d(2, 'Ele separa uma novilha sem discutir. "Leva. Essa ainda está mastigando."', [rec('comida', 8)]),
          d(1, 'A carne não pega sal e não esfria. Vocês comem assim mesmo.', [rec('comida', 6), atr('aleatorio', 'corrupcao', 6)]),
        ]),
    ] },
  { id: 'patrulhaNaPonte', titulo: 'Patrulha na Ponte', tipo: 'aleatorio', areas: ['campos', 'ruinas'],
    texto: 'Uma patrulha imperial fecha a ponte. O cabo quer ver documentos que ninguém tem.',
    fala: dizendo('Soldado imperial', 'soldado')('— Se tiverem papel, mostrem logo. Ninguém aqui quer estar nesta ponte quando escurecer.'),
    escolhas: [
      op('enganarPatrulha', 'Inventar uma história', 'narrativa', 'incomum', 'talk',
        ['Pode passar sem luta', 'Precisa de boa lábia'], [
          d(2, 'Vocês são uma procissão, claro. Todo mundo sabe que procissão anda armada nesta terra.', [atr('todos', 'coragem', 5)], { com: ['mascate', 3] }),
          d(2, '"Procissão de quê?", pergunta o cabo. O silêncio dura meio segundo a mais do que devia.', [batalha('patrulha')]),
        ]),
      op('pagarPedagio', 'Pagar o pedágio', 'sobrevivencia', 'comum', 'two-coins',
        ['Custa 18 moedas', 'Sem perguntas'], [d(1, 'O cabo descobre que o documento era dispensável.', [rec('moedas', -18), rep('imperiais', 5)])], { tipo: 'recurso', recurso: 'moedas', minimo: 18 }),
      op('forcarPonte', 'Forçar a passagem', 'combate', 'comum', 'cavalry',
        ['Batalha certa', 'Agrada aos farrapos'], [d(1, 'Alguém esporeia o cavalo. Pronto, está decidido.', [rep('farroupilhas', 10), rep('imperiais', -15), batalha('patrulha')])]),
      op('venderInformacao', 'Oferecer serviço ao cabo', 'destino', 'amaldicoada', 'envelope',
        ['Moedas fáceis', 'O Império passa a contar contigo'], [d(1, 'Ele anota o teu nome num livro preto. "O capitão gosta de gente que sabe ouvir."', [rec('moedas', 35), rep('imperiais', 15), conf(-8), marca('contatoImperial')])]),
    ] },
  { id: 'criancaNoPoco', titulo: 'A Voz no Poço', tipo: 'aleatorio',
    texto: 'De dentro de um poço seco, uma criança chama. Não há casa por perto. Nem corda. Nem motivo para um poço ali. Um guri de roupa rasgada para a dez passos e não chega mais perto.',
    fala: dizendo('Nico', 'nico')('— Não desce. Ontem ela me chamou com a voz do meu irmão.'),
    escolhas: [
      op('descerPoco', 'Descer', 'narrativa', 'incomum', 'well',
        ['Pode ser uma criança', 'Pode não ser'], [
          d(2, 'Era uma criança. Ela não solta o teu pescoço até a vila seguinte.', [rep('povo', 15), conf(8), atr('todos', 'coragem', 6)], { com: ['rastreador', 1] }),
          d(2, 'No fundo há um espelho d\'água. O teu reflexo é quem está chamando.', [trauma, atr('todos', 'sanidade', -8), rec('prata', 1)]),
        ]),
      op('jogarLuz', 'Jogar uma tocha antes', 'estrategia', 'comum', 'torch',
        ['Mais seguro', 'O que for, vai se zangar'], [
          d(1, 'A luz cai e mostra ossos arrumados em círculo, com cuidado. A voz para de brincar.', [batalha('lobisomem')]),
          d(2, 'A luz cai, e cai, e continua caindo. Vocês decidem que não era nada.', [atr('todos', 'sanidade', -5)]),
        ]),
      op('taparPoco', 'Tapar o poço', 'destino', 'rara', 'stone-pile',
        ['Resolve o problema', 'Ninguém nunca vai saber'], [d(1, 'Pedra por pedra. A voz pede por favor até a última.', [atr('todos', 'sanidade', -10), ameaca(-6)])]),
    ] },
  { id: 'arvoreDosEnforcados', titulo: 'A Figueira dos Enforcados', tipo: 'aleatorio',
    texto: 'Uma figueira carregada de cordas vazias. O vento sopra para o norte. As cordas balançam para o sul.',
    escolhas: [
      op('cortarCordas', 'Cortar as cordas', 'narrativa', 'incomum', 'bowie-knife',
        ['Dá descanso aos mortos', 'Consome tempo'], [d(1, 'A cada corda cortada, um suspiro. Na última, alguém diz o próprio nome, para que fique registrado.', [tempo(2), atr('todos', 'corrupcao', -5), ameaca(-4)])]),
      op('levarCorda', 'Levar uma corda', 'equipamento', 'rara', 'rope-coil',
        ['Dizem que dá sorte', 'Pertence a alguém'], [d(1, 'A corda é quente. À noite, ela muda de lugar dentro da mala.', [carta('lacoDeCouro'), carta('boleadeiras'), atr('aleatorio', 'corrupcao', 10)])]),
      op('dormirFigueira', 'Acampar embaixo dela', 'sobrevivencia', 'comum', 'campfire',
        ['Abrigo da chuva', 'Companhia'], [
          d(1, 'De madrugada, alguém conta os que dormem. Dá um a mais.', [atr('todos', 'energia', 20), atr('todos', 'coragem', -10)]),
          d(1, 'Ninguém sonha. É a melhor noite em semanas.', [atr('todos', 'energia', 25), atr('todos', 'vitalidade', 10)]),
        ]),
    ] },
  { id: 'temporal', titulo: 'Temporal no Descampado', tipo: 'aleatorio',
    texto: 'O céu fica verde e depois preto. O primeiro raio cai a cem braças e deixa o ar com gosto de ferro.',
    escolhas: [
      op('galoparTemporal', 'Galopar até o capão', 'estrategia', 'comum', 'lightning-storm',
        ['Mantém o ritmo', 'Alguém pode cair'], [
          d(2, 'Vocês chegam encharcados, rindo de nervoso.', [atr('todos', 'energia', -10), atr('todos', 'coragem', 5)]),
          d(1, 'Um cavalo escorrega. O dono dele também.', [atr('todos', 'energia', -10), atr('aleatorio', 'vitalidade', -22)]),
        ]),
      op('esperarTemporal', 'Deitar no chão e esperar', 'sobrevivencia', 'comum', 'heavy-rain',
        ['Consome tempo', 'Perde comida molhada'], [d(1, 'Três horas de cara no barro. A farinha virou cola.', [tempo(3), rec('comida', -2)])]),
      op('desafiarRaio', 'Erguer a lança ao céu', 'sobrenatural', 'epica', 'lightning-tree',
        ['Loucura', 'Os antigos faziam isso'], [
          d(1, 'O raio desce pela lança, passa pelo braço e fica. Desde então, a mão dele faz faísca no escuro.', [carta('cargaFinal'), atr('aleatorio', 'vitalidade', -30)]),
          d(1, 'O raio cai ao lado. Quando a vista volta, há uma marca de mão queimada no chão, grande demais.', [atr('todos', 'coragem', -10), ameaca(3)]),
        ]),
    ] },
  { id: 'velorioSemMorto', titulo: 'Velório sem Morto', tipo: 'aleatorio',
    texto: 'Uma família vela um caixão vazio. "Ele saiu faz pouco", explica a viúva, servindo o café. "Mas volta para o enterro."',
    fala: dizendo('Padre Honório', 'honorio')('— Já me pagaram pela reza. Eu devia ter perguntado onde estava o morto.'),
    escolhas: [
      op('esperarMorto', 'Esperar com a família', 'combate', 'incomum', 'coffin',
        ['Batalha provável', 'A família agradece'], [
          d(3, 'Ele volta, como prometido. Traz visita.', [rep('povo', 15), rec('erva', 2), batalha('poraoDaEstancia')]),
          d(1, 'Ele entra, tira o chapéu, deita e cruza as mãos. O enterro é muito bonito.', [rep('povo', 10), atr('todos', 'sanidade', 5)], { com: ['missioneiro', 2] }),
        ]),
      op('benzerCaixao', 'Benzer o caixão', 'sobrenatural', 'rara', 'holy-water',
        ['Usa ervas medicinais', 'Evita a batalha'], [d(1, 'Quando ele volta, o caixão o reconhece. A tampa se fecha sozinha.', [rec('ervasMedicinais', -1), rep('povo', 12), carta('aguaBenta')])],
        { tipo: 'recurso', recurso: 'ervasMedicinais', minimo: 1 }),
      op('tomarCafe', 'Tomar o café e ir', 'sobrevivencia', 'comum', 'coffee-mug',
        ['Recupera energia', 'Não é problema de vocês'], [d(1, 'O café é forte. Na estrada, vocês cruzam com um homem de terno que cumprimenta com a cabeça.', [atr('todos', 'energia', 18), atr('todos', 'coragem', -6)])]),
    ] },
  { id: 'desertores', titulo: 'Desertores', tipo: 'aleatorio', areas: ['campos', 'ruinas'],
    texto: 'Dois homens, um de farda verde e outro de lenço vermelho, dividem a mesma manta e o mesmo medo. "A gente cansou de se matar", diz um deles.',
    escolhas: [
      op('dividirComida', 'Dividir a comida', 'narrativa', 'incomum', 'meat',
        ['Custa 3 de comida', 'Eles sabem coisas'], [d(1, 'De barriga cheia, eles contam: "Os mortos têm um general. Ele chama por um estafeta. Chama toda noite."', [rec('comida', -3), pista('general'), rep('povo', 5)])],
        { tipo: 'recurso', recurso: 'comida', minimo: 3 }),
      op('entregarDesertores', 'Entregar os dois', 'destino', 'amaldicoada', 'handcuffed',
        ['Recompensa dos dois exércitos', 'A Ronda não vai gostar'], [d(1, 'Cada exército paga pelo seu. Eles se despedem com um aperto de mão.', [rec('moedas', 45), rep('imperiais', 10), rep('farroupilhas', 10), conf(-15), carta('covardia')])]),
      op('ensinarCaminho', 'Mostrar a estrada do oeste', 'estrategia', 'comum', 'footprint',
        ['Não custa nada', 'Eles deixam as armas'], [d(1, 'Eles não vão precisar de fuzil para plantar milho. Pelo menos é o que esperam.', [rec('municao', 7), atr('todos', 'sanidade', 5)])]),
    ] },
  { id: 'cavaleiroAoLonge', titulo: 'À Mesma Distância', tipo: 'aleatorio', se: [{ tipo: 'noite', valor: true }],
    texto: 'Faz três noites que o mesmo cavaleiro acompanha a Ronda, sempre na coxilha ao lado, sempre à mesma distância. Hoje ele acenou.',
    escolhas: [
      op('acenarVolta', 'Acenar de volta', 'narrativa', 'incomum', 'mounted-knight',
        ['Educação não custa', 'Ou custa'], [
          d(1, 'Ele inclina a cabeça, vira o cavalo e some. No lugar dele fica um embrulho de prata, embrulhado num rosto de pano.', [rec('prata', 2), atr('todos', 'sanidade', -5)]),
          d(1, 'Ele entende como convite.', [batalha('cavaleiro')]),
        ]),
      op('atirarCavaleiro', 'Atirar', 'combate', 'comum', 'musket',
        ['Consome munição', 'Batalha provável'], [
          d(3, 'A bala atravessa e não faz diferença. Agora ele vem.', [rec('municao', -3), batalha('cavaleiro')]),
          d(1, 'O tiro acerta o chapéu. Embaixo não há nada. O chapéu cai, e o resto também.', [rec('municao', -3), atr('todos', 'coragem', 12)], { com: ['rastreador', 1] }),
        ]),
      op('apagarFogo', 'Apagar o fogo e seguir no escuro', 'estrategia', 'comum', 'night-sleep',
        ['Perde o descanso', 'Pode despistar'], [d(1, 'Vocês andam de mãos dadas, como crianças. De manhã, a coxilha está vazia.', [tempo(2), atr('todos', 'energia', -14), atr('todos', 'coragem', -4)])]),
    ] },
  { id: 'ervaRara', titulo: 'O Canteiro da Falecida', tipo: 'aleatorio',
    texto: 'No quintal de um rancho vazio, um canteiro de ervas perfeitamente cuidado. A terra foi regada hoje.',
    escolhas: [
      op('colherErvas', 'Colher com licença', 'sobrevivencia', 'comum', 'herbs-bundle',
        ['Ganha ervas medicinais', 'Convém pedir em voz alta'], [
          d(3, 'Uma brisa dobra as folhas certas na direção da tua mão.', [rec('ervasMedicinais', 2), rec('erva', 1)], { com: ['benzedeira', 2] }),
          d(1, 'As ervas murcham na mão. Uma cadeira de balanço para de ranger dentro do rancho.', [rec('ervasMedicinais', 1), atr('todos', 'coragem', -7)]),
        ]),
      op('regarCanteiro', 'Regar e deixar uma vela', 'narrativa', 'incomum', 'candle-light',
        ['Consome tempo', 'Acalma quem está ali'], [d(1, 'Na saída, há um pão quente em cima da cerca. Ninguém pergunta.', [tempo(1), rec('comida', 3), atr('todos', 'corrupcao', -4), atr('todos', 'sanidade', 6)])]),
      op('entrarRancho', 'Entrar no rancho', 'narrativa', 'rara', 'house',
        ['Pode haver algo de valor', 'A dona está em casa'], [
          d(1, 'Ela está. Oferece uma cadeira, um chá e um rosário. "Leva. Eu já usei tudo o que tinha para usar."', [carta('rezaAntiga'), atr('todos', 'sanidade', -4)]),
          d(1, 'Ela está. E não gosta de visita.', [batalha('bruxaDaMata')]),
        ]),
    ] },
  { id: 'espelhoDaLagoa', titulo: 'A Lagoa Parada', tipo: 'aleatorio', se: [{ tipo: 'noite', valor: true }],
    texto: 'A lagoa reflete a lua, o capim e os cavalos. Não reflete vocês.',
    escolhas: [
      op('beberLagoa', 'Beber da água', 'sobrenatural', 'amaldicoada', 'water-drop',
        ['Cura tudo', 'Alguma coisa entra junto'], [d(1, 'As feridas se fecham sem cicatriz. A sede não passa.', [atr('todos', 'vitalidade', 50), atr('todos', 'corrupcao', 9)])]),
      op('jogarPrata', 'Jogar prata na lagoa', 'narrativa', 'rara', 'metal-bar',
        ['Custa 1 de prata', 'Os reflexos voltam'], [d(1, 'Um círculo, dois, três. Quando a água para, vocês estão lá. Um pouco mais velhos, mas estão.', [rec('prata', -1), atr('todos', 'corrupcao', -10), atr('todos', 'sanidade', 8)])],
        { tipo: 'recurso', recurso: 'prata', minimo: 1 }),
      op('contornarLagoa', 'Dar a volta', 'estrategia', 'comum', 'footprint',
        ['Consome tempo', 'Não olhar é o melhor'], [d(1, 'Alguém olha. Sempre alguém olha.', [tempo(2), atr('aleatorio', 'sanidade', -10)])]),
    ] },
  { id: 'fogoNoBanhado', titulo: 'Fogo no Banhado', tipo: 'aleatorio', areas: ['ruinas', 'jarau'], se: [{ tipo: 'noite', valor: true }],
    texto: 'Uma linha azul desliza por baixo da água, devagar, acompanhando o passo dos cavalos.',
    escolhas: [
      op('fecharOlhos', 'Fechar os olhos e parar', 'narrativa', 'incomum', 'snake',
        ['É o que os antigos mandam', 'Exige coragem'], [
          d(3, 'O calor passa rente ao rosto, demora e vai embora. Ninguém abriu os olhos. Quase ninguém.', [atr('todos', 'coragem', -6), carta('olhoDeBoitata')]),
          d(2, 'Alguém espiou.', [atr('aleatorio', 'sanidade', -18), batalha('cobraDeFogo')]),
        ]),
      op('atacarCobra', 'Atacar a luz', 'combate', 'rara', 'crossed-swords',
        ['Enfrenta o Boitatá', 'Boa recompensa'], [d(1, 'A água se levanta com vocês dentro.', [batalha('cobraDeFogo')])]),
      op('oferecerGado', 'Deixar comida na margem', 'sobrevivencia', 'comum', 'meat',
        ['Custa 3 de comida', 'Evita a batalha'], [d(1, 'A luz rodeia a carne, apaga-se um instante e segue rio abaixo.', [rec('comida', -3)])], { tipo: 'recurso', recurso: 'comida', minimo: 3 }),
    ] },
  { id: 'jogoDeOsso', titulo: 'Jogo do Osso', tipo: 'aleatorio', areas: ['campos', 'ruinas'],
    texto: 'Quatro homens jogam osso à beira da estrada. Três têm cavalo. O quarto não tem sombra.',
    escolhas: [
      op('apostarMoedas', 'Apostar 15 moedas', 'narrativa', 'comum', 'two-coins',
        ['Pode dobrar', 'Pode perder'], [
          d(1, 'Deu sorte. Os três resmungam. O quarto aplaude.', [rec('moedas', 25)]),
          d(1, 'Deu culo. O quarto homem sorri com pena sincera.', [rec('moedas', -15)]),
        ], { tipo: 'recurso', recurso: 'moedas', minimo: 15 }),
      op('apostarAlma', 'Jogar contra o quarto homem', 'sobrenatural', 'epica', 'dice-six-faces-three',
        ['Ele aposta coisas raras', 'Tu apostas outra coisa'], [
          d(1, 'Ele perde e parece encantado com a novidade. "Leva. Faz tempo que ninguém me ganhava."', [carta('juramentoDaRonda')], { com: ['mascate', 1] }),
          d(1, '"Não precisa me pagar agora", ele diz, tirando um fio de cabelo do teu ombro.', [atr('todos', 'corrupcao', 7), agendar('precoDaSalamanca', 1)]),
        ]),
      op('soOlhar', 'Só assistir', 'sobrevivencia', 'comum', 'eyeball',
        ['Descansa um pouco', 'Aprende alguma coisa'], [d(1, 'O osso nunca cai do mesmo jeito para quem não tem sombra. Bom saber.', [tempo(1), atr('todos', 'energia', 10), atr('todos', 'coragem', 5)])]),
    ] },
  { id: 'procissaoDasAlmas', titulo: 'Procissão das Almas', tipo: 'aleatorio', se: [{ tipo: 'noite', valor: true }],
    texto: 'Uma fila de velas atravessa a estrada. Quem as carrega não toca o chão. Uma das velas está sobrando, e alguém a estende para ti.',
    escolhas: [
      op('pegarVela', 'Pegar a vela', 'sobrenatural', 'rara', 'candle-light',
        ['Caminhar com os mortos', 'De manhã, o que será?'], [
          d(2, 'Vocês caminham até clarear. De manhã, a vela na tua mão é um osso. Mas os mortos conversam, e tu ouviste.', [pista('tomas'), carta('velaDoNegrinho'), atr('todos', 'sanidade', -8)]),
          d(1, 'De manhã, falta a vontade de voltar. Ela retorna aos poucos, quase inteira.', [atr('aleatorio', 'corrupcao', 14), carta('vozDosMortos')]),
        ]),
      op('tirarChapeu', 'Tirar o chapéu e esperar', 'narrativa', 'comum', 'prayer',
        ['Respeito', 'Consome tempo'], [d(1, 'A última alma da fila faz o sinal da cruz para vocês. É um bom sinal, talvez.', [tempo(2), atr('todos', 'coragem', 6), atr('todos', 'corrupcao', -3)])]),
      op('atravessarFila', 'Cortar a fila', 'destino', 'comum', 'cavalry',
        ['Não perde tempo', 'Falta de respeito tem preço'], [d(1, 'As velas se apagam todas juntas. Depois se acendem nos olhos.', [batalha('mortosDoCampo')])]),
    ] },
  { id: 'padreSemRosto', titulo: 'Confissão', tipo: 'aleatorio', areas: ['ruinas', 'jarau'],
    texto: 'Um confessionário no meio do campo, sem igreja em volta. A portinhola se abre. Do outro lado, alguém respira.',
    escolhas: [
      op('confessar', 'Confessar', 'narrativa', 'incomum', 'church',
        ['Alivia o peso', 'Alguém fica sabendo'], [d(1, 'Tu falas por muito tempo. A penitência é só uma: "Pergunta a Tomás o que ele fez com a carta."', [pista('tomas'), atr('todos', 'sanidade', 10)])]),
      op('confessarOutro', 'Mandar o mais corrompido', 'sobrenatural', 'rara', 'holy-symbol',
        ['Reduz a corrupção dele', 'Vai doer'], [d(1, 'Os gritos duram uma hora. Ele sai de lá pálido, mais leve e com fome.', [atr('maisCorrompido', 'corrupcao', -25), atr('maisCorrompido', 'vitalidade', -15)])]),
      op('quebrarPortinhola', 'Abrir a porta do padre', 'combate', 'comum', 'wooden-door',
        ['Descobrir quem está lá', 'Talvez não convenha'], [
          d(1, 'Vazio. Só um banco gasto e uma caixa de esmolas cheia.', [rec('moedas', 30), atr('todos', 'coragem', -6)]),
          d(1, 'O padre está seco como lenha. E muito ofendido.', [batalha('poraoDaEstancia')]),
        ]),
    ] },
  { id: 'brigaNaFogueira', titulo: 'Briga na Fogueira', tipo: 'aleatorio', se: [{ tipo: 'integrantes', minimo: 3 }],
    texto: 'Começou por causa de um pedaço de charque. Agora tem faca na mão, e ninguém lembra mais do charque.',
    fala: tomas('— Resolve tu. Uma hora eu não vou estar aqui.'),
    escolhas: [
      op('separarBriga', 'Entrar no meio', 'narrativa', 'comum', 'shaking-hands',
        ['Mostra autoridade', 'Pode sobrar para alguém'], [
          d(2, 'Tu te metes entre as facas e esperas. As facas baixam primeiro. Os olhos, depois.', [conf(10)], { com: ['payador', 2] }),
          d(1, 'As facas baixam, mas não antes de um corte.', [conf(4), atr('aleatorio', 'vitalidade', -15)]),
        ]),
      op('repartirTudo', 'Abrir a despensa', 'sobrevivencia', 'incomum', 'camp-cooking-pot',
        ['Custa 3 de comida', 'Barriga cheia não briga'], [d(1, 'Come-se demais, canta-se mal, dorme-se bem.', [rec('comida', -3), conf(12), atr('todos', 'coragem', 12)])], { tipo: 'recurso', recurso: 'comida', minimo: 3 }),
      op('deixarBrigar', 'Deixar que resolvam', 'combate', 'comum', 'bowie-knife',
        ['Alguém sai ferido', 'O resto aprende'], [d(1, 'Resolvem. Ninguém comenta o assunto de novo, nem nenhum outro.', [atr('aleatorio', 'vitalidade', -20), conf(-8), atr('todos', 'coragem', 6)])]),
      op('lembrarMorto', 'Cobrar o companheiro morto', 'destino', 'rara', 'broken-heart',
        ['Lembrar por quem lutam'], [d(1, 'Alguém diz o nome de quem falta. A briga acaba na mesma hora.', [conf(8), carta('promessaDeVinganca')])], { tipo: 'morto' }),
    ] },
]

export const EVENTOS: Record<string, Evento> = Object.fromEntries(
  [...missoes, ...consequencias, ...aleatorios, ...EVENTOS_DOS_LANCEIROS].map((e) => [e.id, e]),
)
export const EVENTOS_ALEATORIOS = [...aleatorios, ...EVENTOS_DOS_LANCEIROS.filter((e) => e.tipo === 'aleatorio')].map((e) => e.id)
