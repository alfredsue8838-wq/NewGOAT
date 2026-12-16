// Small foreground props, drawn in the same world coordinates as the painting.
type Ctx = CanvasRenderingContext2D
const tau = 2 * Math.PI

function wheel(c: Ctx, x: number, y: number, r: number, t: number, colors: string[]) {
  c.save()
  c.translate(x, y)
  c.rotate(0.85 * t + 0.47 * Math.sin(t * 1.5) + 0.2 * Math.cos(t))
  c.scale(r, r)
  c.lineWidth = 1.1 / r
  c.lineJoin = 'round'
  for (const paint of colors) {
    c.fillStyle = paint
    c.strokeStyle = '#ac4c42'
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(-0.05, -0.89, 0.68, -0.84)
    c.bezierCurveTo(0.32, -0.62, 0.93, -0.18, 0, 0)
    c.fill()
    c.stroke()
    c.fillStyle = '#ffeca6ae'
    c.strokeStyle = '#fff0ca'
    c.beginPath()
    c.moveTo(0.675, -0.84)
    c.quadraticCurveTo(0.19, -0.71, 0, 0)
    c.quadraticCurveTo(-0.1, -0.88, 0.675, -0.84)
    c.fill()
    c.stroke()
    c.rotate(tau / colors.length)
  }
  c.beginPath()
  c.arc(0, 0, 0.19, 0, tau)
  c.fillStyle = '#ffd73b'
  c.fill()
  c.strokeStyle = '#953621'
  c.stroke()
  c.fillStyle = '#fff'
  c.fillRect(-0.075, -0.115, 0.1, 0.08)
  c.restore()
}

function butterfly(c: Ctx, t: number, x: number, y: number, scale: number) {
  const a = Math.sin(t * 1.06)
  c.save()
  c.translate(x + 83 * a, y + Math.cos(t * 2.12) * 34 + Math.cos(t * 6) * 4)
  c.rotate(0.6 * Math.sin(t * 2.12) + 0.6)
  c.scale(scale, scale)
  c.fillStyle = '#52183b'
  c.fillRect(-1, -7, 2, 13)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side * (0.15 + 0.85 * Math.abs(Math.cos(t * 14))), 1)
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(6, -19, 23, -13, 10, 0)
    c.bezierCurveTo(22, 9, 3, 15, 0, 3)
    c.fillStyle = '#fff791'
    c.strokeStyle = '#b95025'
    c.lineWidth = 1.6
    c.fill()
    c.stroke()
    c.beginPath()
    c.ellipse(8, -6, 3, 2, -Math.PI / 4, 0, tau)
    c.fillStyle = '#ff950c'
    c.fill()
    c.restore()
  }
  c.restore()
}

export function market(c: Ctx, t: number) {
  const multi = ['#ef2840', '#ffb408', '#ed4387', '#4ac9cc', '#9690fb', '#ffc632']
  wheel(c, 136, 927, 66, t, multi)
  wheel(c, 1027, 774, 33, t + 1.5, multi)
  wheel(c, 284, 705, 30, t * 1.27, ['#ff62bc', '#fff3cd', '#e20943', '#fff1d2', '#fc2d84'])
  butterfly(c, t, 1217, 510, 1)
  butterfly(c, t + 1.34, 644, 825, 0.81)
}

export function lotus(c: Ctx, t: number) {
  for (let i = 0; i < 3; i++) {
    const x = 10 + ((i * 158 + t * 8) % 444)
    const y = 465 + 20 * Math.sin(x / 119 + i * 3.3) + 2 * Math.sin(t * 2.7 + i)
    if (x > 386 || (x > 144 && x < 286)) continue
    c.save()
    c.globalAlpha = Math.min(1, (386 - x) / 32, Math.max(0, Math.abs(215 - x) - 71) / 22)
    c.translate(x, y)
    c.scale(0.66, 0.66)
    c.fillStyle = '#fff498b0'
    for (let j = 0; j < 5; j++) c.fillRect(6 * Math.sin(t * 3 + j) - 12, j * 7 + 9, 26 - j * 4, 2)
    c.rotate(0.08 * Math.cos(t * 1.8 + i))
    c.fillStyle = '#98b45f'
    c.beginPath()
    c.ellipse(0, 2, 34, 6, 0, 0, tau)
    c.fill()
    for (const v of [-1, 1, 0]) {
      c.save()
      c.rotate(v * 1.01)
      const g = c.createLinearGradient(0, 2, 0, -31)
      g.addColorStop(0, '#ffc94c')
      g.addColorStop(0.45, '#fffade')
      g.addColorStop(1, '#ff4c97')
      c.beginPath()
      c.moveTo(0, 1)
      c.quadraticCurveTo(-21, -6, 0, -31)
      c.quadraticCurveTo(21, -6, 0, 1)
      c.fillStyle = g
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = '#ff729f'
      c.stroke()
      c.restore()
    }
    c.restore()
  }
}

export function starTunnel(c: Ctx, t: number) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  const points = [
    [214, 235],
    [281, 273],
    [325, 311],
    [363, 356],
    [295, 351],
    [265, 316],
    [241, 301],
    [207, 294],
    [158, 272],
  ]
  for (const [i, [x, y]] of points.entries()) {
    const phase = (t * 1.2 - i * 0.1 + 1) % 2.6
    if (phase > 0.75) continue
    const k = Math.sin((phase / 0.75) * Math.PI)
    c.globalAlpha = 0.65 * k
    c.fillStyle = '#ffd568'
    c.beginPath()
    for (let n = 0; n < 10; n++) {
      const angle = (n * tau) / 10
      const radius = (n % 2 ? 9 : 23) * (0.66 + k * 0.35)
      c.lineTo(x + radius * Math.sin(angle), y - radius * Math.cos(angle))
    }
    c.closePath()
    c.fill()
  }
  c.restore()
}

export function steam(c: Ctx, t: number) {
  for (const [x, y] of [
    [1275, 860],
    [827, 915],
    [1371, 792],
    [1436, 788],
  ]) {
    c.save()
    c.lineCap = 'round'
    for (let n = 0; n < 3; n++) {
      const a = t * 2.5 + n * 2
      c.beginPath()
      for (let j = 0; j <= 36; j++) {
        const d = j * 2
        c.lineTo(x + Math.cos(a - d / 13) * (4 + j * 0.21) + 6 * n - 9, y - d)
      }
      const g = c.createLinearGradient(x, y, x, y - 73)
      g.addColorStop(0, '#fffeef16')
      g.addColorStop(0.35, '#fff4d970')
      g.addColorStop(1, '#fff4d900')
      c.strokeStyle = g
      c.lineWidth = 4 + n * 2
      c.stroke()
    }
    c.restore()
  }
}

export function desk(c: Ctx, t: number) {
  c.save()
  c.translate(1144, 913)
  c.rotate(-0.14)
  c.transform(1, 0, 0.8, 1, 0, 0)
  const pad = ['#ffd942', '#ff4888', '#6b9cff', '#52f6ff']
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 3; j++) {
      c.fillStyle = Math.cos(t * 8 + j + i * 0.8) > 0.3 ? pad[(i + j) % 4] : '#2e1f54'
      c.fillRect(i * 11 - 25, j * 7, 9, 5)
    }
  }
  c.restore()
}
