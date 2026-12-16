import { art, scenes, chooseSpots, type Spot } from './scenes'
import { t, loc, save, persist } from './state'
import { Round, CARDS, GOATS, START_MS, BONUS_MS, timer } from './game'
import { Viewport } from './camera'
import { animate, burst } from './fx'
import { kid, circle, icon, item, soundButton } from './ui'
import { audio } from './audio'

const $ = (sel: string) => document.querySelector<HTMLElement>(sel)!
const lastLayout = new Map<number, number>()
const center = ([x, y, w, , d = 0.78]: Spot) => ({ x, y: y - (d - 0.4) * w })

function layout(sceneIndex: number, forced?: number) {
  // Five independent pairs keep a little of the flock in every part of the picture.
  const last = lastLayout.get(sceneIndex)
  const seed =
    forced ??
    (last === undefined ? Math.floor(Math.random() * 32) : last ^ (1 + Math.floor(Math.random() * 31)))
  lastLayout.set(sceneIndex, seed)
  return seed
}

export function drawKid([x, y, w, tilt, d = 0.78]: Spot, index: number) {
  return `<div class="target" data-number="${index}" style="left:${x - w / 2}px;top:${y - d * w}px;width:${w}px;height:${w * d}px;transform:rotate(${tilt}deg);--delay:-${index * 1.43}s">
    ${kid(index)}
  </div>`
}

export const shine = `<svg class="shine" viewBox="-24 -24 48 48" aria-hidden="true">
  <path d="M0-22Q3-4 18 0Q3 4 0 22Q-3 4-18 0Q-3-4 0-22Z" fill="#fff891" stroke="#9e3620" stroke-width="5" stroke-linejoin="round"/>
  <path d="M0-22Q3-4 18 0Q3 4 0 22Q-3 4-18 0Q-3-4 0-22Z" fill="#fff" stroke="#ffbe17" stroke-width="2"/>
  <path d="M14-23L16-17L21-15L16-13L14-7L12-13L7-15L12-17Z" fill="#fff995" stroke="#ff9c25"/>
</svg>`

export class Search {
  index: number
  seed: number
  challenge?: number
  round = new Round()
  spots: Spot[]
  view: Viewport
  newBest = false
  completedTour = false
  private frame = 0
  private timeout = 0
  private due = 0
  private hintId = -1
  private seconds = 31
  private onRead: (i: number) => void
  private onEnd: () => void

  constructor(
    index: number,
    onRead: (i: number) => void,
    onEnd: () => void,
    seed?: number,
    challenge?: number,
  ) {
    this.index = index
    this.onRead = onRead
    this.onEnd = onEnd
    const scene = scenes[index]
    this.seed = layout(index, seed)
    this.challenge = challenge
    this.spots = chooseSpots(scenes[index], this.seed)
    const page = $('#page')
    page.innerHTML = `<div class="search">
      <header class="controls">
        ${circle('pause', t('Pause', '暂停'), icon('Pause'))}
        ${soundButton()}
      </header>
      <div class="scene-name">
        <h2>${loc(scene.place)}</h2>
        <p>${loc(scene.title)}</p>
      </div>
      <div class="stats">
        <div class="stat goat-stat display">${kid()}<span id="goats">0</span><small>/${GOATS}</small></div>
        <div class="time display">${item('clock')}<span id="time">0:30</span><div class="meter"><b></b></div></div>
        <div class="stat card-stat display">${item('cards')}<span id="cards">0</span><small>/${CARDS}</small></div>
      </div>
      <div class="board">
        <div class="viewport" tabindex="0" role="application" aria-label="${t('Find the five goats. Move with arrow keys and press Enter to search.', '找出五只小羊。方向键移动，回车键选择。')}">
          <div class="world" aria-hidden="true">
            <img src="${art(scene)}" alt="" class="panorama"/>
            <canvas class="weather" width="1536" height="1024"></canvas>
            ${this.spots.map(drawKid).join('')}
            ${scene.cards.map(({ area: [x, y] }, i) => `<div class="sparkle" style="left:${x}px;top:${y}px;--delay:-${i * 0.63}s">${shine}</div>`).join('')}
            <div class="cursor"></div>
          </div>
        </div>
        <div class="track">
          ${icon('ChevronLeft')}
          <input type="range" min="0" max="1000" class="slider" aria-label="${t('Pan across the scene', '水平移动场景')}"/>
          ${icon('ChevronRight')}
        </div>
      </div>
      <div class="zoom glass">
        <button data-act="minus" aria-label="${t('Zoom out', '缩小')}">${icon('ZoomOut')}</button>
        <button data-act="plus" aria-label="${t('Zoom in', '放大')}">${icon('ZoomIn')}</button>
      </div>
      <button class="glass get-hint" data-act="hint">${item('hint')}<span>${t('Hint', '提示')}</span></button>
    </div>`
    this.view = new Viewport(page, (x, y) => this.tap(x, y))
    animate(scene.id, $('.weather') as HTMLCanvasElement)
    audio.music(scene.id)
  }

