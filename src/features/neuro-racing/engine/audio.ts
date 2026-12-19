import { RACE_AUDIO_URLS } from './assets'

export type Sfx = 'pickup' | 'jump' | 'land' | 'hurt' | 'ui' | 'win' | 'lose' | 'dash'

export class Audio {
  readonly ctx: AudioContext | null
  private master?: GainNode
  private music?: GainNode
  private sfx?: GainNode
  private engineOscA?: OscillatorNode
  private engineOscB?: OscillatorNode
  private engineFilter?: BiquadFilterNode
  private engineGain?: GainNode
  private musicTimer = 0
  private musicOn = false
  private musicSource?: AudioBufferSourceNode
  private skidSource?: AudioBufferSourceNode
  private skidActive = false
  private lastCollisionAt = 0
  private lastGearShiftAt = 0
  private disposed = false
  private rawBuffers = new Map<string, ArrayBuffer>()
  private buffers = new Map<string, AudioBuffer>()
  private decodingStarted = false

  constructor() {
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) {
        this.ctx = null
        return
      }
      this.ctx = new AudioCtx()
      this.master = this.ctx.createGain()
      this.music = this.ctx.createGain()
      this.sfx = this.ctx.createGain()
      this.music.connect(this.master)
      this.sfx.connect(this.master)
      this.master.connect(this.ctx.destination)
    } catch {
      this.ctx = null
    }
  }

  unlock(): void {
    if (this.disposed || !this.ctx) return
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined)
    }
    this.ensureEngineSynth()
    this.decodePendingBuffers()
  }

  setVolumes(music: number, sfx: number, muted = false): void {
    if (this.disposed || !this.ctx || !this.music || !this.sfx) return
    const t = this.ctx.currentTime
    this.music.gain.setTargetAtTime(muted ? 0 : music * 0.55, t, 0.05)
    this.sfx.gain.setTargetAtTime(muted ? 0 : sfx * 0.8, t, 0.05)
  }

  private ensureEngineSynth(): void {
    if (!this.ctx || !this.sfx || this.engineOscA) return
    try {
      const filter = this.ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 320
      filter.Q.value = 3.2

      const gain = this.ctx.createGain()
      gain.gain.value = 0.0001

      const oscA = this.ctx.createOscillator()
      oscA.type = 'sawtooth'
      oscA.frequency.value = 64

      const oscB = this.ctx.createOscillator()
      oscB.type = 'triangle'
      oscB.frequency.value = 128
      oscB.detune.value = 9

      oscA.connect(filter)
      oscB.connect(filter)
      filter.connect(gain)
      gain.connect(this.sfx)
      oscA.start()
      oscB.start()

      this.engineOscA = oscA
      this.engineOscB = oscB
      this.engineFilter = filter
      this.engineGain = gain
    } catch {
      // AudioContext unavailable
    }
  }

  updateEngine(rpm: number, throttle: number, active: boolean, boost: boolean): void {
    if (!this.ctx || !this.engineOscA || !this.engineOscB || !this.engineFilter || !this.engineGain) return
    const t = this.ctx.currentTime
    if (!active || this.ctx.state !== 'running') {
      this.engineGain.gain.setTargetAtTime(0.0001, t, 0.09)
      return
    }
    const norm = Math.max(0, Math.min(1, (rpm - 900) / 7600))
    const baseFreq = 56 + norm * 165 + (boost ? 32 : 0)
    this.engineOscA.frequency.setTargetAtTime(baseFreq, t, 0.04)
    this.engineOscB.frequency.setTargetAtTime(baseFreq * 1.98, t, 0.04)
    this.engineFilter.frequency.setTargetAtTime(280 + norm * 1550 + (boost ? 700 : 0), t, 0.05)
    const targetVol = 0.042 + throttle * 0.055 + norm * 0.032 + (boost ? 0.025 : 0)
    this.engineGain.gain.setTargetAtTime(targetVol, t, 0.05)
  }

  async load(url: string): Promise<AudioBuffer | null> {
    if (this.disposed || !this.ctx) return null
    const cached = this.buffers.get(url)
    if (cached) return cached
    let raw = this.rawBuffers.get(url)
    if (!raw) {
      const res = await fetch(url)
      if (!res.ok) return null
      raw = await res.arrayBuffer()
      this.rawBuffers.set(url, raw)
    }
    try {
      const buffer = await this.ctx.decodeAudioData(raw.slice(0))
      this.buffers.set(url, buffer)
      return buffer
    } catch {
      return null
    }
  }

  async preloadRaceAudio(): Promise<void> {
    if (this.disposed) return
    await Promise.allSettled(
      Object.values(RACE_AUDIO_URLS).map(async (url) => {
        if (this.rawBuffers.has(url) || this.buffers.has(url)) return
        const res = await fetch(url)
        if (!res.ok) return
        const data = await res.arrayBuffer()
        if (!this.disposed) this.rawBuffers.set(url, data)
      })
    )
    if (this.ctx && this.ctx.state === 'running') {
      this.decodePendingBuffers()
    }
  }

  private decodePendingBuffers(): void {
    if (this.disposed || !this.ctx || this.decodingStarted) return
    const pending = Object.values(RACE_AUDIO_URLS).filter(
      (url) => !this.buffers.has(url) && this.rawBuffers.has(url)
    )
    if (pending.length === 0) return
    this.decodingStarted = true
    void Promise.allSettled(pending.map((url) => this.load(url))).then(() => {
      this.decodingStarted = false
      if (this.musicOn && !this.musicSource && !this.disposed) {
        this.startLoopFromBuffer()
      }
    })
  }

  playBuffer(buffer: AudioBuffer, bus: 'music' | 'sfx' = 'sfx', loop = false): AudioBufferSourceNode | null {
    if (!this.ctx || !this.music || !this.sfx) return null
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    src.loop = loop
    src.connect(bus === 'music' ? this.music : this.sfx)
    src.start()
    return src
  }

  playEngineStart(): void {
    if (this.disposed || !this.ctx || this.ctx.state !== 'running') return
    const buf = this.buffers.get(RACE_AUDIO_URLS.engineStart)
    if (buf) this.playBuffer(buf, 'sfx', false)
    else this.play('dash')
  }

  playGearShift(): void {
    if (this.disposed || !this.ctx || this.ctx.state !== 'running') return
    const now = performance.now()
    if (now - this.lastGearShiftAt < 220) return
    this.lastGearShiftAt = now
    const buf = this.buffers.get(RACE_AUDIO_URLS.gearShift)
    if (buf) this.playBuffer(buf, 'sfx', false)
  }

  playCollision(): void {
    if (this.disposed || !this.ctx || this.ctx.state !== 'running') return
    const now = performance.now()
    if (now - this.lastCollisionAt < 280) return
    this.lastCollisionAt = now
    const buf = this.buffers.get(RACE_AUDIO_URLS.collision)
    if (buf) this.playBuffer(buf, 'sfx', false)
    else this.play('hurt')
  }

  setSkidding(active: boolean): void {
    if (this.disposed || active === this.skidActive) return
    this.skidActive = active
    if (active) {
      if (!this.ctx || !this.sfx || this.ctx.state !== 'running') return
      const buf = this.buffers.get(RACE_AUDIO_URLS.tireSkid)
      if (!buf) return
      const src = this.ctx.createBufferSource()
      src.buffer = buf
      src.loop = true
      const gain = this.ctx.createGain()
      gain.gain.value = 0.55
      src.connect(gain).connect(this.sfx)
      src.start()
      this.skidSource = src
    } else if (this.skidSource) {
      try {
        this.skidSource.stop()
      } catch {
        // Ignore already-stopped source.
      }
      this.skidSource.disconnect()
      this.skidSource = undefined
    }
  }

  play(name: Sfx): void {
    if (this.disposed || !this.ctx || !this.sfx || this.ctx.state !== 'running') return
    const t = this.ctx.currentTime
    const sfxBus = this.sfx
    const ctx = this.ctx
    const tone = (freq: number, end: number, dur: number, type: OscillatorType, vol: number, delay = 0) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = type
      o.frequency.setValueAtTime(freq, t + delay)
      o.frequency.exponentialRampToValueAtTime(Math.max(end, 20), t + delay + dur)
      g.gain.setValueAtTime(0.0001, t + delay)
      g.gain.exponentialRampToValueAtTime(vol, t + delay + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur)
      o.connect(g).connect(sfxBus)
      o.start(t + delay)
      o.stop(t + delay + dur + 0.05)
    }
    switch (name) {
      case 'pickup':
        tone(880, 1320, 0.12, 'triangle', 0.35)
        tone(1320, 1760, 0.16, 'sine', 0.25, 0.06)
        break
      case 'jump':
        tone(300, 620, 0.14, 'square', 0.12)
        break
      case 'land':
        tone(160, 70, 0.1, 'sine', 0.25)
        break
      case 'hurt':
        tone(220, 90, 0.28, 'sawtooth', 0.22)
        break
      case 'ui':
        tone(660, 700, 0.06, 'triangle', 0.18)
        break
      case 'dash':
        tone(500, 180, 0.18, 'sawtooth', 0.1)
        break
      case 'win':
        ;[523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.3, 'triangle', 0.25, i * 0.11))
        break
      case 'lose':
        ;[392, 330, 262].forEach((f, i) => tone(f, f * 0.98, 0.38, 'sine', 0.25, i * 0.16))
        break
    }
  }

  private startLoopFromBuffer(): boolean {
    const loopBuf = this.buffers.get(RACE_AUDIO_URLS.loop)
    if (!loopBuf || this.disposed || !this.ctx) return false
    window.clearTimeout(this.musicTimer)
    if (this.musicSource) {
      try {
        this.musicSource.stop()
      } catch {
        // Ignore already-stopped source.
      }
      this.musicSource.disconnect()
    }
    const src = this.playBuffer(loopBuf, 'music', true)
    if (!src) return false
    this.musicSource = src
    return true
  }

  startMusic(): void {
    if (this.musicOn || this.disposed || !this.ctx || !this.music) return
    this.musicOn = true
    this.decodePendingBuffers()
    if (this.startLoopFromBuffer()) return

    const ctx = this.ctx
    const musicBus = this.music
    const chords = [
      [220, 277.2, 329.6],
      [196, 246.9, 293.7],
      [174.6, 220, 261.6],
      [196, 261.6, 329.6],
    ]
    let bar = 0
    const schedule = () => {
      if (!this.musicOn || this.musicSource || this.disposed) return
      const t = ctx.currentTime + 0.05
      const chord = chords[bar % chords.length]
      for (const f of chord) {
        for (const detune of [-6, 6]) {
          const o = ctx.createOscillator()
          const g = ctx.createGain()
          o.type = 'sine'
          o.frequency.value = f / 2
          o.detune.value = detune
          g.gain.setValueAtTime(0.0001, t)
          g.gain.linearRampToValueAtTime(0.05, t + 1.2)
          g.gain.linearRampToValueAtTime(0.0001, t + 4.2)
          o.connect(g).connect(musicBus)
          o.start(t)
          o.stop(t + 4.4)
        }
      }
      bar += 1
      this.musicTimer = window.setTimeout(schedule, 3600)
    }
    schedule()
  }

  stopMusic(): void {
    this.musicOn = false
    window.clearTimeout(this.musicTimer)
    this.setSkidding(false)
    this.updateEngine(1000, 0, false, false)
    if (this.musicSource) {
      try {
        this.musicSource.stop()
      } catch {
        // Ignore already-stopped source.
      }
      this.musicSource.disconnect()
      this.musicSource = undefined
    }
  }

  dispose(): void {
    this.disposed = true
    this.stopMusic()
    try {
      this.engineOscA?.stop()
      this.engineOscB?.stop()
    } catch {
      // Ignore already-stopped oscillators.
    }
    if (this.ctx) void this.ctx.close().catch(() => undefined)
  }
}
