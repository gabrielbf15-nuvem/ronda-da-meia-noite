import type { Nivel } from '../tipos'

/** Terminar sem derrota libera o próximo. As regras se somam, menos o começo leve, que é só da primeira. */
export const NIVEIS: Nivel[] = [
  { id: 1, nome: 'Primeira Ronda', regra: 'Começo leve: ninguém morre nas primeiras batalhas e a ameaça sobe pela metade até o terceiro dia' },
  { id: 2, nome: 'Erva Curta', regra: 'A Ronda começa com metade da comida e da erva' },
  { id: 3, nome: 'Noite Cerrada', regra: 'A noite começa às 17h' },
  { id: 4, nome: 'Sangue no Vento', regra: 'A partir do quinto dia, cada batalha comum tem um inimigo a mais' },
  { id: 5, nome: 'Hora Morta', regra: 'Os companheiros mortos voltam como Esquecidos na última batalha' },
]
