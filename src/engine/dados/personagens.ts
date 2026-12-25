import type { Classe, ClasseId, EfeitoBatalha, Personagem, Trauma, TraumaId } from '../tipos'

const h = (nome: string, descricao: string, recargaMs: number, energia: number, ...efeitos: EfeitoBatalha[]) =>
  ({ nome, descricao, recargaMs, energia, efeitos })

const classes: Classe[] = [
  { id: 'lanceiro', nome: 'Lanceiro', especialidade: 'Combate e proteção', icone: 'spears',
    vitalidade: 125, dano: 13, alcance: 0.09, intervaloMs: 1500, usaMunicao: false, tipoDano: 'comum',
    habilidade: h('Investida mortal', 'Um golpe pesado no alvo', 9000, 15,
      { tipo: 'dano', alvo: 'inimigoFoco', valor: 32, tipoDano: 'comum' }) },
  { id: 'benzedeira', nome: 'Benzedeira', especialidade: 'Cura e purificação', icone: 'prayer',
    vitalidade: 80, dano: 7, alcance: 0.4, intervaloMs: 1800, usaMunicao: false, tipoDano: 'sagrado',
    habilidade: h('Bênção da madrugada', 'Cura quem está mais ferido', 8000, 14,
      { tipo: 'curar', alvo: 'aliadoMaisFerido', valor: 28 }) },
  { id: 'payador', nome: 'Payador', especialidade: 'Moral e suporte', icone: 'guitar',
    vitalidade: 90, dano: 8, alcance: 0.3, intervaloMs: 1600, usaMunicao: false, tipoDano: 'comum',
    habilidade: h('Milonga da coragem', 'Devolve coragem e força à Ronda', 10000, 14,
      { tipo: 'coragem', alvo: 'aliados', valor: 12 }, { tipo: 'forca', alvo: 'aliados', vezes: 1.15, ms: 6000 }) },
  { id: 'rastreador', nome: 'Rastreador', especialidade: 'Investigação e precisão', icone: 'deer-track',
    vitalidade: 90, dano: 15, alcance: 0.6, intervaloMs: 2200, usaMunicao: true, tipoDano: 'comum',
    habilidade: h('Olhos do pampa', 'Acha o ponto fraco do alvo', 10000, 12,
      { tipo: 'vulneravel', alvo: 'inimigoFoco', vezes: 1.3, ms: 6000 }) },
  { id: 'domador', nome: 'Domador', especialidade: 'Controle de criaturas', icone: 'lasso',
    vitalidade: 110, dano: 11, alcance: 0.14, intervaloMs: 1500, usaMunicao: false, tipoDano: 'comum',
    habilidade: h('Laço indomável', 'Prende o alvo por três segundos', 11000, 16,
      { tipo: 'imobilizar', alvo: 'inimigoFoco', ms: 3000 }) },
  { id: 'missioneiro', nome: 'Missioneiro', especialidade: 'Combate espiritual', icone: 'crucifix',
    vitalidade: 105, dano: 11, alcance: 0.1, intervaloMs: 1500, usaMunicao: false, tipoDano: 'sagrado',
    habilidade: h('Exorcismo', 'Dano sagrado no alvo', 10000, 16,
      { tipo: 'dano', alvo: 'inimigoFoco', valor: 34, tipoDano: 'sagrado' }) },
  { id: 'mascate', nome: 'Mascate', especialidade: 'Comércio, negociação e contrabando', icone: 'knapsack',
    vitalidade: 90, dano: 10, alcance: 0.45, intervaloMs: 1900, usaMunicao: true, tipoDano: 'comum',
    habilidade: h('Fundo falso', 'Tira munição e proteção da mala', 11000, 12,
      { tipo: 'municao', valor: 3 }, { tipo: 'escudo', alvo: 'aliadoMaisFerido', valor: 18 }) },
  { id: 'guerrilheiro', nome: 'Guerrilheiro', especialidade: 'Emboscadas e sabotagem', icone: 'hood',
    vitalidade: 100, dano: 14, alcance: 0.12, intervaloMs: 1400, usaMunicao: false, tipoDano: 'comum',
    habilidade: h('Sabotagem', 'Fere todos os inimigos', 11000, 16,
      { tipo: 'dano', alvo: 'inimigos', valor: 14, tipoDano: 'fogo' }) },
  { id: 'atirador', nome: 'Atirador', especialidade: 'Combate a distância', icone: 'musket',
    vitalidade: 85, dano: 18, alcance: 0.75, intervaloMs: 2600, usaMunicao: true, tipoDano: 'comum',
    habilidade: h('Tiro de misericórdia', 'Um tiro certeiro', 11000, 14,
      { tipo: 'dano', alvo: 'inimigoFoco', valor: 40, tipoDano: 'comum' }) },
  { id: 'tropeiro', nome: 'Tropeiro', especialidade: 'Transporte e sobrevivência', icone: 'saddle',
    vitalidade: 115, dano: 10, alcance: 0.1, intervaloMs: 1500, usaMunicao: false, tipoDano: 'comum',
    habilidade: h('Rancho farto', 'Cura um pouco de todos', 12000, 14, { tipo: 'curar', alvo: 'aliados', valor: 9 }) },
  { id: 'desertor', nome: 'Desertor Imperial', especialidade: 'Informações e táticas militares', icone: 'saber-slash',
    vitalidade: 105, dano: 12, alcance: 0.1, intervaloMs: 1400, usaMunicao: false, tipoDano: 'comum',
    habilidade: h('Ordem unida', 'Protege toda a Ronda', 12000, 15, { tipo: 'escudo', alvo: 'aliados', valor: 10 }) },
  { id: 'ocultista', nome: 'Ocultista', especialidade: 'Poderes sobrenaturais proibidos', icone: 'evil-book',
    vitalidade: 80, dano: 14, alcance: 0.45, intervaloMs: 1900, usaMunicao: false, tipoDano: 'sombrio',
    habilidade: h('Nome proibido', 'Fere muito e corrompe quem usa', 9000, 12,
      { tipo: 'dano', alvo: 'inimigos', valor: 20, tipoDano: 'sombrio' }, { tipo: 'corrupcao', alvo: 'quemUsa', valor: 2 }) },
]
export const CLASSES = Object.fromEntries(classes.map((c) => [c.id, c])) as Record<ClasseId, Classe>

