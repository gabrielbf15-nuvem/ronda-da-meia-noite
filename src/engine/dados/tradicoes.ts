import type { CriaturaId, Tradicao } from '../tipos'

/*
 * O que o povo conta, em texto próprio e com a fonte consultada em 24/12/2026.
 * Sem fonte conferida, a criatura não entra aqui e o bestiário a mostra como criação do jogo.
 */
const LENDAS_DO_SUL = { nome: 'J. Simões Lopes Neto, Lendas do Sul (1913), Projeto Gutenberg', url: 'https://www.gutenberg.org/ebooks/2837' }

export const TRADICOES: Partial<Record<CriaturaId, Tradicao>> = {
  boitata: {
    texto: 'Depois de uma grande enchente, uma cobra enorme passou a comer só os olhos dos bichos mortos. A luz que havia neles foi ficando dentro dela, até a cobra brilhar por inteiro. Quem a encontra deve ficar parado, de olhos fechados e sem respirar, até ela ir embora.',
    fonte: LENDAS_DO_SUL,
  },
  lobisomem: {
    texto: 'Contam que o sétimo filho homem vira fera nas noites de sexta-feira, depois dos treze anos, em uma encruzilhada. Em uma das versões, ele precisa correr sete cemitérios antes do amanhecer para voltar a ser gente. Bala de prata ou fogo podem detê-lo.',
    fonte: { nome: 'InfoEscola, Lobisomem, com base em Câmara Cascudo', url: 'https://www.infoescola.com/folclore/lobisomem/' },
  },
  corpoSeco: {
    texto: 'Alguém tão ruim em vida que, na morte, nem Deus nem o diabo o quiseram, e a própria terra o devolveu. Fica só pele e osso, vagando à noite. A história servia de aviso para quem maltratava pai e mãe.',
    fonte: { nome: 'Toda Matéria, Corpo-Seco, com base em Câmara Cascudo', url: 'https://www.todamateria.com.br/corpo-seco/' },
  },
  mula: {
    texto: 'Uma mulher castigada por amar um padre corre os campos na noite de quinta para sexta, com fogo no lugar da cabeça, e às vezes soluça como gente. O encanto acaba no terceiro canto do galo, ou se alguém tiver coragem de lhe arrancar o freio.',
    fonte: { nome: 'Toda Matéria, Mula sem Cabeça', url: 'https://www.todamateria.com.br/mula-sem-cabeca/' },
  },
  bruxa: {
    texto: 'Na Ilha da Pintada, em Porto Alegre, pesquisadores ouviram moradores que ainda falam de bruxas que adoecem crianças, o chamado embruxamento. Quem desfaz o mal são as benzedeiras.',
    fonte: { nome: 'UFRGS, Paradoxos da modernidade: a crença em bruxas e bruxarias em Porto Alegre (tese, 2007)', url: 'https://bibliotecadigital.ufrgs.br/handle/10183/10780' },
  },
}