  resume() {
    if (this.round.phase === 'search') return
    this.round.resume(performance.now())
    audio.duck(false)
    this.view.setActive(true)
    this.loop()
  }

  pause() {
    this.round.pause(performance.now())
    if (this.round.phase === 'lost') {
      this.end()
      return false
    }
    this.freeze()
    return true
  }

  private freeze() {
    this.view.setActive(false)
    cancelAnimationFrame(this.frame)
    audio.duck(true)
  }

  destroy() {
    cancelAnimationFrame(this.frame)
    clearTimeout(this.timeout)
    this.view.destroy()
    document.querySelectorAll('.flying-kid').forEach((e) => e.remove())
  }

  private loop = () => {
    const r = this.round
    if (!r.tick(performance.now())) {
      if (r.phase === 'lost') this.end()
      return
    }
    const left = Math.ceil(r.remaining / 1000)
    if (left !== this.seconds) {
      this.seconds = left
      $('#time').textContent = timer(r.remaining)
      $('.time').classList.toggle('urgent', left <= 5)
      if (left <= 5) audio.cue('tick')
    }
    $('.meter b').style.transform = `scaleX(${r.remaining / (START_MS + r.cards.size * BONUS_MS)})`
    if (this.due && this.due <= r.elapsed) {
      this.due = 0
      $('.get-hint span').textContent = t('Hint', '提示')
      $('.get-hint').removeAttribute('disabled')
    } else if (this.due) {
      const delay = Math.ceil((this.due - r.elapsed) / 1000) + 's'
      if ($('.get-hint span').textContent !== delay) $('.get-hint span').textContent = delay
    }
    this.frame = requestAnimationFrame(this.loop)
  }

  hint() {
    if (this.due || this.round.phase !== 'search') return
    const c = this.view.camera
    const nearest = this.spots
      .map((spot, i) => {
        const { x, y } = center(spot)
        return { i, x, y, dist: Math.hypot(c.centerX - x, c.centerY - y) }
      })
      .filter((p) => !this.round.goats.has(p.i))
      .sort((a, b) => a.dist - b.dist)[0]
    if (!nearest) return
    this.round.hints++
    this.view.fly(nearest.x, nearest.y, Math.max(c.zoom, c.base * 1.35, 0.75))
    this.due = this.round.elapsed + 5000
    this.hintId = nearest.i
    $('.get-hint').setAttribute('disabled', '')
    audio.cue('hint')
    $('.beacon')?.remove()
    const marker = document.createElement('div')
    marker.className = 'beacon'
    marker.style.left = nearest.x + 'px'
    marker.style.top = nearest.y + 'px'
    $('.world').append(marker)
    setTimeout(() => marker.remove(), 3500)
  }

