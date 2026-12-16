import { chromium } from 'playwright'
import { testSite } from './preview.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import { parseChallenge } from '../src/challenge.ts'

const server = await testSite(4217)
const base = server.url
const executablePath =
  process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath })
const errors = []
const screens = 'test-results/'
fs.mkdirSync(screens, { recursive: true })
async function create(width, height, touch = false) {
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  p.setDefaultTimeout(6000)
  p.on('pageerror', (error) => errors.push(error.message))
  p.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url())
  })
  return p
}
const delay = (page, n = 340) => page.waitForTimeout(n)
const shot = (page, id) => page.screenshot({ path: screens + id + '.png' })
const act = (page, name) => page.locator(`[data-act="${name}"]:visible`).last().click()
async function point(p, selector, touch = false) {
  const b = await p.locator(selector).boundingBox()
  assert.ok(b, selector)
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2
  if (touch) await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
}
const placements = (page) =>
  page.locator('.target').evaluateAll((nodes) => nodes.map((n) => [n.style.left, n.style.top]))
async function desktop() {
  const p = await create(1366, 768)
  try {
    await p.goto(base)
    await delay(p, 900)
    await shot(p, 'title')
    assert.equal(await p.title(), 'Find the Hidden GOAT!')
    await act(p, 'scenes')
    await delay(p)
    await shot(p, 'scenes')
    assert.equal(await p.locator('.scene-pick').count(), 5)
    await act(p, 'back')
    await act(p, 'play')
    await act(p, 'start')
    for (let s = 0; s < 5; s++) {
      await p.waitForSelector('.target:visible')
      assert.equal(await p.locator('.target').count(), 5)
      assert.equal(await p.locator('.sparkle').count(), 3)
      await delay(p)
      await shot(p, 'level-' + s)
      const layout = await placements(p)
      for (let i = 0; i < 3; i++) {
        const time = (await p.locator('#time').innerText())
          .split(':')
          .reduce((s, t) => s * 60 + Number(t), 0)
        await point(p, `.sparkle:nth-of-type(${6 + i})`)
        await p.waitForSelector('.story')
        const after = (await p.locator('#time').innerText())
          .split(':')
          .reduce((s, t) => s * 60 + Number(t), 0)
        assert.ok(after - time >= 9)
        if (!i) {
          await delay(p)
          await shot(p, 'card-' + s)
        }
        if (s === 0 && i === 0) {
          await delay(p, 1120)
          assert.equal(await p.locator('#time').innerText(), '0:' + after)
        }
        await act(p, 'resume')
      }
      assert.equal(await p.locator('#cards').innerText(), '3')
      for (let i = 0; i < 5; i++) await point(p, `[data-number="${i}"]`)
      await p.waitForSelector('.score')
      assert.equal(await p.locator('.score .bright').count(), 3)
      if (!s) {
        await delay(p, 690)
        await shot(p, 'score')
        await act(p, 'share')
        await p.waitForSelector('.print img')
        await delay(p)
        await shot(p, 'share')
        const download = p.waitForEvent('download')
        await act(p, 'download')
        await (await download).saveAs(screens + 'poster.png')
        await act(p, 'copy')
        const url = await p.evaluate(() => navigator.clipboard.readText())
        const image = PNG.sync.read(fs.readFileSync(screens + 'poster.png'))
        assert.equal(jsQR(image.data, image.width, image.height)?.data, url)
        assert.ok(parseChallenge(new URL(url).hash))
        const other = await create(1280, 720)
        await other.goto(url)
        await act(other, 'challenge')
        await act(other, 'start')
        assert.deepEqual(await placements(other), layout)
        await other.close()
        await act(p, 'back')
      }
      console.log('Cleared scene', s + 1, 'with all cards and 3 stars.')
      await act(p, s === 4 ? 'tour' : 'next')
    }
    await p.waitForSelector('.tour')
    await delay(p, 500)
    await shot(p, 'tour')
    await act(p, 'album')
    assert.equal(await p.locator('.mini-card.open').count(), 15)
    await delay(p)
    await shot(p, 'album')
    await p.reload()
    await act(p, 'album')
    assert.equal(await p.locator('.mini-card.open').count(), 15)
    await p.locator('.mini-card').last().click()
    await p.waitForSelector('.story')
    await act(p, 'album')
    assert.equal(await p.locator('.mini-card.open').count(), 15)
  } catch (e) {
    await shot(p, 'desktop-error')
    console.error(errors)
    throw e
  } finally {
    await p.close()
  }
}

