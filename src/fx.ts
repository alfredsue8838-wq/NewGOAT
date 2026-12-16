import { HEIGHT, WIDTH } from './scenes'
import { desk, lotus, market, starTunnel, steam } from './festival'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const tau = Math.PI * 2
const colors = ['#ffd134', '#ff595e', '#fd8fd5', '#7bfaff', '#fef3ad']
const rand = Math.random
const noise = (i: number) => Math.abs(Math.sin(i * 172.173) * 12514.125) % 1

type Ctx = CanvasRenderingContext2D

function glow(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

function glitter(c: Ctx, x: number, y: number, r: number) {
  c.fillStyle = '#fff8bc'
  c.beginPath()
  c.moveTo(x, y - r)
  c.quadraticCurveTo(x, y, x + r * 0.75, y)
  c.quadraticCurveTo(x, y, x, y + r)
  c.quadraticCurveTo(x, y, x - r * 0.75, y)
  c.quadraticCurveTo(x, y, x, y - r)
  c.fill()
}

function bloom(c: Ctx, t: number, x: number, y: number, r: number, color: string) {
  if (t > 2.2) return
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = Math.max(0, 1 - t * 2.3)
  glow(c, x, y, r * 0.5, '#ffbc6a')
  const d = r * (1 - Math.exp(-t * 1.75))
  c.lineWidth = 1.4
  c.strokeStyle = color
  c.fillStyle = '#ffefa2'
  for (let i = 0; i < 70; i++) {
    const f = noise(i + 1)
    const dx = Math.cos(i * 2.4) * (0.52 + 0.5 * f),
      dy = Math.sin(i * 2.4) * (0.52 + 0.5 * f)
    const px = x + d * dx,
      py = y + d * dy + t * t * r * 0.12
    c.globalAlpha = Math.max(0, 1 - t / (1.3 + f)) * (0.7 + 0.3 * Math.cos(t * 20 + i))
    c.beginPath()
    c.moveTo(px, py)
    c.lineTo(px - dx * r * 0.13, py - dy * r * 0.13 - 3 * t)
    c.stroke()
    c.fillRect(px, py, 1.8, 1.8)
  }
  c.restore()
}

function sparks(c: Ctx, t: number, x: number, y: number, spread: number, n: number) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.strokeStyle = '#ffd159'
  c.lineWidth = 2
  for (let i = 1; i <= n; i++) {
    const k = (t * (0.7 + noise(i) * 0.35) + noise(i + 40)) % 1
    const vx = (noise(i + 68) - 0.5) * spread * 2,
      vy = -530 - noise(i + 2) * 185
    const px = x + k * vx,
      py = y + k * (vy + 630 * k)
    c.globalAlpha = 1 - k * k
    c.beginPath()
    c.moveTo(px, py)
    c.lineTo(px - vx * 0.012, py - (vy + 1260 * k) * 0.012)
    c.stroke()
  }
  c.restore()
}

function floatLights(c: Ctx, t: number, w: number, h: number) {
  for (let i = 1; i <= 12; i++) {
    const phase = (noise(i) + t * (0.015 + noise(i + 3) * 0.016)) % 1
    const x = noise(i + 7) * w + Math.cos(i + t * 0.6) * 15
    const y = (1 - phase) * h * 0.72
    const r = 3 + noise(i + 5) * 5
    c.save()
    c.globalAlpha = Math.min(0.96, Math.sin(phase * Math.PI) * 2)
    c.translate(x, y)
    c.rotate(Math.sin(i + t * 0.9) * 0.23)
    glow(c, 0, 0, r * 3.4, '#ff7146')
    const g = c.createLinearGradient(0, -r, 0, r)
    g.addColorStop(0, '#f64623')
    g.addColorStop(0.8, '#ffaf46')
    g.addColorStop(1, '#fff781')
    c.fillStyle = g
    c.beginPath()
    c.roundRect(-r * 0.8, -r, 1.6 * r, 2 * r, [r * 0.5, r * 0.5, r * 0.3, r * 0.3])
    c.fill()
    c.fillStyle = '#fffbc2'
    c.fillRect(-r * 0.5, r * 0.72, r, r * 0.3)
    c.restore()
  }
}