const personagens: Personagem[] = [
  { id: 'bento', temperamento: 'valente', nome: 'Bento Ferraz', papel: 'lanceiro', classe: 'lanceiro', custo: 30,
    bio: 'Lanceiro liberto. Largou a tropa quando viu o que andava entre os mortos.',
    falas: [
      '— Na guerra, o morto fica quieto. Foi isso que me ensinaram. Mentira das grandes.',
      '— Tomás me achou no meio de um campo queimado. Nunca me disse o que ele fazia lá.',
      '— Se eu cair, vira meu rosto pro nascente, vivente. E não me deixa levantar de novo.'],
    epilogos: {
      vivo: 'Bento pendurou a lança em cima da porta. Toda meia-noite ele ainda acorda para conferir se ela está lá.',
      morto: 'Enterraram Bento virado para o nascente, como ele pediu. A lança ficou cravada na terra.',
      corrompido: 'Dizem que um lanceiro sem sombra guarda a estrada do Jarau, e que ele chora quando ouve o próprio nome.' } },
  { id: 'sinha', temperamento: 'devoto', nome: 'Dona Sinhá', papel: 'benzedeira', classe: 'benzedeira', custo: 30,
    bio: 'Benze criança, gado e alma penada. Só cobra de quem mente.',
    falas: [
      '— Arruda seca antes da hora quando tem coisa ruim por perto. Olha a minha, já virou pó.',
      '— Tomás nunca me deixou benzer ele. Homem que foge de reza sabe o que carrega.',
      '— Benzi um general, uma vez. Já estava morto. Foi ele que me agradeceu.'],
    epilogos: {
      vivo: 'Dona Sinhá voltou para o rancho e plantou arruda nova. Essa não secou.',
      morto: 'No lugar onde Dona Sinhá caiu nasceu um pé de arruda. O povo faz promessa ali.',
      corrompido: 'As rezas de Dona Sinhá mudaram de língua. Quem ela benze agora não dorme mais.' } },
  { id: 'sete', temperamento: 'pratico', nome: 'Sete', papel: 'rastreador', classe: 'rastreador', custo: 30,
    bio: 'Sétimo filho homem de uma família de sete. Ri de tudo, menos de lua cheia.',
    falas: [
      '— Faz três noites que eu conto os nossos cavalos e conto os rastros. Sempre sobra um rastro.',
      '— Minha mãe teve sete guris. No último, chamou o padre às pressas e me deu um lampião. Nunca disse para quê.',
      '— Achei pegada de Tomás no Cerro do Jarau. Antiga. Ele disse que nunca esteve lá.'],
    epilogos: {
      vivo: 'Sete foi embora para o oeste com o lampião aceso em pleno dia. Diz que é só costume.',
      morto: 'Ninguém achou o corpo de Sete. Só um rastro que começa na fogueira e termina no meio do campo.',
      corrompido: 'O rastro de Sete começa com botas e termina com patas. O lampião ainda aparece na estrada, nas noites de lua.' } },
  { id: 'cirilo', temperamento: 'compassivo', nome: 'Cirilo', papel: 'payador', classe: 'payador', custo: 35,
    bio: 'Canta para espantar o medo dos outros. O dele, ninguém pergunta.',
    falas: [
      '— Verso bom é o que faz o vivente esquecer o escuro. Verso ótimo faz o escuro esquecer o vivente.',
      '— Tem uma milonga que eu não canto. Da última vez, alguém respondeu de dentro do poço.',
      '— Um dia eu conto a nossa história. Vou mentir só onde a verdade for feia demais.'],
    epilogos: {
      vivo: 'Cirilo canta a Ronda em toda pulperia da fronteira. Ninguém acredita, e ele prefere assim.',
      morto: 'O violão de Cirilo toca sozinho em noite de vento norte. Sempre a mesma milonga.',
      corrompido: 'Quem ouve a milonga nova de Cirilo sai andando para o campo e não volta.' } },
  { id: 'firmina', temperamento: 'compassivo', nome: 'Firmina', papel: 'domadora', classe: 'domador', custo: 40,
    bio: 'Domou potro, touro e uma coisa que não tinha nome. Esconde a marca dela debaixo do couro do braço.',
    falas: [
      '— Bicho tem medo de fogo, de cobra e de gente. O que anda por aí não tem medo de nada.',
      '— Já olhou no olho dum lobisomem? É olho de gente pedindo desculpa.',
      '— Cavalo sabe antes. Se o meu empacar, eu não vou. E tu também não devia ir.'],
    epilogos: {
      vivo: 'Firmina abriu uma mangueira de doma perto do Ibicuí. Tem um potro lá que só ela consegue ver.',
      morto: 'O cavalo de Firmina voltou sozinho e ficou três dias parado diante da cova.',
      corrompido: 'Nas noites de lua, algo grande corre com a tropilha. Leva um laço de couro no pescoço.' } },
  { id: 'inacio', temperamento: 'devoto', nome: 'Inácio', papel: 'missioneiro', classe: 'missioneiro', custo: 45,
    bio: 'Último guardião de uma redução em ruínas. Reza em guarani e bate em latim.',
    falas: [
      '— Tem uma igreja por aí com um sino que toca sem badalo. Eu fui ver. Não devia ter ido.',
      '— Deus está em todo lugar, dizem. No Jarau eu procurei bastante.',
      '— Um homem se confessou comigo em 1828. Disse que guardou uma carta que valia mil vidas. Era o Tomás.'],
    epilogos: {
      vivo: 'Inácio levantou de novo a parede da igreja. Ainda falta o telhado. Ele diz que assim Deus escuta melhor.',
      morto: 'A gente dele levou o corpo de Inácio para a redução. Cada um que passa por lá põe uma pedra na parede que ele começou.',
      corrompido: 'Há missa todas as noites nas ruínas. Quem reza não tem rosto, e quem responde não tem pressa.' } },
  { id: 'gumercindo', temperamento: 'pratico', nome: 'Gumercindo', papel: 'mascate', classe: 'mascate', custo: 40,
    bio: 'Vende para imperial, farrapo e assombração. Os três pagam em dia.',
    falas: [
      '— Tudo tem preço, vivente. O truque é descobrir quem está pagando.',
      '— Um homem de lampião me comprou uma lembrança da minha mãe. Agora não sei qual era.',
      '— Tem oficial imperial que daria uma fortuna pela lista de nomes da Ronda. Só estou comentando.'],
    epilogos: {
      vivo: 'Gumercindo abriu uma venda de verdade. Na prateleira do fundo tem coisas que ele não vende a ninguém.',
      morto: 'A carroça de Gumercindo ainda aparece nas estradas. O preço é bom, mas ninguém deve comprar.',
      corrompido: 'Gumercindo hoje compra sonhos. Paga bem. Quem vende acorda velho.' } },
  { id: 'rosa', temperamento: 'valente', nome: 'Rosa Guará', papel: 'guerrilheira', classe: 'guerrilheiro', custo: 50,
    bio: 'Perdeu a casa para os dois lados da guerra. Escolheu um terceiro.',
    falas: [
      '— Imperial queima, farrapo queima. Pelo menos o Boitatá não faz discurso.',
      '— Eu durmo com um olho aberto. O outro sonha com a minha casa.',
      '— Se um dia for preciso queimar essa Ronda pra salvar o povo, eu acendo a tocha. Só pra tu saber.'],
    epilogos: {
      vivo: 'Rosa reconstruiu a casa com as próprias mãos. A porta não tem tranca.',
      morto: 'O povo da vila chama aquele capão de mato de Descanso da Rosa. Soldado nenhum entra lá.',
      corrompido: 'As duas tropas contam a mesma história: uma mulher em brasa que atravessa o acampamento sem pressa.' } },
  { id: 'francisco', temperamento: 'pratico', nome: 'Francisco', papel: 'tropeiro', classe: 'tropeiro', custo: 40,
    bio: 'Levou gado do pampa até Sorocaba. Conhece toda estrada e desconfia de todas.',
    falas: [
      '— Já toquei mil cabeças de gado serra acima. Perdi menos bicho lá do que gente nesta estrada.',
      '— Tropeiro não dorme na primeira noite. Escuta. O campo conta quem está andando nele.',
      '— Uma vez entreguei uma tropa inteira no Jarau, para um general. Pagou com moeda de 1828. Só olhei a data depois de gastar.'],
    epilogos: {
      vivo: 'Francisco voltou para a estrada das tropas. Toda noite conta o gado duas vezes. Sempre sobra um.',
      morto: 'Tropa nenhuma passa pelo lugar onde Francisco caiu sem parar. Os peões tiram o chapéu e esperam.',
      corrompido: 'Uma tropa atravessa o pampa de madrugada, sem berro e sem casco. Francisco vai na frente e não olha para trás.' } },
]
export const PERSONAGENS: Record<string, Personagem> = Object.fromEntries(personagens.map((p) => [p.id, p]))

export const TRAUMAS: Record<TraumaId, Trauma> = {
  tremor: { id: 'tremor', nome: 'Mão trêmula', descricao: 'Erra mais ataques' },
  pesadelos: { id: 'pesadelos', nome: 'Pesadelos', descricao: 'Recupera menos sanidade ao descansar' },
  medoDoFogo: { id: 'medoDoFogo', nome: 'Medo do fogo', descricao: 'O fogo tira coragem em dobro' },
  desconfianca: { id: 'desconfianca', nome: 'Desconfiança', descricao: 'Ganha metade da confiança' },
}