async function mobile() {
  const p = await create(390, 844, true)
  try {
    await p.goto(base)
    await act(p, 'language')
    await act(p, 'zh')
    await delay(p, 750)
    await shot(p, 'title-zh')
    // The mascot sits between the header controls on small landscape screens.
    await p.setViewportSize({ width: 480, height: 320 })
    // It continuously bobs, so check a real tap at its current center.
    await p.evaluate(() => {
      document
        .querySelector('.scout')
        .addEventListener('click', () => (window.greeted = true), { once: true })
    })
    await point(p, '.scout', true)
    await p.waitForFunction(() => window.greeted)
    await p.setViewportSize({ width: 390, height: 844 })
    await p.reload()
    assert.equal(await p.title(), '快来找找小羊！')
    await act(p, 'album')
    await delay(p)
    await shot(p, 'album-mobile')
    await p.locator('.mini-card').nth(4).tap()
    await act(p, 'scene')
    await act(p, 'start')
    await delay(p, 1800)
    await shot(p, 'phone-game')
    const world = p.locator('.world')
    const before = await world.boundingBox()
    const client = await p.context().newCDPSession(p)
    const touch = (type, points) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y], id) => ({ x, y, id })),
      })
    await touch('touchStart', [
      [170, 325],
      [220, 325],
    ])
    await touch('touchMove', [
      [145, 325],
      [245, 325],
    ])
    await touch('touchEnd', [])
    assert.ok((await world.boundingBox()).width > before.width * 1.4)
    const left = (await world.boundingBox()).x
    await touch('touchStart', [[70, 355]])
    await touch('touchMove', [[200, 355]])
    await touch('touchEnd', [])
    assert.ok((await world.boundingBox()).x > left + 100)
    assert.equal(await p.locator('#goats').innerText(), '0')
    await act(p, 'hint')
    await delay(p, 450)
    await p.waitForSelector('.beacon')
    await shot(p, 'hint')
    await point(p, '.beacon', true)
    assert.equal(await p.locator('#goats').innerText(), '1')
    await act(p, 'pause')
    await delay(p)
    await shot(p, 'pause')
    const paused = await p.locator('#time').innerText()
    await delay(p, 1250)
    assert.equal(await p.locator('#time').innerText(), paused)
    await act(p, 'sound')
    await act(p, 'help')
    await delay(p)
    await shot(p, 'help')
    await act(p, 'back')
    await act(p, 'resume')
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [412, 915],
      [768, 1024],
      [844, 390],
      [568, 320],
      [1024, 768],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height })
      await delay(p, 160)
      await shot(p, 'game-' + width)
      const overlap = await p.evaluate(() => {
        const nodes = [
          ...document.querySelectorAll('.controls button,.stat,.time,.get-hint,.zoom,.scene-name,.board'),
        ]
        const boxes = nodes.map((e) => e.getBoundingClientRect())
        const problems = []
        boxes.forEach((a, i) => {
          if (a.x < -0.2 || a.right > innerWidth + 0.2 || a.top < 0 || a.bottom > innerHeight + 0.2)
            problems.push('offscreen ' + i)
          boxes.slice(i + 1).forEach((b, j) => {
            if (
              Math.min(a.right, b.right) - Math.max(a.x, b.x) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 1
            )
              problems.push([i, j + i + 1])
          })
        })
        return problems
      })
      assert.deepEqual(overlap, [], width + 'px layout: ' + JSON.stringify(overlap))
    }
    await p.setViewportSize({ width: 390, height: 844 })
    await act(p, 'pause')
    const initial = await placements(p)
    await act(p, 'retry')
    await delay(p, 500)
    assert.notDeepEqual(await placements(p), initial)
    await p.setViewportSize({ width: 844, height: 390 })
    await delay(p)
    for (let i = 0; i < 5; i++) await point(p, `[data-number="${i}"]`, true)
    await p.waitForSelector('.score')
    assert.equal(await p.locator('.score .bright').count(), 2)
    await p.setViewportSize({ width: 390, height: 844 })
    await act(p, 'share')
    await p.waitForSelector('.print img')
    await delay(p)
    await shot(p, 'share-zh')
    console.log(
      'Mobile language, clue, pinch, drag, hint, pause, resize, replay, scoring and poster passed.',
    )
  } catch (e) {
    await shot(p, 'mobile-error')
    console.error(errors)
    throw e
  } finally {
    await p.close()
  }
}

async function timeout() {
  const p = await create(360, 740, true)
  try {
    await p.goto(base)
    await act(p, 'play')
    await act(p, 'start')
    await p.waitForSelector('.score', { timeout: 34500 })
    assert.equal(await p.locator('#time').innerText(), '0:00')
    assert.equal(await p.locator('.score .bright').count(), 0)
    await delay(p)
    await shot(p, 'timeout')
    await act(p, 'retry')
    await p.waitForSelector('.target')
    assert.equal(await p.locator('#time').innerText(), '0:30')
    console.log('Real 30-second timeout and restart passed.')
  } finally {
    await p.close()
  }
}

try {
  const all = { desktop, mobile, timeout }
  const jobs = process.argv[2] ? [all[process.argv[2]]] : Object.values(all)
  const results = await Promise.allSettled(jobs.map((job) => job()))
  for (const result of results) if (result.status === 'rejected') throw result.reason
  assert.deepEqual(errors, [])
  console.log('No browser errors or HTTP failures.')
} finally {
  await browser.close()
  await server.close?.()
}
