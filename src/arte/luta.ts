import * as THREE from 'three'
import type { Batalha, ClasseId, Combatente, CriaturaId, EventoBatalha } from '../engine/tipos'
import FIGURAS from './figuras.json'
import { materialBrilho, materialFigura, materialFogo, por, quadro, type Medida, type Palco } from './palco'

const CRIATURA: Record<CriaturaId, [img: string, tamanho: number]> = {
  lobisomem: ['lobisomem', 1.95],
  corpoSeco: ['corpo-seco', 1.75],
  bruxa: ['bruxa', 1.65],
  esquecido: ['esquecidos', 1.6],
  boitata: ['boitata', 2.1],
  cavaleiroSemRosto: ['cavaleiro-sem-rosto', 1.75],
  soldado: ['soldado', 1.55],
  cacador: ['cacador', 1.6],
  mula: ['mula-sem-cabeca', 2.75],
  general: ['general-morto', 2.3],
  transformado: ['transformado', 1.95],
}
export const imagemCriatura = (id: CriaturaId) => `criatura-${CRIATURA[id][0]}`
export const imagemClasse = (id: ClasseId, montado = false) => (id === 'lanceiro' && montado ? 'classe-lanceiro-montado' : `classe-${id}`)

export interface Flutuante {
  texto: string
  cor: 'dano' | 'critico' | 'cura' | 'medo' | 'aviso'
  x: number
  y: number
}

const COR_DANO = { comum: '#ffd9a0', fogo: '#ff7a2a', sagrado: '#ffe9a8', prata: '#dfe9ff', sombrio: '#a06adf' } as const

interface Figura {
  c: Combatente
  img: string
  malha: THREE.Mesh
  mat: THREE.ShaderMaterial
  sombra: THREE.Mesh
  barra: [THREE.Mesh, THREE.Mesh]
  chama: THREE.Mesh | null
  medida: Medida
  tam: number
  x: number
  /** Para onde a figura vai depois de espalhar. */
  lugar: number
  bote: number
  golpe: number
  tremor: number
  queda: number
  entrada: number
  /** Textos que subiram há pouco, para o próximo não cair em cima. */
  textos: { n: number; em: number }
}

const REACAO = { recusou: 'Recusou a ordem', fugiu: 'Fugiu', alucinou: 'Viu o que não existe', atacouCompanheiro: 'Atacou um companheiro' }

/** Figuras da batalha: posição, golpes, fogo no chão e números. */
export class Luta {
  readonly grupo = new THREE.Group()
  private figuras = new Map<string, Figura>()
  private efeitos: { malha: THREE.Mesh; ate: number; vida: number }[] = []
  private chamas: THREE.Mesh[] = []
  /** Cartas na mão: a luta espera, e ninguém marcha no lugar. */
  private parada = false
  private carga: { malha: THREE.Mesh; mat: THREE.ShaderMaterial; y: number; sai: number }[] = []
  private t = 0

  constructor(private palco: Palco, private prof: number) {
    for (let i = 0; i < 8; i++) {
      const m = quadro(materialFogo(i * 3 + 2), 0, 0, 1, 1, prof, 0.5, 1)
      m.visible = false
      this.chamas.push(m)
      this.grupo.add(m)
    }
  }

  destruir() {
    this.figuras.clear()
  }

  /** Ponto dos pés no desenho. */
  static pes(c: Pick<Combatente, 'x' | 'faixa'>) {
    return { x: 175 + c.x * 1570, y: 700 + c.faixa * 25 }
  }

