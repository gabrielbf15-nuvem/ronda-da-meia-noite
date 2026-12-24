import * as THREE from 'three'
import type { Batalha } from '../engine/tipos'
import { Luta, type Flutuante } from './luta'
import { CENAS, type Camada, type NomeCena, type OpcoesCena } from './cenas'

THREE.ColorManagement.enabled = false

/** Medidas do desenho. A cena inteira é pensada em 1920 por 1080. */
export const LARGURA = 1920
export const ALTURA = 1080
/** Distância da câmera ao plano em que o desenho cabe justo na tela. */
const FOCO = 10
/** Sobra nas bordas, para a câmera poder se mexer. */
const SOBRA = 0.97

const url = (nome: string) => `${import.meta.env.BASE_URL}arte/${nome}.webp`

const RUIDO = /* glsl */ `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return s/.9375;}
`
const VERT = /* glsl */ `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`

const MISTURA = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
} as const

export interface UniformesFigura {
  [k: string]: THREE.IUniform
}

/** Imagem com cor, clarão, opacidade, recorte de quadro e vento. */
export function materialFigura(mapa: THREE.Texture | null): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    ...MISTURA,
    side: THREE.DoubleSide,
    uniforms: {
      mapa: { value: mapa },
      cor: { value: new THREE.Color(1, 1, 1) },
      clarao: { value: new THREE.Vector4(1, 1, 1, 0) },
      op: { value: 1 },
      quadro: { value: new THREE.Vector4(0, 0, 1, 1) },
      vento: { value: new THREE.Vector3(0, 0, 1) },
      relevo: { value: new THREE.Vector3(0, 0, 0) },
      t: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
uniform sampler2D mapa;uniform vec3 cor;uniform vec4 clarao;uniform float op,t;uniform vec4 quadro;uniform vec3 vento,relevo;varying vec2 vUv;
void main(){vec2 u=vUv;if(vento.x>0.){float h=clamp((u.y-vento.y)/vento.z,0.,1.);
u.x+=vento.x*h*h*(sin(t*1.25+u.x*17.)*.6+sin(t*2.6+u.x*43.)*.3+.5);}
if(relevo.z>0.)u+=relevo.xy*(1.-smoothstep(0.,relevo.z,u.y));
vec4 c=texture2D(mapa,quadro.xy+u*quadro.zw);c.rgb*=cor;c.rgb=mix(c.rgb,clarao.rgb*c.a,clarao.a);gl_FragColor=c*op;}`,
  })
}

/** Chama desenhada por cálculo, com a base no centro de baixo. */
export function materialFogo(semente: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    ...MISTURA,
    uniforms: { t: { value: 0 }, s: { value: semente }, op: { value: 1 } },
    vertexShader: VERT,
    fragmentShader: `${RUIDO}
uniform float t,s,op;varying vec2 vUv;
void main(){float y=vUv.y,X=(vUv.x-.5)*2.;
X+=(fbm(vec2(vUv.x*3.+s,y*2.6-t*1.5+s*3.))-.5)*1.5*smoothstep(.05,.8,y)+(fbm(vec2(vUv.x*9.+s,y*6.-t*3.))-.5)*.42*y;
float w=.62*pow(max(1.-y,0.),.75)*(.35+.65*smoothstep(0.,.2,y))+.02,d=1.-abs(X)/w;
d-=smoothstep(.4,1.,y)*fbm(vec2(vUv.x*7.+s*2.,y*5.-t*2.2))*1.35;d=clamp(d*1.5,0.,1.)*smoothstep(0.,.07,y);
float q=clamp(d*(1.12-y*.72),0.,1.),a=smoothstep(0.,.35,d)*smoothstep(1.,.72,y)*op;
vec3 c=vec3(1.,.24+q*.72,.07+clamp((q-.55)*2.2,0.,1.)*.65);gl_FragColor=vec4(c*a,a*.8);}`,
  })
}

/** Brilho redondo, somado à cena. */
export function materialBrilho(cor: string, forca: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    ...MISTURA,
    uniforms: { cor: { value: new THREE.Color(cor) }, op: { value: forca } },
    vertexShader: VERT,
    fragmentShader: `uniform vec3 cor;uniform float op;varying vec2 vUv;void main(){float d=length(vUv-.5)*2.,a=pow(max(1.-d,0.),2.4)*op;gl_FragColor=vec4(cor*a,0.);}`,
  })
}

function materialNevoa(cor: string, forca: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    ...MISTURA,
    uniforms: { t: { value: 0 }, cor: { value: new THREE.Color(cor) }, op: { value: forca } },
    vertexShader: VERT,
    fragmentShader: `${RUIDO}
uniform float t,op;uniform vec3 cor;varying vec2 vUv;
void main(){float n=fbm(vec2(vUv.x*6.-t*.05,vUv.y*1.7+t*.015)),a=smoothstep(.35,.85,n)*pow(sin(vUv.y*3.1416),1.4)*op;gl_FragColor=vec4(cor*a,a);}`,
  })
}

function materialChuva(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    ...MISTURA,
    uniforms: { t: { value: 0 }, op: { value: 1 } },
    vertexShader: VERT,
    fragmentShader: `${RUIDO}
uniform float t,op;varying vec2 vUv;
float gotas(vec2 p,float v,float n){p.x+=p.y*.12;float c=floor(p.x*n),r=h2(vec2(c,n));float y=fract(p.y*(1.1+r*.5)+t*v*(1.+r*.3)+r*7.);float x=abs(fract(p.x*n)-.5-(r-.5)*.6);return smoothstep(.045,.0,x)*smoothstep(.0,.07,y)*smoothstep(.17,.07,y)*step(.35,r);}
void main(){float a=gotas(vUv,1.9,150.)*.3+gotas(vUv+.37,2.5,85.)*.32;gl_FragColor=vec4(vec3(.75,.86,.9)*a,a*.6)*op;}`,
  })
}

/** Pontos de luz soltos: faíscas que sobem ou vagalumes que vagueiam. */
class Pontos {
  readonly obj: THREE.Points
  private geo = new THREE.BufferGeometry()
  constructor(
    tipo: 'faiscas' | 'vagalumes' | 'brasas',
    n: number,
    caixa: { x: number; y: number; w: number; h: number },
    prof: number,
  ) {
    const s = new Float32Array(n * 3)
    for (let i = 0; i < s.length; i++) s[i] = Math.random()
    this.geo.setAttribute('position', new THREE.BufferAttribute(s, 3))
    const { x, y } = ponto(caixa.x, caixa.y, prof)
    const k = prof / FOCO / 100
    const mat = new THREE.ShaderMaterial({
      ...MISTURA,
      uniforms: {
        t: { value: 0 },
        px: { value: 1 },
        caixa: { value: new THREE.Vector4(x, y, caixa.w * k, caixa.h * k) },
        modo: { value: tipo === 'vagalumes' ? 1 : tipo === 'faiscas' ? 0 : 2 },
      },
      vertexShader: `uniform float t,px,modo;uniform vec4 caixa;varying float a;
void main(){vec3 s=position;float f=fract(t*(.12+s.z*.16)+s.x*9.);vec2 p;
if(modo<.5){p=vec2((s.x-.5)*(.12+f)*caixa.z+sin(t*1.7+s.y*30.)*.1*f+f*f*.35,f*caixa.w*(.5+s.y*.5));a=(1.-f)*smoothstep(0.,.06,f);}
else if(modo<1.5){p=vec2((s.x-.5)*caixa.z+sin(t*.5*(.5+s.z)+s.y*40.)*.35,(s.y-.5)*caixa.w+cos(t*.6*(.5+s.x)+s.z*40.)*.2);a=pow(.5+.5*sin(t*(.8+s.z)+s.x*50.),3.);}
else{p=vec2((s.x-.5)*caixa.z+sin(t+s.y*20.)*.2,(f-.5)*caixa.w);a=sin(f*3.14)*.8;}
gl_Position=projectionMatrix*modelViewMatrix*vec4(caixa.xy+p,0.,1.);gl_PointSize=px*(modo<.5?mix(20.,8.,f):15.+s.z*12.);}`,
      fragmentShader: `uniform float modo;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.,g=pow(max(1.-d,0.),2.)*.55+smoothstep(.24,.12,d);
vec3 c=modo>.5&&modo<1.5?vec3(.82,1.,.42):mix(vec3(1.,.42,.1),vec3(1.,.82,.5),smoothstep(.3,.1,d));gl_FragColor=vec4(c*g*a,0.);}`,
    })
    this.obj = new THREE.Points(this.geo, mat)
    this.obj.frustumCulled = false
    this.obj.position.z = FOCO - prof
  }
  passo(t: number, px: number) {
    const u = (this.obj.material as THREE.ShaderMaterial).uniforms
    u.t!.value = t
    u.px!.value = px
  }
}

/** Converte um ponto do desenho para o mundo, no plano daquela profundidade. */
export function ponto(x: number, y: number, prof: number) {
  const k = prof / FOCO / 100
  return { x: (x - LARGURA / 2) * k, y: (ALTURA / 2 - y) * k, k, z: FOCO - prof }
}

const plano = new THREE.PlaneGeometry(1, 1)

/** Quadro alinhado ao desenho. `ax` e `ay` dizem que parte do quadro fica no ponto. */
export function quadro(mat: THREE.Material, x: number, y: number, w: number, h: number, prof: number, ax = 0.5, ay = 0.5) {
  const m = new THREE.Mesh(plano, mat)
  por(m, x, y, w, h, prof, ax, ay)
  m.frustumCulled = false
  return m
}
export function por(m: THREE.Mesh, x: number, y: number, w: number, h: number, prof: number, ax = 0.5, ay = 0.5) {
  const p = ponto(x + (0.5 - ax) * w, y + (0.5 - ay) * h, prof)
  m.position.set(p.x, p.y, p.z)
  m.scale.set(w * p.k, h * p.k, 1)
}

export interface Medida { w: number; h: number; pe: number; escala: number }
/** Figura pronta: `pe` é a posição do pé em fração da largura. */
export interface Roupa { canvas: HTMLCanvasElement; pe: number; escala: number }
interface Tropeiro { malha: THREE.Mesh; fase: number; passo: boolean }

/** O palco único, atrás de todas as telas. */
export class Palco {
  private renderer: THREE.WebGLRenderer | null = null
  private cena = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100)
  private texturas = new Map<string, THREE.Texture>()
  readonly roupas = new Map<string, { textura: THREE.Texture; medida: Medida }>()
  private inteira = false
  private calma = false
  private animados: ((t: number, dt: number) => void)[] = []
  private pontos: Pontos[] = []
  private tropa: Tropeiro[] = []
  private chave = ''
  private luta: Luta | null = null
  private alvo = { x: 0, y: 0 }
  private olhar = { x: 0, y: 0 }
  private zoom = 1
  private zoomAlvo = 1
  private tempo = 0
  private antes = 0
  private quadroId = 0
  private lento = 0
  private qualidade = 1
  private flash = 0
  private susto = { ate: 0, some: false }
  private vivo = true
  reduzir = false
  /** Liga ou desliga o véu preto entre uma cena e outra. */
  aoTrocar: ((escuro: boolean) => void) | null = null
  aoTrovejar: (() => void) | null = null

  constructor(private tela: HTMLCanvasElement) {
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' })
      this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
      this.renderer.setClearColor('#0a0709')
    } catch {
      return // sem WebGL o jogo segue com o fundo parado
    }
    this.camera.position.z = FOCO
    this.ajustar()
    window.addEventListener('resize', this.ajustar)
    window.addEventListener('pointermove', this.mover)
    this.quadroId = requestAnimationFrame(this.laco)
  }

  get temWebGL() {
    return this.renderer !== null
  }

  destruir() {
    this.vivo = false
    cancelAnimationFrame(this.quadroId)
    window.removeEventListener('resize', this.ajustar)
    window.removeEventListener('pointermove', this.mover)
    this.renderer?.dispose()
  }

  private ajustar = () => {
    const w = window.innerWidth, h = window.innerHeight
    this.renderer?.setPixelRatio(Math.min(window.devicePixelRatio, 2) * this.qualidade)
    this.renderer?.setSize(w, h, false)
    this.camera.aspect = w / h
    const [a, b] = [ALTURA / 200, LARGURA / 200 / this.camera.aspect]
    const meia = this.inteira ? Math.max(a, b) : Math.min(a, b) * SOBRA
    this.camera.fov = (2 * Math.atan(meia / FOCO) * 180) / Math.PI
    this.camera.updateProjectionMatrix()
  }

  private mover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    this.alvo.x = (e.clientX / window.innerWidth - 0.5) * 2
    this.alvo.y = (e.clientY / window.innerHeight - 0.5) * 2
  }

  /** Os olhos no escuro percebem que alguém os viu. Na última vez, vão embora. */
  encarar(ultima: boolean) {
    this.susto = { ate: this.tempo + (ultima ? 2.4 : 0.9), some: this.susto.some || ultima }
  }

  textura(nome: string): Promise<THREE.Texture> {
    const pronta = this.texturas.get(nome)
    if (pronta) return Promise.resolve(pronta)
    return new THREE.TextureLoader().loadAsync(url(nome)).then((t) => {
      t.premultiplyAlpha = true
      t.generateMipmaps = true
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.wrapS = THREE.MirroredRepeatWrapping
      t.anisotropy = 4
      this.texturas.set(nome, t)
      return t
    })
  }

  /** Troca o cenário. Repetir a mesma chamada não faz nada. */
  async definir(nome: NomeCena, op: OpcoesCena = {}) {
    if (!this.renderer) return
    const chave = JSON.stringify([nome, op])
    if (chave === this.chave) return
    this.chave = chave
    const conf = CENAS[nome](op)
    this.aoTrocar?.(true)
    const [texturas] = await Promise.all([
      Promise.all(conf.camadas.map((c) => this.textura(c.img))),
      new Promise((ok) => setTimeout(ok, this.chave && !this.reduzir ? 320 : 0)),
    ])
    if (this.chave !== chave || !this.vivo) return
    this.limpar()
    this.inteira = !!conf.inteira
    this.calma = !!conf.calma
    this.ajustar()
    let ordem = 0
    const por1 = (o: THREE.Object3D) => {
      o.renderOrder = ordem++
      this.cena.add(o)
      return o
    }
    conf.camadas.forEach((c, i) => {
      por1(this.camada(c, texturas[i]!))
      for (const f of conf.fogos ?? []) if (f.depois === c.img) this.fogo(f, por1)
      for (const n of conf.nevoas ?? [])
        if (n.depois === c.img) {
          const m = materialNevoa(n.cor, n.forca)
          this.animados.push((t) => (m.uniforms.t!.value = t))
          por1(quadro(m, 960, n.y, 2300, n.h, n.prof))
        }
      for (const o of conf.olhos ?? [])
        if (o.depois === c.img)
          for (const lado of [-1, 1]) {
            const m = materialBrilho('#ffb040', 1)
            this.animados.push((t) => {
              const s = this.susto
              if (t < s.ate) return void (m.uniforms.op!.value = Math.min(1, (s.ate - t) * 3) * 3.2)
              if (s.some) return void (m.uniforms.op!.value = 0)
              const f = (t * 0.11 + o.fase) % 1
              m.uniforms.op!.value = f < 0.55 && Math.sin(t * 2.3 + o.fase * 9) > -0.96 ? Math.sin((f / 0.55) * Math.PI) * 1.6 : 0
            })
            por1(quadro(m, o.x + lado * o.s * 1.5, o.y, o.s * 5, o.s * 3.4, c.prof))
          }
      if (conf.tropa?.depois === c.img) {
        const { x, y, passo, escala = 1, espaco = 215, cor } = conf.tropa
        const quem = ['tropa-lanca', 'tropa-lampiao', 'tropa-verde', 'tropa-lanca', 'tropa-verde']
        const n = Math.min(5, Math.max(1, op.cavaleiros ?? 3))
        if (op.quinto) por1(this.cavaleiro('tropa-verde', x - n * espaco * 0.86 - 60, y - 16, escala * 0.72, c.prof, passo, 0.6, true))
        for (let k = n - 1; k >= 0; k--)
          por1(this.cavaleiro(k === 0 && this.texturas.has('tropa-eu') ? 'tropa-eu' : quem[k]!, x - k * espaco, y + (k % 2) * 10, escala * (k % 2 ? 1.03 : 1), c.prof, passo, k * 0.37, false, cor))
      }
      if (conf.quinto?.depois === c.img)
        por1(this.cavaleiro('tropa-verde', conf.quinto.x, conf.quinto.y, conf.quinto.escala, c.prof, false, 0, true))
      if (conf.luta?.depois === c.img) {
        this.luta = new Luta(this, conf.luta.prof)
        por1(this.luta.grupo)
        ordem += 200
      }
      for (const p of conf.pontos ?? [])
        if (p.depois === c.img) {
          const q = new Pontos(p.tipo, p.n, p, c.prof)
          this.pontos.push(q)
          por1(q.obj)
        }
    })
    if (conf.chuva) {
      const m = materialChuva()
      this.animados.push((t) => (m.uniforms.t!.value = t))
      por1(quadro(m, 960, 540, 2100, 1200, 8))
    }
    if (conf.raios) this.raios(por1)
    this.zoom = this.reduzir ? 1 : 1.035
    this.zoomAlvo = 1
    this.aoTrocar?.(false)
  }

  private cavaleiro(img: string, x: number, y: number, s: number, prof: number, passo: boolean, fase: number, silhueta = false, cor?: [number, number, number]) {
    const m = materialFigura(null)
    if (cor) m.uniforms.cor!.value.setRGB(...cor)
    m.uniforms.op!.value = 0
    void this.textura(img).then((t) => {
      m.uniforms.mapa!.value = t
      m.uniforms.op!.value = silhueta ? 0.85 : 1
    })
    m.uniforms.quadro!.value.set(0.125, 0, 1 / 8, 1)
    if (silhueta) m.uniforms.cor!.value.setRGB(0.1, 0.1, 0.14)
    const malha = quadro(m, x, y, 360 * s, 400 * s, prof, 0.5, 0.95)
    this.tropa.push({ malha, fase, passo })
    return malha
  }

  /** Troca a figura de um integrante na batalha pela que o jogador montou. */
  vestir(integranteId: string, f: Roupa) {
    const t = new THREE.CanvasTexture(f.canvas)
    t.premultiplyAlpha = true
    this.roupas.set(integranteId, { textura: t, medida: { w: f.canvas.width, h: f.canvas.height, pe: f.pe, escala: f.escala } })
  }

  /** O protagonista a cavalo, na mesma folha de 8 quadros das outras tropas. */
  montar(folha: HTMLCanvasElement) {
    const t = new THREE.CanvasTexture(folha)
    t.premultiplyAlpha = true
    this.texturas.set('tropa-eu', t)
  }

  private camada(c: Camada, t: THREE.Texture) {
    const m = materialFigura(t)
    if (c.cor) m.uniforms.cor!.value.setRGB(...c.cor)
    if (c.vento) m.uniforms.vento!.value.set(...c.vento)
    const folga = c.horizonte ? 1.04 : c.prof < FOCO ? 1.03 : 1.005
    if (c.vento) this.animados.push((x) => (m.uniforms.t!.value = this.reduzir ? 0 : x))
    if (c.horizonte)
      this.animados.push(() => {
        // a pintura é uma imagem só: o chão perto da câmera anda mais do que o céu
        const p = this.camera.position
        m.uniforms.relevo!.value.set(p.x * 0.09, p.y * 0.09, c.horizonte)
      })
    if (c.corre) this.animados.push((x) => (m.uniforms.quadro!.value.x = x * c.corre!))
    if (c.treme) this.animados.push((x) => {
      const k = 1 + (this.reduzir ? 0 : (Math.sin(x * 9) + Math.sin(x * 15.7)) * 0.03)
      const [r, g, b] = c.cor ?? [1, 1, 1]
      m.uniforms.cor!.value.setRGB(r * k, g * k, b * k)
    })
    return quadro(m, 960 + (c.dx ?? 0), 540 + (c.dy ?? 0), LARGURA * folga, ALTURA * folga, c.prof)
  }

  private fogo(f: { x: number; y: number; w: number; h: number; prof: number; brilho?: number }, por1: (o: THREE.Object3D) => void) {
    const luz = materialBrilho('#ff8a35', 0.5)
    por1(quadro(luz, f.x, f.y - f.h * 0.35, f.w * (f.brilho ?? 4), f.w * (f.brilho ?? 4), f.prof))
    const pecas: [number, number, number, number][] = f.w > 90 ? [[0, 1, 1, 3], [-0.15, 0.55, 0.6, 8], [0.16, 0.5, 0.54, 12]] : [[0, 1, 1, 4]]
    for (const [dx, w, h, s] of pecas) {
      const m = materialFogo(s)
      this.animados.push((t) => (m.uniforms.t!.value = this.reduzir ? t * 0.35 : t))
      por1(quadro(m, f.x + dx * f.w, f.y, f.w * w, f.h * h, f.prof, 0.5, 1))
    }
    this.animados.push((t) => (luz.uniforms.op!.value = 0.5 + (this.reduzir ? 0 : (Math.sin(t * 11) + Math.sin(t * 17.3)) * 0.035)))
  }

  private raios(por1: (o: THREE.Object3D) => void) {
    const mat = new THREE.MeshBasicMaterial({ color: '#e6f6ff', transparent: true, depthTest: false, opacity: 0, side: THREE.DoubleSide })
    const geo = new THREE.BufferGeometry()
    const malha = new THREE.Mesh(geo, mat)
    malha.frustumCulled = false
    por1(malha)
    let proximo = 2.5
    this.animados.push((t, dt) => {
      if (t > proximo) {
        proximo = t + 7 + Math.random() * 9
        const v: number[] = []
        const galho = (x: number, y: number, a: number, n: number, w: number) => {
          for (let i = 0; i < n && y < 545; i++) {
            const x2 = x + Math.cos(a) * 24 + (Math.random() - 0.5) * 30, y2 = y + Math.sin(a) * (14 + Math.random() * 20)
            const A = ponto(x, y, 28), B = ponto(x2, y2, 28), l = (w * (1 - i / n / 1.6)) * A.k
            v.push(A.x - l, A.y, A.z, A.x + l, A.y, A.z, B.x + l, B.y, B.z, A.x - l, A.y, A.z, B.x + l, B.y, B.z, B.x - l, B.y, B.z)
            if (w > 2 && Math.random() < 0.22) galho(x2, y2, a + (Math.random() - 0.5) * 1.8, 8, w * 0.45)
            x = x2
            y = y2
          }
        }
        galho(700 + Math.random() * 600, 0, 1.6, 32, 3.4)
        geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
        this.flash = this.reduzir ? 0.25 : 1
        this.aoTrovejar?.()
      }
      this.flash = Math.max(0, this.flash - dt * 2.4)
      mat.opacity = Math.min(1, this.flash * 1.6)
    })
  }

  private limpar() {
    this.cena.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined
      m?.dispose?.()
    })
    this.cena.clear()
    this.animados = []
    this.pontos = []
    this.tropa = []
    this.luta?.destruir()
    this.luta = null
    this.flash = 0
  }

  /** Atualiza as figuras da batalha. Devolve os números que sobem na tela. */
  lutar(b: Batalha): Flutuante[] {
    this.zoomAlvo = b.escolha && !this.reduzir ? 1.03 : 1
    return this.luta?.receber(b) ?? []
  }

  /** Aproxima a câmera por um instante, em golpes e revelações. */
  impacto(forca = 0.02) {
    if (!this.reduzir) this.zoom += forca
  }

  private laco = (agora: number) => {
    if (!this.vivo) return
    this.quadroId = requestAnimationFrame(this.laco)
    const bruto = (agora - this.antes) / 1000
    this.antes = agora
    if (document.hidden || bruto <= 0) return
    const dt = Math.min(bruto, 0.1)
    this.tempo += dt
    // aparelho lento: baixa a resolução antes de deixar o jogo travar
    this.lento = bruto > 0.034 ? this.lento + 1 : Math.max(0, this.lento - 2)
    if (this.lento > 45 && this.qualidade > 0.5) {
      this.qualidade -= 0.17
      this.lento = 0
      this.ajustar()
    }
    const t = this.tempo
    for (const f of this.animados) f(t, dt)
    const px = (this.renderer!.domElement.height / ALTURA) * 1.05
    for (const p of this.pontos) {
      p.obj.visible = !this.reduzir && this.qualidade > 0.55
      p.passo(t, px)
    }
    for (const c of this.tropa) {
      const u = (c.malha.material as THREE.ShaderMaterial).uniforms
      u.quadro!.value.x = c.passo ? Math.floor(((t * 1.05 + c.fase) % 1) * 8) / 8 : 0.125
    }
    this.luta?.passo(t, dt)
    const e = 1 - Math.exp(-dt * 2.2)
    this.olhar.x += (this.alvo.x - this.olhar.x) * e
    this.olhar.y += (this.alvo.y - this.olhar.y) * e
    this.zoom += (this.zoomAlvo - this.zoom) * (1 - Math.exp(-dt * 1.6))
    const parado = this.reduzir || this.inteira || this.calma
    this.camera.position.x = parado ? 0 : this.olhar.x * 0.14 + Math.sin(t * 0.23) * 0.05
    this.camera.position.y = parado ? 0 : -this.olhar.y * 0.06 + Math.sin(t * 0.31) * 0.025
    this.camera.zoom = parado ? 1 : Math.max(1, this.zoom)
    this.camera.updateProjectionMatrix()
    this.renderer!.setClearColor('#0a0709')
    this.renderer!.render(this.cena, this.camera)
    this.tela.style.filter = this.flash > 0.02 ? `brightness(${1 + this.flash * 0.7})` : ''
  }
}