  private tap(sx: number, sy: number) {
    const now = performance.now()
    const r = this.round
    if (!r.tick(now)) {
      if (r.phase === 'lost') this.end()
      return
    }
    const c = this.view.camera
    const { x, y } = c.world(sx, sy)
    if (x < 0 || y < 0 || x > 1536 || y > 1024) return
    const closest = this.spots
      .map((spot, i) => {
        const p = center(spot)
        const hit = Math.max(spot[2] * 0.56, 23 / c.zoom)
        return { i, dist: Math.hypot(p.x - x, p.y - y) / hit }
      })
      .filter((a) => !r.goats.has(a.i))
      .sort((a, b) => a.dist - b.dist)[0]
    if (closest && closest.dist <= 1 && r.tap('goat', closest.i, now)) {
      this.found(closest.i)
      if (r.phase === 'won') this.end()
      return
    }
    const cardIndex = scenes[this.index].cards.findIndex(
      ({ area: [cx, cy, w, h] }, i) => !r.cards.has(i) && Math.hypot((x - cx) / w, (y - cy) / h) <= 1,
    )
    if (cardIndex >= 0 && r.tap('card', cardIndex, now)) {
      this.freeze()
      const records = save.records[this.index]
      if (!records.cards.includes(cardIndex)) {
        records.cards.push(cardIndex)
        persist()
      }
      document.querySelectorAll('.sparkle')[cardIndex].setAttribute('hidden', '')
      $('#cards').textContent = String(r.cards.size)
      $('#time').textContent = timer(r.remaining)
      $('.time').classList.remove('urgent')
      audio.cue('card')
      this.onRead(cardIndex)
      return
    }
    audio.cue('miss')
    const marker = document.createElement('div')
    marker.className = 'miss'
    marker.style.left = sx + 'px'
    marker.style.top = sy + 'px'
    $('.viewport').append(marker)
    setTimeout(() => marker.remove(), 440)
  }

  private found(i: number) {
    const target = $(`.target[data-number="${i}"]`)
    const { x, y, width, height } = target.getBoundingClientRect()
    const to = $('.goat-stat .kid').getBoundingClientRect()
    if (i === this.hintId) $('.beacon')?.remove()
    target.hidden = true
    $('#goats').textContent = String(this.round.goats.size)
    audio.cue('found', this.round.goats.size)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const startX = x + width / 2,
      startY = y + height / 2
    burst(startX, startY)
    const exclaim = document.createElement('span')
    exclaim.className = 'cheer display'
    const line = [
      t('Nice!', '找到啦！'),
      t('Gotcha!', '抓到啦！'),
      t('Sharp eyes!', '好眼力！'),
      t('One left!', '还差一只！'),
      t('All five!', '找齐啦！'),
    ]
    exclaim.textContent = line[this.round.goats.size - 1]
    exclaim.style.left = Math.max(75, Math.min(innerWidth - 75, startX)) + 'px'
    exclaim.style.top = Math.max(60, startY - 39) + 'px'
    document.body.append(exclaim)
    setTimeout(() => exclaim.remove(), 690)
    const goat = document.createElement('div')
    goat.className = 'flying-kid'
    goat.innerHTML = kid(3)
    document.body.append(goat)
    const move = (x: number, y: number, z: number, a: number) =>
      `translate(${x - 40}px,${y - 32}px) scale(${z}) rotate(${a}deg)`
    const flight = goat.animate(
      [
        { transform: move(startX, startY, width / 80, 0) },
        { transform: move(startX, startY - 26, 1.2, -14), offset: 0.34 },
        { transform: move(to.x + to.width / 2, to.y + to.height / 2, 0.45, 12) },
      ],
      { duration: 550, easing: 'cubic-bezier(.3,0,.6,1)' },
    )
    flight.onfinish = () => {
      goat.remove()
      $('.goat-stat')?.animate([{ transform: 'scale(1.24)' }, { transform: 'scale(1)' }], { duration: 240 })
    }
  }

  private end() {
    this.freeze()
    if (this.round.phase === 'won') {
      const r = save.records[this.index]
      this.completedTour =
        !r.stars && save.records.filter((record) => record.stars).length === scenes.length - 1
      r.stars = Math.max(r.stars, this.round.stars)
      this.newBest = !r.best || this.round.elapsed < r.best
      if (this.newBest) r.best = this.round.elapsed
      persist()
    } else {
      $('#time').textContent = '0:00'
    }
    this.timeout = window.setTimeout(
      () => {
        const win = this.round.phase === 'won'
        audio.cue(win ? 'win' : 'timeout')
        if (win) burst(innerWidth / 2, innerHeight / 2, true)
        this.onEnd()
      },
      this.round.phase === 'won' ? 550 : 100,
    )
  }
}
