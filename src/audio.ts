import { random } from './math'
import type { GameEvent } from './sim/model'
import type { Settings } from './ui/settings'

const note = (n: number) => 440 * 2 ** ((n - 69) / 12)
const chords = [
  [38, 53, 57, 60, 64],
  [34, 53, 57, 62, 65],
  [41, 53, 57, 60, 67],
  [36, 52, 55, 60, 62],
]
const hook = [
  [69, 0, 0, 72, 0, 74, 0, 0, 0, 77, 0, 76, 0, 0, 72, 0],
  [70, 0, 0, 69, 0, 65, 0, 0, 67, 0, 69, 0, 0, 0, 60, 0],
  [65, 0, 0, 69, 0, 72, 0, 0, 0, 74, 0, 72, 0, 69, 0, 0],
  [67, 0, 64, 0, 0, 67, 0, 0, 0, 72, 0, 74, 0, 76, 0, 0],
]
export class Sound {
  ctx?: AudioContext
  music!: GainNode
  sfx!: GainNode
  stands!: GainNode
  buffer!: AudioBuffer
  next = 0
  tick = 0
  field = false
  chantTime = 0
  rng = random(679)
  constructor(public settings: Settings) {}
  unlock() {
    if (!window.AudioContext) return
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext())
    const master = c.createDynamicsCompressor()
    master.threshold.value = -13
    master.knee.value = 9
    master.ratio.value = 5
    master.attack.value = 0.004
    master.connect(c.destination)
    this.music = c.createGain()
    this.sfx = c.createGain()
    this.stands = c.createGain()
    this.music.gain.value = this.sfx.gain.value = this.stands.gain.value = 0
    this.music.connect(master)
    this.sfx.connect(master)
    this.stands.connect(this.sfx)
    this.buffer = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const samples = this.buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = this.rng() * 2 - 1
    for (let i = 0; i < 4; i++) {
      const src = c.createBufferSource()
      src.buffer = this.buffer
      src.loop = true
      src.playbackRate.value = 0.8 + i * 0.17
      const band = c.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = [320, 590, 1120, 2600][i]
      band.Q.value = [0.8, 2, 3, 2][i]
      const level = c.createGain()
      level.gain.value = [0.28, 0.19, 0.1, 0.045][i]
      const pan = c.createStereoPanner()
      pan.pan.value = i % 2 ? 0.64 : -0.64
      src.connect(band).connect(level).connect(pan).connect(this.stands)
      src.start(0, i * 0.4)
    }
    // Individual supporters murmur at different pitches and drift in and out of the mix.
    for (let i = 0; i < 24; i++) {
      const voice = c.createOscillator(),
        pan = c.createStereoPanner(),
        amp = c.createGain(),
        lfo = c.createOscillator(),
        mod = c.createGain()
      voice.type = 'triangle'
      voice.frequency.value = 140 + this.rng() * 275
      pan.pan.value = this.rng() * 2 - 1
      amp.gain.value = 0.003
      mod.gain.value = 0.0028
      lfo.frequency.value = 0.23 + this.rng() * 0.71
      lfo.connect(mod).connect(amp.gain)
      voice.connect(amp).connect(pan).connect(this.stands)
      voice.start()
      lfo.start()
    }
    this.mix(this.field)
    this.next = c.currentTime + 0.03
    window.setInterval(() => this.schedule(), 60)
  }
  mix(field: boolean) {
    this.field = field
    if (!this.ctx) return
    const t = this.ctx.currentTime,
      s = this.settings
    this.music.gain.setTargetAtTime(s.muted || field ? 0 : s.music * 0.009, t, 0.065)
    this.sfx.gain.setTargetAtTime(s.muted ? 0 : s.sound * 0.01, t, 0.035)
    this.stands.gain.cancelScheduledValues(t)
    this.stands.gain.setTargetAtTime(field ? 0.52 : 0, t, 0.24)
    if (field) this.chantTime = t + 4.2
  }
  private envelope(t: number, d: number, v: number, bus: GainNode, attack = 0.004, hold = 0) {
    const gain = this.ctx!.createGain()
    gain.gain.setValueAtTime(0.00001, t)
    gain.gain.linearRampToValueAtTime(v, t + attack)
    const sustain = Math.max(attack, d * hold)
    if (sustain > attack) gain.gain.linearRampToValueAtTime(v * 0.76, t + sustain)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + d)
    gain.connect(bus)
    return gain
  }
  private tone(
    t: number,
    hz: number,
    d: number,
    v: number,
    type: OscillatorType = 'sine',
    end = hz,
    bus = this.sfx,
    attack = 0.004,
  ) {
    const osc = this.ctx!.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(hz, t)
    if (hz !== end) osc.frequency.exponentialRampToValueAtTime(end, t + d * 0.62)
    osc.connect(
      this.envelope(
        t,
        d,
        v,
        bus,
        attack,
        hz > 2000 ? 0.63 : bus === this.music && end === hz ? 0.2 : bus === this.stands ? 0.49 : 0,
      ),
    )
    osc.start(t)
    osc.stop(t + d + 0.01)
  }
  private noise(t: number, d: number, v: number, freq: number, bus = this.sfx, attack = 0.002, q = 0.9) {
    const src = this.ctx!.createBufferSource(),
      band = this.ctx!.createBiquadFilter()
    src.buffer = this.buffer
    band.type = 'bandpass'
    band.frequency.value = freq
    band.Q.value = q
    src.connect(band).connect(this.envelope(t, d, v, bus, attack))
    src.start(t, this.rng() * 0.4)
    src.stop(t + d + 0.01)
  }
  // Sixteenth-note sequencer. Web Audio schedules ahead of the render loop.
  private schedule() {
    const c = this.ctx!
    if (c.state !== 'running') return
    const now = c.currentTime
    if (this.field && now > this.chantTime) {
      this.chantTime = now + 13 + this.rng() * 11
      this.chant(now + 0.05)
    }
    if (this.next < now) this.next = now + 0.01
    while (this.next < now + 0.18) {
      if (!this.field && !this.settings.muted) this.beat(this.next, this.tick)
      this.tick = (this.tick + 1) % 256
      this.next += 60 / 124 / 4
    }
  }
  private beat(t: number, tick: number) {
    const i = tick % 16,
      bar = Math.floor(tick / 16),
      chord = chords[bar % 4],
      m = this.music
    if (i % 2) t += 0.012
    if ([0, 6, 10].includes(i) || (i === 14 && bar % 2)) {
      this.tone(t, 156, 0.45, 0.56, 'sine', 37, m)
      this.noise(t, 0.045, 0.14, 1700, m)
    }
    if (i === 4 || i === 12) {
      this.tone(t, 222, 0.18, 0.16, 'triangle', 101, m)
      for (const off of [0, 0.014, 0.025]) this.noise(t + off, 0.17, 0.24, 1750, m)
    }
    if (i % 2 === 0 || bar % 4 === 3)
      this.noise(t, i % 4 === 2 ? 0.14 : 0.064, i % 4 === 2 ? 0.12 : 0.055, 8700, m)
    if ([3, 7, 11, 13].includes(i)) this.tone(t, 660, 0.077, 0.044, 'triangle', 440, m)
    if ([0, 3, 6, 8, 10, 14].includes(i)) {
      const f = note(chord[0] + (i === 8 ? 12 : i === 14 ? 7 : 0))
      this.tone(t, f, 0.44, 0.29, 'sine', f, m)
      this.tone(t, f * 2, 0.29, 0.083, 'triangle', f * 2, m)
    }
    if ([2, 5, 11].includes(i)) {
      for (const n of chord.slice(1)) {
        this.tone(t, note(n), 0.46, 0.076, 'triangle', note(n), m)
        this.tone(t, note(n) * 1.004, 0.27, 0.014, 'sawtooth', note(n), m)
      }
    }
    const pitch = hook[bar % 4][i]
    if (pitch && bar % 8 < 6) {
      const f = note(pitch)
      this.tone(t, f, 0.5, 0.105, 'triangle', f, m)
      this.tone(t, f * 2, 0.24, 0.019, 'square', f * 2, m)
      this.tone(t + 0.24, f, 0.36, 0.034, 'triangle', f, m)
    }
  }
  private chant(t: number) {
    for (const [i, n] of [50, 50, 53, 57, 55, 53].entries()) {
      const when = t + i * 0.42
      for (let j = 0; j < 9; j++) {
        const f = note(n) * (1 + (this.rng() - 0.5) * 0.085)
        this.tone(when + this.rng() * 0.08, f, 0.74, 0.021, 'triangle', f * 0.95, this.stands, 0.09)
        this.tone(when, f * 3, 0.61, 0.007, 'sine', f * 2.95, this.stands, 0.08)
      }
      this.noise(when, 0.85, 0.15, 840, this.stands, 0.13)
      this.noise(when + 0.19, 0.18, 0.095, 1930, this.stands)
    }
  }
  ui(confirm = false) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.tone(t, confirm ? 440 : 660, 0.125, 0.105, 'triangle', confirm ? 550 : 740)
    if (confirm) this.tone(t + 0.066, 880, 0.26, 0.085, 'triangle')
    this.noise(t, 0.055, 0.05, 3450)
  }
  play(e: GameEvent) {
    if (!this.ctx || this.settings.muted) return
    const t = this.ctx.currentTime,
      k = e.type
    if (k === 'whistle' || k === 'final') {
      for (const off of k === 'whistle' ? [0] : [0, 0.24, 0.58]) {
        const d = off > 0.3 ? 0.67 : 0.32
        this.tone(t + off, 2150, d, 0.065, 'sine', 2380)
        this.tone(t + off, 2240, d, 0.046, 'sine', 2420)
        this.noise(t + off, d, 0.085, 2750)
      }
    } else if (k === 'goal') {
      this.stands.gain.cancelScheduledValues(t)
      this.stands.gain.setTargetAtTime(2.7, t, 0.14)
      this.stands.gain.setTargetAtTime(0.52, t + 1.33, 0.65)
      for (const [i, n] of [62, 65, 69, 74, 77, 81].entries()) {
        this.tone(t + i * 0.093, note(n), 0.85, 0.13, 'triangle')
        this.tone(t + i * 0.093, note(n) * 0.997, 0.77, 0.044, 'sawtooth')
      }
      this.chant(t + 0.3)
      this.chantTime = t + 14
    } else if (k === 'post') {
      for (const f of [650, 1237, 2740]) this.tone(t, f, 0.7, 0.12, 'sine')
      this.noise(t, 0.16, 0.24, 730)
    } else if (k === 'tackle' || k === 'skill' || k === 'net') {
      this.noise(t, 0.42, 0.22, k === 'skill' ? 2200 : 950, this.sfx, 0.046)
      this.noise(t + 0.07, 0.36, 0.16, 530)
    } else if (k === 'step') {
      this.noise(t, 0.092, 0.077, 440 + this.rng() * 80)
      this.noise(t, 0.091, 0.039, 3300)
    } else {
      const force = k === 'shot' ? 1 : k === 'touch' ? 0.22 : k === 'bounce' ? 0.32 : 0.71
      const f = k === 'lob' ? 235 : k === 'shot' ? 144 : k === 'pass' ? 185 : 164
      this.tone(t, f, 0.23, 0.42 * force, 'sine', f * 0.39)
      this.tone(t, f * 1.9, 0.126, 0.15 * force, 'triangle', f * 0.72)
      this.noise(t, 0.13, 0.39 * force, 1240)
      this.noise(t, 0.052, 0.2 * force, 3410)
      if (k === 'shot' || k === 'save') {
        this.noise(t + 0.09, 1.55, 0.51, 760, this.stands, 0.29)
        this.noise(t + 0.19, 1, 0.3, 1450, this.stands, 0.22)
      }
    }
  }
}
