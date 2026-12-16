import { WIDTH, HEIGHT } from './scenes'

export const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))

export class Camera {
  w = 1
  h = 1
  zoom = 1
  min = 1
  base = 1
  max = 3
  x = 0
  y = 0
  get centerX() {
    return (this.w / 2 - this.x) / this.zoom
  }
  get centerY() {
    return (this.h / 2 - this.y) / this.zoom
  }

  resize(w: number, h: number, reset = false) {
    const cx = reset ? WIDTH / 2 : this.centerX
    const cy = reset ? HEIGHT / 2 : this.centerY
    const relative = reset ? 1 : this.zoom / this.base
    this.w = w
    this.h = h
    this.min = Math.min(w / WIDTH, h / HEIGHT)
    // Tall phones open on a life-size detail. The minus button always allows an overview.
    this.base = w / h < 1.48 ? h / HEIGHT : this.min
    this.max = Math.max(1.3, this.base * 2.8)
    this.focus(cx, cy, this.base * relative)
  }

  pan(x: number, y: number) {
    const dx = this.w - WIDTH * this.zoom
    const dy = this.h - HEIGHT * this.zoom
    this.x = dx < 0 ? clamp(x, dx, 0) : dx / 2
    this.y = dy < 0 ? clamp(y, dy, 0) : dy / 2
  }

  focus(cx: number, cy: number, zoom: number, targetX = this.w / 2, targetY = this.h / 2) {
    this.zoom = clamp(zoom, this.min, this.max)
    this.pan(targetX - cx * this.zoom, targetY - cy * this.zoom)
  }
  world(x: number, y: number) {
    return { x: (x - this.x) / this.zoom, y: (y - this.y) / this.zoom }
  }
}

type Point = { x: number; y: number }
type Tap = (x: number, y: number) => void
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

export class Viewport {
  camera = new Camera()
  private view: HTMLElement
  private world: HTMLElement
  private slider: HTMLInputElement
  private obs: ResizeObserver
  private fingers = new Map<number, Point>()
  private motion = 0
  private dragged = false
  private first: Point = { x: 0, y: 0 }
  private velocity: Point = { x: 0, y: 0 }
  private last = 0
  private zoomValue = 0
  private enabled = false
  private signal = new AbortController()

