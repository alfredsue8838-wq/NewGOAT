// All gameplay time is active search time, measured with a monotonic clock.
export const START_MS = 30_000
export const BONUS_MS = 10_000
export const GOATS = 5
export const CARDS = 3

export type Phase = 'ready' | 'search' | 'pause' | 'reading' | 'won' | 'lost'

export class Round {
  phase: Phase = 'ready'
  goats = new Set<number>()
  cards = new Set<number>()
  elapsed = 0
  hints = 0
  private since = 0

  get remaining() {
    return START_MS + this.cards.size * BONUS_MS - this.elapsed
  }
  get stars() {
    if (this.phase !== 'won') return 0
    return 1 + Number(this.cards.size === CARDS) + Number(!this.hints)
  }

  resume(now: number) {
    if (this.phase === 'search' || this.phase === 'won' || this.phase === 'lost') return
    this.since = now
    this.phase = 'search'
  }

  tick(now: number): boolean {
    if (this.phase !== 'search') return false
    this.elapsed += Math.min(this.remaining, Math.max(0, now - this.since))
    this.since = Math.max(now, this.since)
    if (this.remaining <= 0) {
      this.phase = 'lost'
      return false
    }
    return true
  }

  pause(now: number) {
    if (this.tick(now)) this.phase = 'pause'
  }

  tap(kind: 'goat' | 'card', id: number, now: number) {
    if (!this.tick(now) || !Number.isInteger(id) || id < 0) return false
    if (kind === 'card') {
      if (id >= CARDS || this.cards.has(id)) return false
      this.cards.add(id)
      this.phase = 'reading'
    } else {
      if (id >= GOATS || this.goats.has(id)) return false
      this.goats.add(id)
      if (this.goats.size === GOATS) this.phase = 'won'
    }
    return true
  }
}

export function formatTime(ms: number) {
  return (Math.ceil(ms / 100) / 10).toFixed(1) + 's'
}
export function timer(ms: number) {
  const time = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`
}
