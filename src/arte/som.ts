import { aoMudarConfiguracoes, configuracoes } from '../ui/comum'

type Ambiente = 'fogueira' | 'vento' | 'chuva' | 'batalha' | 'mapa'
type Efeito = 'carta' | 'golpe' | 'tiro' | 'queda' | 'cura' | 'medo' | 'trovao' | 'vitoria' | 'derrota' | 'toque'

/** Todos os sons são gerados na hora: não há gravação de terceiros no jogo. */
class Som {
  private ctx: AudioContext | null = null
  private geral!: GainNode
  private ruido!: AudioBuffer
  private camas = new Map<string, GainNode>()
  private atual: Ambiente | null = null
  private estalo = 0

  constructor() {
    const ligar = () => {
      this.iniciar()
      if (this.ctx?.state === 'suspended') void this.ctx.resume()
    }
    window.addEventListener('pointerdown', ligar)
    window.addEventListener('keydown', ligar)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.ctx?.suspend()
      else void this.ctx?.resume()
    })
    aoMudarConfiguracoes(() => this.ctx && this.geral.gain.setTargetAtTime(configuracoes().volume, this.ctx.currentTime, 0.05))
  }

  private iniciar() {
    if (this.ctx) return
    try {
      this.ctx = new AudioContext()
    } catch {
      return
    }
    const c = this.ctx
    this.geral = c.createGain()
    this.geral.gain.value = configuracoes().volume
    this.geral.connect(c.destination)
    this.ruido = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const d = this.ruido.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.cama('vento', 'bandpass', 320, 0.7, 0.16)
    this.cama('chuva', 'highpass', 1500, 0.4, 0.09)
    this.cama('fogo', 'lowpass', 240, 0.6, 0.2)
    this.tambor()
    if (this.atual) this.ambiente(this.atual)
    setInterval(() => this.estalar(), 130)
  }

  private cama(nome: string, tipo: BiquadFilterType, freq: number, q: number, ganho: number) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), v = c.createGain()
    s.buffer = this.ruido
    s.loop = true
    f.type = tipo
    f.frequency.value = freq
    f.Q.value = q
    v.gain.value = ganho
    g.gain.value = 0
    const lfo = c.createOscillator(), a = c.createGain()
    lfo.frequency.value = 0.11
    a.gain.value = freq * 0.4
    lfo.connect(a).connect(f.frequency)
    lfo.start()
    s.connect(f).connect(v).connect(g).connect(this.geral)
    s.start()
    this.camas.set(nome, g)
  }

  /** Bumbo legüero, bem baixo, por trás da batalha. */
  private tambor() {
    const c = this.ctx!, g = c.createGain()
    g.gain.value = 0
    g.connect(this.geral)
    this.camas.set('tambor', g)
    let passo = 0
    setInterval(() => {
      if (this.atual !== 'batalha' || c.state !== 'running') return
      const forca = [0.5, 0, 0.22, 0.36, 0, 0.22][passo++ % 6]!
      if (!forca) return
      const o = c.createOscillator(), v = c.createGain(), t = c.currentTime
      o.frequency.setValueAtTime(96, t)
      o.frequency.exponentialRampToValueAtTime(44, t + 0.18)
      v.gain.setValueAtTime(forca, t)
      v.gain.exponentialRampToValueAtTime(0.001, t + 0.34)
      o.connect(v).connect(g)
      o.start(t)
      o.stop(t + 0.36)
    }, 260)
  }

  private estalar() {
    if (!this.ctx || this.ctx.state !== 'running' || this.atual !== 'fogueira' || Math.random() > 0.4) return
    this.estalo = Math.random()
    this.sopro('bandpass', 1400 + this.estalo * 3000, 0.02 + this.estalo * 0.03, 0.05 + this.estalo * 0.1)
  }

  private sopro(tipo: BiquadFilterType, freq: number, dur: number, vol: number, fim = freq) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime
    s.buffer = this.ruido
    f.type = tipo
    f.frequency.setValueAtTime(freq, t)
    f.frequency.exponentialRampToValueAtTime(Math.max(30, fim), t + dur)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur)
    s.connect(f).connect(g).connect(this.geral)
    s.start(t, Math.random() * 2, dur + 0.02)
  }

  private nota(freq: number, dur: number, vol: number, atraso = 0, tipo: OscillatorType = 'triangle', fim = freq) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + atraso
    o.type = tipo
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(fim, t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur)
    o.connect(g).connect(this.geral)
    o.start(t)
    o.stop(t + dur + 0.02)
  }

  ambiente(a: Ambiente) {
    this.atual = a
    if (!this.ctx) return
    const nivel: Record<string, number> = {
      vento: { fogueira: 0.4, vento: 1, chuva: 0.7, batalha: 0.5, mapa: 0.25 }[a],
      chuva: a === 'chuva' ? 1 : 0,
      fogo: a === 'fogueira' ? 1 : a === 'mapa' ? 0.3 : a === 'batalha' ? 0.5 : 0,
      tambor: a === 'batalha' ? 0.55 : 0,
    }
    for (const [n, g] of this.camas) g.gain.setTargetAtTime(nivel[n] ?? 0, this.ctx.currentTime, 0.8)
  }

  tocar(e: Efeito) {
    if (!this.ctx || this.ctx.state !== 'running') return
    switch (e) {
      case 'toque': this.sopro('bandpass', 900, 0.04, 0.12); break
      case 'carta': this.sopro('highpass', 1200, 0.16, 0.16, 4200); break
      case 'golpe': this.sopro('lowpass', 900, 0.13, 0.4, 120); break
      case 'tiro': this.sopro('lowpass', 5200, 0.32, 0.5, 160); break
      case 'queda': this.nota(120, 0.4, 0.35, 0, 'sine', 42); break
      case 'cura': this.nota(523, 0.5, 0.08); this.nota(784, 0.6, 0.06, 0.09); break
      case 'medo': this.nota(210, 0.8, 0.09, 0, 'sawtooth', 146); break
      case 'trovao': this.sopro('lowpass', 420, 2.6, 0.75, 45); break
      case 'vitoria': [196, 247, 294, 392].forEach((f, i) => this.nota(f, 0.9, 0.12, i * 0.13)); break
      case 'derrota': [220, 208, 165].forEach((f, i) => this.nota(f, 1.3, 0.13, i * 0.3)); break
    }
  }
}

export const som = new Som()
