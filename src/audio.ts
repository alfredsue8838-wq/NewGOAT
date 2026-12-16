import { asset } from './assets'
import { save } from './state'

type Cue = 'click' | 'miss' | 'found' | 'card' | 'hint' | 'tick' | 'win' | 'timeout' | 'hello' | 'start'

class AudioDirector {
  private context?: AudioContext
  private master?: GainNode
  private bed?: GainNode
  private active?: AudioBufferSourceNode
  private wanted = 'home'
  private current = ''
  private loading = ''
  private ducked = false
  private cache = new Map<string, AudioBuffer>()

  // Called directly from a real gesture, including when resuming on mobile Safari.
  unlock() {
    if (!save.sound || !window.AudioContext || document.hidden) return
    if (!this.context) {
      try {
        this.context = new AudioContext()
      } catch {
        // Some embedded webviews advertise Web Audio but disallow opening a device.
        return
      }
      this.master = this.context.createGain()
      this.master.connect(this.context.destination)
      this.bed = this.context.createGain()
      this.bed.connect(this.master)
    }
    if (this.context.state !== 'running') this.context.resume().catch(() => {})
    this.refresh()
    void this.load()
  }

  refresh() {
    const c = this.context
    if (!c) return
    this.master!.gain.setTargetAtTime(save.sound ? 0.8 : 0, c.currentTime, 0.015)
    this.bed!.gain.setTargetAtTime(this.ducked ? 0.098 : 0.32, c.currentTime, 0.12)
  }

  duck(value: boolean) {
    this.ducked = value
    this.refresh()
  }

  music(id: string) {
    this.wanted = id
    void this.load()
  }

  async load() {
    const c = this.context
    const id = this.wanted
    if (!save.sound || !c || this.current === id || this.loading === id) return
    this.loading = id
    try {
      let buffer = this.cache.get(id)
      if (!buffer) {
        const res = await fetch(asset(`sound/${id}.mp3`))
        if (!res.ok) return
        buffer = await c.decodeAudioData(await res.arrayBuffer())
        if (this.cache.size >= 2) this.cache.delete(this.cache.keys().next().value!)
        this.cache.set(id, buffer)
      }
      if (this.wanted !== id || this.current === id || !save.sound) return
      const now = c.currentTime
      this.active?.stop(now + 0.22)
      const src = c.createBufferSource()
      src.buffer = buffer
      src.loop = true
      src.connect(this.bed!)
      const volume = this.bed!.gain
      volume.cancelScheduledValues(now)
      volume.setValueAtTime(this.active ? volume.value : 0, now)
      volume.linearRampToValueAtTime(0, now + 0.22)
      volume.linearRampToValueAtTime(this.ducked ? 0.098 : 0.32, now + 0.63)
      src.start(now + 0.22)
      this.active = src
      this.current = id
    } catch {
      /* No audio device, or offline. Gameplay stays available. */
    } finally {
      if (id === this.loading) this.loading = ''
    }
  }

  visibility() {
    if (document.hidden) void this.context?.suspend().catch(() => {})
    else if (save.sound && this.context) this.unlock()
  }

  cue(name: Cue, step = 0) {
    const c = this.context
    if (!c || !save.sound || document.hidden) return
    const tone = (
      hz: number,
      offset: number,
      duration: number,
      vol: number,
      type: OscillatorType = 'sine',
      end = hz,
    ) => {
      const at = c.currentTime + offset
      const o = c.createOscillator()
      const amp = c.createGain()
      o.type = type
      o.frequency.setValueAtTime(hz, at)
      o.frequency.exponentialRampToValueAtTime(end, at + duration * 0.7)
      amp.gain.setValueAtTime(0, at)
      amp.gain.linearRampToValueAtTime(vol, at + 0.009)
      amp.gain.exponentialRampToValueAtTime(0.0001, at + duration)
      o.connect(amp).connect(this.master!)
      o.start(at)
      o.stop(at + duration + 0.02)
    }
    const chime = (freq: number, i: number) => {
      tone(freq, i, 0.6, 0.135)
      tone(freq * 2.005, i, 0.29, 0.043)
    }
    switch (name) {
      case 'click':
        tone(550, 0, 0.1, 0.105, 'sine', 770)
        break
      case 'miss':
        tone(198, 0, 0.13, 0.085, 'sine', 95)
        break
      case 'found': {
        const hz = [523, 587, 659, 784, 880][step - 1] ?? 523
        tone(260, 0, 0.17, 0.13, 'triangle', hz)
        chime(hz, 0.036)
        chime(hz * 1.5, 0.116)
        break
      }
      case 'tick':
        tone(880, 0, 0.13, 0.07, 'sine', 680)
        break
      case 'hint':
        chime(830, 0)
        chime(1244, 0.11)
        break
      case 'card':
        ;[587, 740, 880, 1175].forEach((n, i) => chime(n, i * 0.065))
        break
      case 'start':
        ;[392, 523, 784].forEach((n, i) => chime(n, i * 0.085))
        break
      case 'win':
        ;[523, 659, 784, 1046, 784, 1318, 1568].forEach((n, i) => chime(n, i * 0.103))
        break
      case 'timeout':
        ;[523, 440, 392, 294].forEach((n, i) => tone(n, i * 0.135, 0.54, 0.13, 'triangle'))
        break
      case 'hello':
        for (let i = 0; i < 5; i++) tone(580 - i * 29, i * 0.065, 0.12, 0.082, 'triangle', 420 - i * 22)
    }
  }
}
export const audio = new AudioDirector()