  constructor(root: HTMLElement, tap: Tap) {
    const view = (this.view = root.querySelector('.viewport')!)
    this.world = root.querySelector('.world')!
    this.slider = root.querySelector('.slider')!
    this.resize(true)
    this.obs = new ResizeObserver(() => this.resize(false))
    this.obs.observe(view)
    const pos = (e: MouseEvent) => {
      const r = view.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    view.onpointerdown = (e) => {
      if (!this.enabled || e.button !== 0 || this.fingers.size >= 2) return
      e.preventDefault()
      this.stop()
      view.setPointerCapture(e.pointerId)
      view.classList.add('grabbing')
      this.fingers.set(e.pointerId, pos(e))
      this.dragged = this.fingers.size > 1
      this.first = pos(e)
      this.last = performance.now()
      this.velocity = { x: 0, y: 0 }
    }
    const c = this.camera
    view.onpointermove = (e) => {
      const old = this.fingers.get(e.pointerId)
      if (!old || !this.enabled) return
      const p = pos(e)
      if (!this.dragged && distance(p, this.first) < 6) return
      this.dragged = true
      this.fingers.set(e.pointerId, p)
      const time = performance.now()
      if (this.fingers.size === 2) {
        const other = [...this.fingers.values()].find((o) => o !== p)!
        const from = midpoint(old, other),
          to = midpoint(p, other)
        const dest = c.world(from.x, from.y)
        c.focus(
          dest.x,
          dest.y,
          (c.zoom * distance(p, other)) / Math.max(1, distance(old, other)),
          to.x,
          to.y,
        )
        this.velocity = { x: 0, y: 0 }
      } else {
        const dt = Math.max(8, time - this.last)
        const dx = p.x - old.x,
          dy = p.y - old.y
        this.velocity.x = this.velocity.x * 0.25 + (dx / dt) * 0.75
        this.velocity.y = this.velocity.y * 0.25 + (dy / dt) * 0.75
        c.pan(c.x + dx, c.y + dy)
      }
      this.last = time
      this.draw()
    }
    view.onlostpointercapture = view.onpointercancel = (e) => {
      if (this.fingers.delete(e.pointerId)) this.dragged = true
      if (!this.fingers.size) view.classList.remove('grabbing')
    }
    view.onpointerup = (e) => {
      if (!this.fingers.delete(e.pointerId) || this.fingers.size) return
      view.classList.remove('grabbing')
      const p = pos(e)
      if (!this.dragged && distance(this.first, p) < 9) tap(p.x, p.y)
      else if (performance.now() - this.last < 80) this.glide()
    }
    // The pointer handler already consumes each tap. A synthetic click can otherwise
    // land on the close or resume button of the card that just replaced the scene.
    view.addEventListener(
      'touchend',
      (e) => {
        if (e.cancelable) e.preventDefault()
      },
      { passive: false, signal: this.signal.signal },
    )
    view.addEventListener(
      'wheel',
      (e) => {
        if (!this.enabled) return
        e.preventDefault()
        this.stop()
        const p = pos(e),
          dest = c.world(p.x, p.y)
        c.focus(dest.x, dest.y, c.zoom * Math.exp(-clamp(e.deltaY, -150, 150) * 0.002), p.x, p.y)
        this.draw()
      },
      { passive: false },
    )
    this.slider.oninput = () => {
      this.stop()
      c.pan((-Number(this.slider.value) * (c.zoom * WIDTH - c.w)) / 1000, c.y)
      this.draw()
    }
    window.addEventListener(
      'keydown',
      (e) => {
        if (!this.enabled || e.target === this.slider || e.ctrlKey || e.metaKey || e.altKey) return
        const move = e.shiftKey ? 65 : 20
        if (e.key === '+' || e.key === '=') this.zoom(1)
        else if (e.key === '-') this.zoom(-1)
        else if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          view.focus()
          this.stop()
          this.cursorX = clamp(
            this.cursorX + (e.key === 'ArrowLeft' ? -move : e.key === 'ArrowRight' ? move : 0),
            0,
            WIDTH,
          )
          this.cursorY = clamp(
            this.cursorY + (e.key === 'ArrowUp' ? -move : e.key === 'ArrowDown' ? move : 0),
            0,
            HEIGHT,
          )
          const k = view.querySelector<HTMLElement>('.cursor')!
          k.style.left = this.cursorX + 'px'
          k.style.top = this.cursorY + 'px'
          const x = c.x + this.cursorX * c.zoom,
            y = c.y + this.cursorY * c.zoom
          c.pan(c.x + clamp(x, 36, c.w - 36) - x, c.y + clamp(y, 36, c.h - 36) - y)
          this.draw()
        } else if ((e.key === 'Enter' || e.key === ' ') && e.target === view) {
          e.preventDefault()
          tap(c.x + this.cursorX * c.zoom, c.y + this.cursorY * c.zoom)
        }
      },
      { signal: this.signal.signal },
    )
    view.onfocus = () => {
      this.cursorX = c.centerX
      this.cursorY = c.centerY
      const k = view.querySelector<HTMLElement>('.cursor')!
      k.style.left = this.cursorX + 'px'
      k.style.top = this.cursorY + 'px'
    }
  }
  private cursorX = WIDTH / 2
  private cursorY = HEIGHT / 2
  private resize(reset: boolean) {
    this.stop()
    this.camera.resize(Math.max(1, this.view.clientWidth), Math.max(1, this.view.clientHeight), reset)
    this.draw()
  }
  private draw() {
    const { x, y, w, zoom, min, max } = this.camera
    this.world.style.transform = `translate3d(${x}px,${y}px,0) scale(${zoom})`
    if (this.zoomValue !== zoom) {
      this.world.style.setProperty('--inverse', String(1 / zoom))
      this.zoomValue = zoom
      document.querySelector<HTMLButtonElement>('[data-act=minus]')!.disabled = zoom < min + 0.001
      document.querySelector<HTMLButtonElement>('[data-act=plus]')!.disabled = zoom > max - 0.001
    }
    const range = zoom * WIDTH - w
    this.slider.parentElement!.classList.toggle('inactive', range < 1)
    this.slider.disabled = range < 1
    this.slider.value = range < 1 ? '500' : String((-x * 1000) / range)
    this.slider.style.setProperty('--thumb', Math.min(100, (100 * w) / (WIDTH * zoom)) + '%')
  }

  private stop() {
    cancelAnimationFrame(this.motion)
  }
  private glide() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = this.camera
    const { x, y } = c,
      start = performance.now()
    const step = (time: number) => {
      const t = Math.max(0, time - start)
      const k = 120 * (1 - Math.exp(-t / 120))
      c.pan(x + clamp(this.velocity.x, -2, 2) * k, y + clamp(this.velocity.y, -2, 2) * k)
      this.draw()
      if (t < 550) this.motion = requestAnimationFrame(step)
    }
    this.motion = requestAnimationFrame(step)
  }

  zoom(dir: number) {
    const c = this.camera
    this.fly(c.centerX, c.centerY, c.zoom * (dir > 0 ? 1.44 : 1 / 1.44))
  }
  fly(x: number, y: number, z: number) {
    this.stop()
    const c = this.camera
    const px = c.centerX,
      py = c.centerY,
      pz = c.zoom
    const start = performance.now()
    const fast = matchMedia('(prefers-reduced-motion: reduce)').matches
    const step = (time: number) => {
      const p = fast ? 1 : 1 - (1 - clamp((time - start) / 330, 0, 1)) ** 3
      c.focus(px + (x - px) * p, py + (y - py) * p, pz + (z - pz) * p)
      this.draw()
      if (p < 1) this.motion = requestAnimationFrame(step)
    }
    this.motion = requestAnimationFrame(step)
  }
  setActive(active: boolean) {
    this.enabled = active
    if (!active) {
      this.fingers.clear()
      this.stop()
      this.view.classList.remove('grabbing')
    }
  }
  destroy() {
    this.setActive(false)
    this.signal.abort()
    this.obs.disconnect()
  }
}