function danceLights(c: Ctx, t: number) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (const [i, x] of [272, 466, 602, 933, 1073, 1259].entries()) {
    const y = [12, 53, 65, 65, 53, 12][i]
    c.save()
    c.translate(x, y)
    c.rotate(0.4 * Math.sin(t * 1.15 + i * 1.6))
    const g = c.createLinearGradient(0, 0, 0, 535)
    g.addColorStop(0, i % 2 ? '#f68df095' : '#60deff94')
    g.addColorStop(1, 'transparent')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(-7, 0)
    c.lineTo(-84, 535)
    c.lineTo(84, 535)
    c.lineTo(7, 0)
    c.fill()
    c.restore()
  }
  c.restore()
}

function flakes(
  c: Ctx,
  t: number,
  w: number,
  h: number,
  type: 'petal' | 'snow' | 'foil' | 'dust',
  n: number,
) {
  for (let i = 1; i <= n; i++) {
    const speed = noise(i * 3)
    const a = i + t * (0.5 + speed * 0.8)
    const x = (noise(i) * w + Math.cos(a) * 35 + Math.sin(a * 0.5) * 21 + w) % w
    const y = ((noise(i + 18) * h + t * (20 + speed * 70)) % (h + 40)) - 20
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.globalAlpha = 0.48 + speed * 0.48
    if (type === 'petal') {
      c.scale(0.2 + Math.abs(Math.sin(a)), 1)
      c.fillStyle = i % 2 ? '#ff8faa' : '#ffd2d9'
      c.beginPath()
      c.ellipse(0, 0, 3 + 3 * speed, 6 + 5 * speed, 0.5, 0, tau)
      c.fill()
    } else if (type === 'foil') {
      c.fillStyle = colors[i % 5]
      c.fillRect(-3, -3, 7, 9 * Math.sin(2 * a))
    } else {
      c.fillStyle = type === 'snow' ? '#fff' : '#ffdf7a'
      c.beginPath()
      c.arc(0, 0, 1 + speed * (type === 'snow' ? 3 : 1.5), 0, tau)
      c.fill()
    }
    c.restore()
  }
}

const lights: Record<string, number[][]> = {
  dunhuang: [
    [208, 241],
    [365, 352],
    [282, 274],
    [707, 324],
    [871, 502],
    [1145, 943],
    [1305, 453],
    [68, 94],
    [586, 341],
  ],
  guangzhou: [
    [237, 152],
    [114, 100],
    [1223, 466],
    [949, 326],
    [863, 316],
  ],
  nanchang: [
    [103, 498],
    [265, 480],
    [352, 449],
    [297, 412],
    [1308, 638],
    [1452, 766],
    [540, 578],
    [1488, 124],
    [296, 825],
  ],
  taiyuan: [
    [130, 86],
    [353, 105],
    [258, 176],
    [684, 177],
    [916, 206],
    [245, 310],
    [1329, 314],
  ],
  supernight: [
    [83, 53],
    [165, 117],
    [242, 91],
    [1292, 87],
    [1373, 124],
    [1451, 57],
    [992, 771],
    [608, 778],
  ],
}

