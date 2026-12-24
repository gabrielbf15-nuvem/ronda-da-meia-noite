import type { Campanha, Integrante, Temperamento } from './tipos'
import type { Mudancas } from './efeitos'
import { escolherUm, sorte } from './base'
import { PERSONAGENS } from './dados/personagens'
import { ativosDe, companheirosDe, mudarAtributo, traumatizar } from './integrantes'

const BATALHAS_PARA_LACO = 3
const MATES_PARA_PAZ = 2
const CHANCE_DE_RIXA = 0.3
const CHANCE_DE_PIORAR = 0.1

type Par = { a: string; b: string }
export const eDoPar = (p: Par, id: string) => p.a === id || p.b === id
const mesmoPar = (p: Par, a: string, b: string) => eDoPar(p, a) && eDoPar(p, b)
const chave = (a: string, b: string) => [a, b].sort().join('+')
const contar = (c: Campanha, mudancas: Mudancas, texto: string, bom: boolean) => {
  mudancas.push({ texto, bom })
  c.diario.push({ dia: c.dia, hora: c.hora, texto: `${texto}.` })
}

/** Cada um tem no máximo um laço e uma rixa, e uma rixa entre os dois impede o laço. */
function criarLaco(c: Campanha, a: Integrante, b: Integrante, motivo: string, mudancas: Mudancas) {
  if (a.id === b.id || c.lacos.some((l) => eDoPar(l, a.id) || eDoPar(l, b.id)) || c.rixas.some((r) => mesmoPar(r, a.id, b.id))) return
  c.lacos.push({ a: a.id, b: b.id, motivo })
  contar(c, mudancas, `${a.nome} e ${b.nome} criaram um laço: ${motivo}`, true)
}

export function criarRixa(c: Campanha, a: Integrante, b: Integrante, grave: boolean, motivo: string, mudancas: Mudancas) {
  if (a.id === b.id || a.protagonista || b.protagonista) return
  const atual = c.rixas.find((r) => mesmoPar(r, a.id, b.id))
  if (atual ? atual.grave || !grave : c.rixas.some((r) => eDoPar(r, a.id) || eDoPar(r, b.id))) return
  c.rixas = c.rixas.filter((r) => r !== atual)
  c.rixas.push({ a: a.id, b: b.id, grave, mates: 0, motivo })
  c.lacos = c.lacos.filter((l) => !mesmoPar(l, a.id, b.id))
  contar(c, mudancas, `${a.nome} e ${b.nome} estão em rixa${grave ? ' grave' : ''}: ${motivo}`, false)
  agendarAcerto(c)
}

/** Enquanto houver rixa grave, o evento que a resolve fica marcado. Ele cuida de uma por vez. */
export function agendarAcerto(c: Campanha) {
  if (c.rixas.some((r) => r.grave) && !c.agendados.some((x) => x.evento === 'umDosDois')) c.agendados.push({ evento: 'umDosDois', viagens: 1 })
}

export const quemDiscorda = (c: Campanha, t?: Temperamento) =>
  (t ? companheirosDe(c).filter((i) => PERSONAGENS[i.id]?.temperamento === t) : [])

/** Uma escolha pode pôr quem discorda contra quem concorda. Se os dois já estavam em rixa, ela pode ficar grave. */
export function discutirEscolha(c: Campanha, t: Temperamento | undefined, escolha: string, mudancas: Mudancas) {
  const contra = quemDiscorda(c, t)
  const aFavor = companheirosDe(c).filter((i) => !contra.includes(i))
  if (contra.length === 0 || aFavor.length === 0) return
  const antiga = c.rixas.find((r) => !r.grave && contra.some((i) => eDoPar(r, i.id)) && aFavor.some((i) => eDoPar(r, i.id)))
  if (antiga) {
    const [a, b] = [contra, aFavor].map((lado) => lado.find((i) => eDoPar(antiga, i.id))!)
    if (sorte(c) < CHANCE_DE_PIORAR) criarRixa(c, a!, b!, true, `brigaram de novo, agora por "${escolha.toLowerCase()}"`, mudancas)
    return
  }
  if (sorte(c) >= CHANCE_DE_RIXA) return
  criarRixa(c, escolherUm(c, contra), escolherUm(c, aFavor), false, `discordaram sobre "${escolha.toLowerCase()}"`, mudancas)
}

export function salvarNoEvento(c: Campanha, quem: Integrante, mudancas: Mudancas) {
  const outros = ativosDe(c).filter((i) => i.id !== quem.id)
  if (outros.length === 0) return
  const salvo = outros.reduce((m, i) => (i.atributos.vitalidade < m.atributos.vitalidade ? i : m))
  criarLaco(c, quem, salvo, `${quem.nome} tirou ${salvo.nome} do perigo`, mudancas)
}

export function lutaramJuntos(c: Campanha, ids: string[], mudancas: Mudancas) {
  const gente = ativosDe(c).filter((i) => ids.includes(i.id))
  gente.forEach((a, n) => {
    for (const b of gente.slice(n + 1)) {
      const k = chave(a.id, b.id)
      c.juntos[k] = (c.juntos[k] ?? 0) + 1
      if (c.juntos[k] >= BATALHAS_PARA_LACO) criarLaco(c, a, b, 'três batalhas lado a lado', mudancas)
    }
  })
}

export function chorarLaco(c: Campanha, morto: Integrante, mudancas: Mudancas) {
  const laco = c.lacos.find((l) => eDoPar(l, morto.id))
  const outro = laco && ativosDe(c).find((i) => i.id !== morto.id && eDoPar(laco, i.id))
  if (outro) {
    mudarAtributo(outro, 'coragem', -25)
    if (sorte(c) < 0.5) traumatizar(c, outro)
    contar(c, mudancas, `${outro.nome} não fala desde que ${morto.nome} se foi`, false)
  }
  esquecerRelacoes(c, morto.id)
}

/** Some com laços, rixas e batalhas em comum de quem saiu ou perdeu a memória. */
export function esquecerRelacoes(c: Campanha, id: string) {
  c.lacos = c.lacos.filter((l) => !eDoPar(l, id))
  c.rixas = c.rixas.filter((r) => !eDoPar(r, id))
  for (const k of Object.keys(c.juntos)) if (k.split('+').includes(id)) delete c.juntos[k]
}

/** A roda de mate acalma a rixa leve. A grave, não. */
export function matear(c: Campanha) {
  for (const r of c.rixas) if (!r.grave) r.mates += 1
  c.rixas = c.rixas.filter((r) => {
    if (r.grave || r.mates < MATES_PARA_PAZ) return true
    contar(c, [], `${PERSONAGENS[r.a]!.nome} e ${PERSONAGENS[r.b]!.nome} fizeram as pazes na roda de mate`, true)
    return false
  })
}
