import { asset } from './assets'
import { scenes, art } from './scenes'
import { t, loc, save, collected } from './state'
import { formatTime } from './game'
import { link, challengeCode } from './challenge'
import type { Search } from './search'
import { icon, primary } from './ui'

const offline = location.protocol === 'file:'

export function sharingPanel(code: string) {
  return `<div class="sharing">
    <div class="print"><span>${t('Making your poster…', '正在制作海报…')}</span></div>
    <div class="share-buttons">${code ? `<p class="code-line">${code}</p>` : ''}
    ${primary('native', t('Share', '分享'), 'Share2')}
    <div class="minor">
      <button data-act="copy">${icon('Link')}${offline ? (code ? t('Copy code', '复制挑战码') : t('Copy text', '复制文字')) : t('Copy link', '复制链接')}</button>
      <button data-act="download">${icon('Download')}${t('Save image', '保存海报')}</button>
    </div></div></div>`
}

async function load(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

export function challengeText(game: Search, tour: boolean) {
  const { index, seed, round: r } = game
  const win = r.goats.size === 5
  const place = loc(scenes[index].place)
  const title = document.title
  const msg = tour
    ? t(
        'I found all 25 goats! Can you clear the Lunar New Year tour?',
        '我找齐了 25 只小羊！你能完成新春之旅吗？',
      )
    : win
      ? t(
          `I found all 5 goats in ${place} in ${formatTime(r.elapsed)}. Can you beat my time?`,
          `我用 ${formatTime(r.elapsed)} 在${place}找到了全部 5 只小羊！你能比我更快吗？`,
        )
      : t(
          `I spotted ${r.goats.size}/5 hidden goats in ${place}. Can you find them all?`,
          `我在${place}找到了 ${r.goats.size}/5 只小羊。你能找齐吗？`,
        )
  const task = { index, seed, goal: win ? r.elapsed : 0 }
  const code = tour ? '' : challengeCode(task)
  const url = offline ? '' : link(location.href, tour ? undefined : task)
  return { title, text: msg + (code ? ' ' + code : ''), url, code }
}

export async function poster(game: Search, tour: boolean, url: string) {
  const { round: r, index } = game
  const scene = scenes[index]
  const [bg, logo, goat, atlas] = await Promise.all([
    load(tour ? asset('art/festival.webp') : art(scene)),
    load(asset(`art/title-${save.lang}.webp`)),
    load(asset('art/scout.webp')),
    load(asset('art/items.webp')),
    document.fonts.ready,
  ])
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')!
  canvas.width = 1080
  canvas.height = 1440
  const line = (label: string, x: number, y: number, size: number, color = '#591b27', limit = 960) => {
    c.fillStyle = color
    c.textAlign = 'center'
    c.font = `${save.lang === 'zh' ? '900' : ''} ${size}px 'Lilita One',sans-serif`
    c.fillText(label, x, y, limit)
  }
  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    color: string,
    stroke?: string,
    sw = 4,
  ) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, radius)
    c.fill()
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = sw
      c.stroke()
    }
  }
  const sticker = (column: number, row: number, x: number, y: number, size: number) =>
    c.drawImage(atlas, 256 * column, 256 * row, 256, 256, x - size / 2, y - size / 2, size, size)
  c.fillStyle = '#861027'
  c.fillRect(0, 0, 1080, 1440)
  c.drawImage(bg, 0, 0, 1080, tour ? 780 : 720)
  const fade = c.createLinearGradient(0, 0, 0, 760)
  fade.addColorStop(0, '#230631a1')
  fade.addColorStop(0.56, '#27043305')
  fade.addColorStop(0.68, '#7a063624')
  fade.addColorStop(1, '#861027')
  c.fillStyle = fade
  c.fillRect(0, 0, 1080, 786)
  rect(42, 641, 996, 750, 54, '#fff3d6', '#ffcf68', 9)
  c.save()
  c.shadowColor = '#47122a80'
  c.shadowBlur = 16
  c.shadowOffsetY = 13
  c.drawImage(logo, 193, 50, 694, 355)
  c.drawImage(goat, 294, 383, 492, 328)
  c.restore()
  rect(152, 638, 776, 123, 62, '#cf2027', '#ffce64', 9)
  line(tour ? t('Festival champion', '新春寻羊达人') : loc(scene.place), 540, 728, 78, '#fff5ce', 706)
  line(
    tour ? t('All five scenes complete', '五场庆典全部通关') : loc(scene.title),
    540,
    834,
    51,
    '#b32738',
    832,
  )
  const score = [
    [tour ? '25/25' : r.goats.size + '/5', t('Goats', '小羊')],
    [tour ? collected() + '/15' : r.cards.size + '/3', t('Cards', '文化卡')],
    [
      tour ? save.records.reduce((n, a) => n + a.stars, 0) + '/15' : formatTime(r.elapsed),
      tour ? t('Stars', '星星') : t('Time', '用时'),
    ],
  ]
  for (const [i, [value, label]] of score.entries()) {
    const x = 254 + i * 286
    rect(x - 132, 878, 264, 208, 33, '#ffe6ac')
    line(value, x, 1026, 68)
    line(label, x, 1066, 31, '#af4a23')
    if (i === 0) c.drawImage(goat, x - 65, 854, 130, 87)
    else sticker(i === 1 ? 0 : tour ? 2 : 1, 1, x, 899, 92)
  }
  const qr =
    url &&
    (await import('qrcode')
      .then((m) =>
        m.default.toCanvas(url, {
          margin: 1,
          width: 212,
          color: { dark: '#4e1830ff', light: '#fff3d6ff' },
          errorCorrectionLevel: 'M',
        }),
      )
      .catch(() => null))
  const cx = qr ? 425 : 540
  const invite = tour ? t('Your turn!', '该你上场啦！') : t('Can you find all 5?', '你能找齐五只吗？')
  line(invite, cx, 1228, 61, '#b62132', 633)
  const code = challengeCode({ index, seed: game.seed, goal: r.phase === 'won' ? r.elapsed : 0 })
  line(tour ? t('Explore the whole festival', '一起来逛新春庆典') : code, cx, 1298, 45, '#5a2333', 622)
  if (!tour) line(t('Enter the code in Scenes', '去「场景」输入挑战码'), cx, 1342, 28, '#99472c', 622)
  if (qr) c.drawImage(qr, 769, 1135)
  rect(17, 17, 1046, 1406, 49, 'transparent', '#ffe28d', 6)
  return await new Promise<File>((ok, bad) =>
    canvas.toBlob((b) => (b ? ok(new File([b], 'hidden-goat.png', { type: 'image/png' })) : bad())),
  )
}

export function download(url: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = 'hidden-goat.png'
  a.click()
}

export async function copyLink(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    return true
  } catch {
    const box = document.createElement('textarea')
    box.value = url
    box.style.position = 'absolute'
    box.style.opacity = '0'
    document.body.appendChild(box)
    box.select()
    let done = false
    try {
      done = document.execCommand('copy')
    } finally {
      box.remove()
    }
    return done
  }
}