function render(c: Ctx, t: number, w: number, h: number, id: string) {
  c.clearRect(0, 0, w, h)
  if (id === 'home') {
    const r = Math.min(w, h)
    bloom(c, (t + 1.4) % 6, w * 0.24, h * 0.29, r * 0.14, '#ffa968')
    bloom(c, (t + 4.8) % 7, w * 0.78, h * 0.2, r * 0.17, '#fe758c')
    floatLights(c, t, w, h)
    flakes(c, t, w, h, 'petal', Math.ceil(w / 75))
    for (let i = 1; i < 65; i++) {
      const s = Math.sin(i * 55 + t * 2.4)
      if (s > 0.66) glitter(c, noise(i) * w, noise(i + 7) * h * 0.65, (s - 0.66) * 21)
    }
    return
  }
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (const [i, [x, y]] of lights[id].entries()) {
    c.globalAlpha = 0.24 + 0.2 * Math.sin(t * 2.7 + i)
    glow(c, x, y, 60, '#ffab45')
  }
  c.restore()
  if (id === 'dunhuang') {
    starTunnel(c, t)
    sparks(c, t, 1377, 183, 327, 160)
    flakes(c, t, w, h, 'dust', 48)
  } else if (id === 'guangzhou') {
    market(c, t)
    flakes(c, t, w, h, 'petal', 54)
  } else if (id === 'nanchang') {
    lotus(c, t)
    bloom(c, t % 5, 592, 78, 122, '#ffdb7a')
    bloom(c, (t + 2) % 5, 1280, 73, 108, '#fc84cc')
    for (let i = 1; i < 70; i++) {
      c.fillStyle = 'rgba(255,234,180,' + (0.38 + 0.32 * Math.sin(i + t * 4)) + ')'
      const x = noise(i) * 325
      if (x > 260 || i % 2) c.fillRect(x, 455 + noise(i + 3) * 58, 6 + noise(i * 2) * 13, 2)
    }
    flakes(c, t, w, h, 'petal', 15)
  } else if (id === 'taiyuan') {
    steam(c, t)
    flakes(c, t, w, h, 'snow', 125)
    for (let i = 0; i < 15; i++) {
      const f = (t * 0.47 + i * 0.15) % 1
      glow(
        c,
        (i % 2 ? 1274 : 827) + Math.sin(t * 2 + i) * 12,
        (i % 2 ? 860 : 930) - f * 90,
        10 + f * 24,
        `rgba(255,248,239,${(1 - f) * 0.46})`,
      )
    }
  } else {
    desk(c, t)
    danceLights(c, t)
    sparks(c, t, 316, 400, 55, 45)
    sparks(c, t, 1204, 400, 55, 45)
    flakes(c, t, w, h, 'foil', 54)
  }
}

let frame = 0
export function animate(id: string, canvas: HTMLCanvasElement) {
  cancelAnimationFrame(frame)
  const c = canvas.getContext('2d')!
  const page = document.getElementById('page')!
  if (reduced.matches) return
  let prev = 0
  function tick(now: number) {
    if (!canvas.isConnected) return
    frame = requestAnimationFrame(tick)
    if (now - prev < 1000 / 31) return
    if (page.inert && prev > 0) return
    prev = now
    const w = id === 'home' ? canvas.clientWidth : WIDTH
    const h = id === 'home' ? canvas.clientHeight : HEIGHT
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w
      canvas.height = h
    }
    render(c, now / 1000, w, h, id)
  }
  frame = requestAnimationFrame(tick)
}

let confetti = 0
export function clearBurst() {
  if (!confetti) return
  cancelAnimationFrame(confetti)
  confetti = 0
  const canvas = document.querySelector<HTMLCanvasElement>('#celebrate')!
  canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height)
}

export function burst(x: number, y: number, win = false) {
  if (reduced.matches) return
  const canvas = document.querySelector<HTMLCanvasElement>('#celebrate')!
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
    canvas.width = innerWidth
    canvas.height = innerHeight
  }
  const c = canvas.getContext('2d')!
  const start = performance.now()
  const points = Array.from({ length: win ? 128 : 22 }, (_, i) => {
    const a = rand() * tau
    const v = 48 + rand() * 170
    return {
      x: win ? rand() * innerWidth : x,
      y: win ? -rand() * innerHeight * 0.65 : y,
      dx: win ? (rand() - 0.5) * 190 : Math.cos(a) * v,
      dy: win ? rand() * 300 + 160 : Math.sin(a) * v - 95,
      r: 3 + rand() * 5,
      color: colors[i % 5],
    }
  })
  function step(now: number) {
    const t = (now - start) / 1000
    c.clearRect(0, 0, canvas.width, canvas.height)
    if (t > (win ? 2.6 : 0.68)) {
      confetti = 0
      return
    }
    for (const p of points) {
      c.save()
      c.globalAlpha = Math.max(0, Math.min(1, win ? 2.6 - t : 1 - t * 1.5))
      c.translate(p.x + p.dx * t, p.y + p.dy * t + 210 * t * t)
      if (!win) glitter(c, 0, 0, p.r * 1.45)
      else {
        c.rotate(p.dy + t * 7)
        c.fillStyle = p.color
        c.fillRect(0, 0, 1.35 * p.r, p.r * Math.sin(p.x + t * 8))
      }
      c.restore()
    }
    confetti = requestAnimationFrame(step)
  }
  cancelAnimationFrame(confetti)
  confetti = requestAnimationFrame(step)
}
