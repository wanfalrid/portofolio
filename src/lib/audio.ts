/**
 * Procedural ambience with the Web Audio API: wind, birds, crickets, campfire.
 * Nothing is downloaded; the AudioContext is only created when the visitor
 * turns sound on (inside that click), and it is off by default.
 *
 * Layers crossfade with the trail position:
 * wind always (stronger higher up), birds morning to midday, crickets from
 * sunset, campfire at the summit.
 */

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}

interface Layer {
  gain: GainNode
  level: number
  next: number
}

class Ambience {
  private ctx: AudioContext
  private master: GainNode
  private noise: AudioBuffer
  private wind: Layer
  private windFilter: BiquadFilterNode
  private birds: Layer
  private crickets: Layer
  private fire: Layer
  private timer = 0
  private running = false

  constructor() {
    this.ctx = new AudioContext()
    const ctx = this.ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)

    // 3 s of white noise, reused by every noisy layer.
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

    const layer = (): Layer => {
      const gain = ctx.createGain()
      gain.gain.value = 0
      gain.connect(this.master)
      return { gain, level: 0, next: 0 }
    }
    this.wind = layer()
    this.birds = layer()
    this.crickets = layer()
    this.fire = layer()

    // Wind: looping noise through a wandering band-pass.
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    this.windFilter = ctx.createBiquadFilter()
    this.windFilter.type = 'bandpass'
    this.windFilter.frequency.value = 450
    this.windFilter.Q.value = 0.6
    src.connect(this.windFilter).connect(this.wind.gain)
    src.start()

    // Fire rumble: low-passed noise under the crackles.
    const rumble = ctx.createBufferSource()
    rumble.buffer = this.noise
    rumble.loop = true
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 220
    const rg = ctx.createGain()
    rg.gain.value = 0.5
    rumble.connect(lp).connect(rg).connect(this.fire.gain)
    rumble.start()
  }

  start() {
    this.running = true
    void this.ctx.resume()
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(0.9, now, 0.5)
    if (!this.timer) this.timer = window.setInterval(() => this.schedule(), 100)
  }

  stop() {
    this.running = false
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(0, now, 0.2)
    window.clearInterval(this.timer)
    this.timer = 0
    window.setTimeout(() => {
      if (!this.running) void this.ctx.suspend()
    }, 900)
  }

  /** t: trail position 0..1. */
  setMix(t: number) {
    this.wind.level = 0.1 + 0.16 * t
    this.birds.level = 1 - smooth(0.3, 0.55, t)
    this.crickets.level = smooth(0.62, 0.82, t)
    this.fire.level = smooth(0.9, 1, t)
    const now = this.ctx.currentTime
    this.wind.gain.gain.setTargetAtTime(this.wind.level, now, 0.6)
    this.birds.gain.gain.setTargetAtTime(this.birds.level * 0.05, now, 0.6)
    this.crickets.gain.gain.setTargetAtTime(this.crickets.level * 0.025, now, 0.6)
    this.fire.gain.gain.setTargetAtTime(this.fire.level * 0.35, now, 0.6)
  }

  /** Lookahead scheduler for the event-based layers. */
  private schedule() {
    const ctx = this.ctx
    const horizon = ctx.currentTime + 0.3
    const r = Math.random

    // Gusts: the wind's band wanders.
    if (this.wind.next < horizon) {
      this.windFilter.frequency.setTargetAtTime(280 + r() * 520, ctx.currentTime, 1.4)
      this.wind.next = ctx.currentTime + 1.5 + r() * 2
    }
    if (this.birds.level > 0.02 && this.birds.next < horizon) {
      const t0 = Math.max(this.birds.next, ctx.currentTime)
      this.birdCall(t0)
      this.birds.next = t0 + 1.4 + r() * 3.5
    }
    if (this.crickets.level > 0.02 && this.crickets.next < horizon) {
      const t0 = Math.max(this.crickets.next, ctx.currentTime)
      this.cricketChirp(t0, 4300, -0.5)
      this.cricketChirp(t0 + 0.21 + r() * 0.05, 4650, 0.5)
      this.crickets.next = t0 + 0.48 + r() * 0.08
    }
    if (this.fire.level > 0.02 && this.fire.next < horizon) {
      const t0 = Math.max(this.fire.next, ctx.currentTime)
      this.crackle(t0)
      this.fire.next = t0 + 0.03 + r() * 0.16
    }
  }

  private panned(pan: number, into: GainNode) {
    const p = this.ctx.createStereoPanner()
    p.pan.value = pan
    p.connect(into)
    return p
  }

  private birdCall(t0: number) {
    const ctx = this.ctx
    const r = Math.random
    const out = this.panned(r() * 1.6 - 0.8, this.birds.gain)
    const base = 2600 + r() * 1600
    const notes = 2 + Math.floor(r() * 3)
    for (let i = 0; i < notes; i++) {
      const t = t0 + i * (0.11 + r() * 0.05)
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.frequency.setValueAtTime(base * (1 + r() * 0.1), t)
      osc.frequency.exponentialRampToValueAtTime(base * (1.25 + r() * 0.2), t + 0.07)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(1, t + 0.008)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
      osc.connect(g).connect(out)
      osc.start(t)
      osc.stop(t + 0.1)
    }
  }

  private cricketChirp(t0: number, freq: number, pan: number) {
    const ctx = this.ctx
    const out = this.panned(pan, this.crickets.gain)
    for (let i = 0; i < 3; i++) {
      const t = t0 + i * 0.028
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.frequency.value = freq
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(1, t + 0.004)
      g.gain.linearRampToValueAtTime(0, t + 0.016)
      osc.connect(g).connect(out)
      osc.start(t)
      osc.stop(t + 0.02)
    }
  }

  private crackle(t0: number) {
    const ctx = this.ctx
    const r = Math.random
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 1200 + r() * 2400
    const g = ctx.createGain()
    const dur = 0.01 + r() * 0.035
    g.gain.setValueAtTime(0.4 + r() * 0.8, t0)
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur)
    src.connect(hp).connect(g).connect(this.fire.gain)
    src.start(t0, r() * 2.5, dur + 0.01)
  }
}

let instance: Ambience | null = null

/** Created lazily, from within the click that turns sound on. */
export function ambience(): Ambience {
  if (!instance) instance = new Ambience()
  return instance
}

export function hasAmbience() {
  return instance !== null
}