  private nova(c: Combatente): Figura {
    const [nome, tam] = c.criatura ? CRIATURA[c.criatura] : ['', 1.6]
    const img = c.criatura ? `criatura-${nome}` : imagemClasse(c.classe!, c.montado)
    const mat = materialFigura(null)
    mat.uniforms.op!.value = 0
    const roupa = c.integranteId && !c.criatura && !c.montado ? this.palco.roupas.get(c.integranteId) : undefined
    void (roupa ? Promise.resolve(roupa.textura) : this.palco.textura(img)).then((t) => {
      mat.uniforms.mapa!.value = t
      mat.uniforms.nitido!.value = t.userData.pintura ? 1 : 0
      mat.uniforms.op!.value = 1
    })
    const simples = (cor: string, op = 1) =>
      quadro(new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthTest: false }), 0, 0, 1, 1, this.prof)
    const sombraMat = materialBrilho('#000000', 1)
    sombraMat.fragmentShader = sombraMat.fragmentShader.replace('vec4(cor*a,0.)', 'vec4(0.,0.,0.,min(a*1.6,.62))')
    const f: Figura = {
      c,
      img,
      mat,
      malha: quadro(mat, 0, 0, 1, 1, this.prof),
      sombra: quadro(sombraMat, 0, 0, 1, 1, this.prof),
      barra: [simples('#120a0a', 0.75), simples(c.lado === 'ronda' ? '#d2402b' : '#f08a2c')],
      chama: c.criatura === 'mula' ? quadro(materialFogo(5), 0, 0, 1, 1, this.prof) : null,
      medida: roupa?.medida ?? (FIGURAS as Record<string, Medida>)[img]!,
      tam: tam * (c.chefe && c.criatura !== 'mula' && c.criatura !== 'general' ? 1.25 : 1),
      x: c.x,
      lugar: c.x,
      bote: 0,
      golpe: 0,
      tremor: 0,
      queda: 0,
      entrada: 1,
      textos: { n: 0, em: 0 },
    }
    this.grupo.add(f.sombra, f.malha, ...f.barra)
    if (f.chama) this.grupo.add(f.chama)
    this.figuras.set(c.id, f)
    return f
  }

  /** A pintura do protagonista pode chegar com a batalha já aberta. */
  vestir(integranteId: string) {
    const roupa = this.palco.roupas.get(integranteId)
    if (!roupa) return
    for (const f of this.figuras.values()) {
      if (f.c.integranteId !== integranteId || f.c.criatura || f.c.montado) continue
      f.mat.uniforms.mapa!.value = roupa.textura
      f.medida = roupa.medida
    }
  }

  /** Altura da figura em pé, em pontos do desenho. */
  private altura(f: Figura) {
    return (f.medida.h / f.medida.escala) * f.tam
  }

  receber(b: Batalha): Flutuante[] {
    this.parada = !!b.escolha
    for (const c of b.combatentes) {
      const f = this.figuras.get(c.id) ?? this.nova(c)
      f.c = c
    }
    this.chamas.forEach((m, i) => {
      const fogo = b.fogos[i]
      m.visible = !!fogo
      if (fogo) por(m, 175 + fogo.x * 1570, 768, 110, 170, this.prof, 0.5, 1)
    })
    const saida: Flutuante[] = []
    const sobe = (id: string, texto: string, cor: Flutuante['cor']) => {
      const f = this.figuras.get(id)
      if (!f) return
      const p = Luta.pes({ x: f.x, faixa: f.c.faixa })
      f.textos = { n: this.t - f.textos.em < 0.7 ? (f.textos.n + 1) % 5 : 0, em: this.t }
      saida.push({ texto, cor, x: p.x, y: p.y - this.altura(f) * 0.85 - f.textos.n * 58 })
    }
    for (const e of b.eventos) this.evento(e, sobe)
    return saida
  }

  private evento(e: EventoBatalha, sobe: (id: string, t: string, c: Flutuante['cor']) => void) {
    const f = (id: string) => this.figuras.get(id)
    switch (e.tipo) {
      case 'ataque': {
        const a = f(e.de), z = f(e.para)
        if (a) a.bote = 1
        if (a && z && e.aDistancia) this.tiro(a, z, COR_DANO[e.tipoDano])
        break
      }
      case 'dano': {
        const a = f(e.alvo)
        if (a) {
          a.golpe = 1
          this.clarao(a, COR_DANO[e.tipoDano], e.critico ? 300 : 190)
        }
        if (e.critico) this.palco.impacto(0.012)
        sobe(e.alvo, `${Math.round(e.valor)}`, e.critico ? 'critico' : 'dano')
        break
      }
      case 'cura': {
        const a = f(e.alvo)
        if (a) this.clarao(a, '#a8e06a', 260)
        sobe(e.alvo, `+${Math.round(e.valor)}`, 'cura')
        break
      }
      case 'errou': sobe(e.para, 'Errou', 'aviso'); break
      case 'medo': {
        const a = f(e.alvo)
        if (a) a.tremor = 1
        sobe(e.alvo, REACAO[e.reacao], 'medo')
        break
      }
      case 'habilidade': {
        const a = f(e.de)
        if (a) this.clarao(a, '#ffd27a', 380)
        sobe(e.de, e.nome, 'aviso')
        break
      }
      case 'imobilizado': sobe(e.alvo, 'Preso', 'aviso'); break
      case 'levantou': sobe(e.alvo, 'Levantou de novo', 'medo'); break
      case 'transformou': {
        const a = f(e.alvo)
        if (a) this.clarao(a, '#ff3020', 620)
        this.palco.impacto(0.05)
        sobe(e.alvo, 'Virou criatura', 'medo')
        break
      }
      case 'laco': {
        for (const a of [f(e.de), f(e.para)]) if (a) this.clarao(a, '#ffd27a', 360)
        sobe(e.de, `Protegeu ${f(e.para)?.c.nome ?? 'o amigo'}`, 'aviso')
        break
      }
      case 'destino': if (e.cartaId === 'cadernoDosNomes') this.carregar(); break
      case 'invocacao': this.palco.impacto(0.02); break
      case 'queda': this.palco.impacto(0.02); break
    }
  }

  /** Os lanceiros do Caderno dos Nomes atravessam o campo do lado da Ronda. */
  private carregar() {
    void this.palco.textura('lanceiro-negro').then((t) => {
      for (let i = 0; i < 6; i++) {
        const mat = materialFigura(t)
        mat.uniforms.cor!.value.setRGB(1.35, 1.35, 1.35)
        const malha = quadro(mat, -400, 0, 1, 1, this.prof)
        malha.renderOrder = 8 + (i % 3) * 14
        this.grupo.add(malha)
        this.carga.push({ malha, mat, y: 690 + (i % 3) * 34, sai: this.t + i * 0.34 })
      }
    })
    this.palco.impacto(0.03)
  }

  private galopar(t: number) {
    const m = (FIGURAS as Record<string, Medida>)['lanceiro-negro']!, s = 1.6 / m.escala
    this.carga = this.carga.filter((l) => {
      const x = -350 + (t - l.sai) * 880, passo = t * 13 + l.sai * 9
      por(l.malha, x, l.y - Math.abs(Math.sin(passo)) * 13, m.w * s, m.h * s, this.prof, m.pe, 1)
      l.malha.rotation.z = Math.sin(passo) * 0.025
      l.mat.uniforms.op!.value = t < l.sai ? 0 : 1
      if (x < 2500) return true
      this.grupo.remove(l.malha)
      l.mat.dispose()
      return false
    })
  }

  private efeito(m: THREE.Mesh, vida: number) {
    m.renderOrder = 900
    this.grupo.add(m)
    this.efeitos.push({ malha: m, ate: this.t + vida, vida })
  }

  private clarao(f: Figura, cor: string, r: number) {
    const p = Luta.pes({ x: f.x, faixa: f.c.faixa })
    this.efeito(quadro(materialBrilho(cor, 0.9), p.x, p.y - this.altura(f) * 0.5, r, r, this.prof), 0.35)
  }

  private tiro(a: Figura, z: Figura, cor: string) {
    const A = Luta.pes({ x: a.x, faixa: a.c.faixa }), Z = Luta.pes({ x: z.x, faixa: z.c.faixa })
    const dir = Math.sign(Z.x - A.x) || 1
    const x0 = A.x + dir * 110, y0 = A.y - this.altura(a) * 0.68, y1 = Z.y - this.altura(z) * 0.5
    this.efeito(quadro(materialBrilho('#fff0c0', 1.4), x0, y0, 150, 110, this.prof), 0.16)
    const l = Math.hypot(Z.x - x0, y1 - y0)
    const m = quadro(materialBrilho(cor, 1.3), (x0 + Z.x) / 2, (y0 + y1) / 2, l * 1.2, 16, this.prof)
    m.rotation.z = -Math.atan2(y1 - y0, Z.x - x0)
    this.efeito(m, 0.2)
  }

  /** Afasta quem lutaria um em cima do outro. O motor só conhece a distância; aqui é só desenho. */
  private espalhar() {
    const lutando = [...this.figuras.values()].filter((f) => f.c.estado === 'lutando')
    const largura = (f: Figura) => ((f.c.chefe ? 0.075 : 0.042) * f.tam) / 1.6
    for (const f of lutando) f.lugar = f.c.x
    for (let n = 0; n < 6; n++)
      for (const a of lutando)
        for (const b of lutando) {
          if (a.c.id >= b.c.id) continue
          const mesmo = a.c.lado === b.c.lado
          const minimo = (largura(a) + largura(b)) * (mesmo ? 0.88 : 1.15)
          // aliados ficam sempre à esquerda dos inimigos quando se encostam
          const [e, d] = mesmo ? (a.lugar < b.lugar || (a.lugar === b.lugar && a.c.id < b.c.id) ? [a, b] : [b, a]) : a.c.lado === 'ronda' ? [a, b] : [b, a]
          const falta = minimo - (d.lugar - e.lugar)
          if (falta <= 0) continue
          e.lugar -= falta / 2
          d.lugar += falta / 2
        }
    for (const f of lutando) f.lugar = Math.min(1.02, Math.max(-0.02, f.lugar))
  }

  passo(t: number, dt: number) {
    this.t = t
    this.espalhar()
    this.galopar(t)
    const some = (v: number, k: number) => Math.max(0, v - dt * k)
    for (const f of this.figuras.values()) {
      const c = f.c
      f.x += (f.lugar - f.x) * (1 - Math.exp(-dt * 9))
      f.bote = some(f.bote, 3.4)
      f.golpe = some(f.golpe, 5)
      f.tremor = some(f.tremor, 1.1)
      f.entrada = some(f.entrada, 2)
      const fora = c.estado !== 'lutando'
      f.queda = fora ? Math.min(1, f.queda + dt * 2.2) : some(f.queda, 2.2)
      const lado = c.lado === 'ronda' ? 1 : -1
      const { w, h, pe } = f.medida
      const s = (f.tam / f.medida.escala) * (0.94 + c.faixa * 0.035)
      const p = Luta.pes({ x: f.x, faixa: c.faixa })
      const andando = c.acao === 'andando' && !fora && !this.parada
      const medo = c.acao === 'apavorado' || f.tremor > 0
      const dx = Math.sin(f.bote * Math.PI) * 46 * lado - Math.sin(f.golpe * Math.PI) * 14 * lado + (medo && !fora ? Math.sin(t * 38) * 3 : 0)
      const dy = andando ? -Math.abs(Math.sin(t * 7 + c.faixa)) * 7 : 0
      const respira = 1 + (fora ? 0 : Math.sin(t * 2 + c.faixa * 1.7) * 0.012)
      const fugiu = c.estado === 'fugiu'
      const ax = lado > 0 ? pe : 1 - pe
      por(f.malha, p.x + dx - (fugiu ? lado * f.queda * 260 : 0), p.y + dy, w * s, h * s * respira, this.prof, ax, 1)
      f.malha.scale.x *= lado
      f.malha.rotation.z = fugiu ? 0 : f.queda * 1.45 * lado + (andando ? Math.sin(t * 7) * 0.02 : 0) - Math.sin(f.bote * Math.PI) * 0.07 * lado
      if (!fugiu && f.queda > 0) {
        f.malha.position.y -= f.queda * h * s * 0.0038
        f.malha.position.x -= lado * f.queda * h * s * 0.0035
      }
      const u = f.mat.uniforms
      // as figuras chapadas nasceram escuras; as pintadas já trazem a própria luz
      const claro = f.medida.h > 1000 ? 1.12 : 1.35
      const preso = c.acao === 'imobilizado'
      const corrupto = c.lado === 'ronda' ? Math.max(0, (c.corrupcao - 40) / 100) : 0
      u.cor!.value.setRGB(claro * (preso ? 0.7 : 1), claro * (1 - corrupto * 0.6) * (preso ? 0.8 : 1), claro * (preso ? 1.1 : 1 - corrupto * 0.2))
      u.clarao!.value.set(1, 0.85, 0.7, f.golpe * 0.6)
      if (u.mapa!.value) u.op!.value = (1 - f.queda * (fugiu ? 1 : 0.62)) * (1 - f.entrada)
      f.malha.renderOrder = f.sombra.renderOrder = 10 + c.faixa * 10
      f.sombra.renderOrder = 5
      por(f.sombra, p.x, p.y + 2, w * s * 0.9, 34, this.prof)
      const alto = this.altura(f) * 1.02, larg = c.chefe ? 0 : 92
      const [fundo, cheia] = f.barra
      fundo.visible = cheia.visible = !fora && larg > 0
      const v = Math.max(0, c.vida / c.vidaMax)
      por(fundo, p.x, p.y - alto - 16, larg + 4, 11, this.prof)
      por(cheia, p.x - (larg * (1 - v)) / 2, p.y - alto - 16, Math.max(0.01, larg * v), 7, this.prof)
      fundo.renderOrder = 60
      cheia.renderOrder = 61
      if (f.chama) {
        const m = f.chama.material as THREE.ShaderMaterial
        m.uniforms.t!.value = t
        m.uniforms.op!.value = (1 - f.queda) * (1 - f.entrada) * 0.4 // o fogo já vem na pintura; este só o faz tremular
        const k = f.tam * (0.94 + c.faixa * 0.035)
        por(f.chama, p.x + dx + 58 * k * lado, p.y + dy - 118 * k, 66 * k, 112 * k, this.prof, 0.5, 1)
        f.chama.renderOrder = f.malha.renderOrder + 1
      }
    }
    for (const m of this.chamas) (m.material as THREE.ShaderMaterial).uniforms.t!.value = t
    this.efeitos = this.efeitos.filter((e) => {
      const r = (e.ate - t) / e.vida
      if (r <= 0) {
        this.grupo.remove(e.malha)
        ;(e.malha.material as THREE.Material).dispose()
        return false
      }
      const u = (e.malha.material as THREE.ShaderMaterial).uniforms
      u.op!.value *= Math.exp(-dt * 5)
      return true
    })
  }
}
