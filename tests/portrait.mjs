// Real taps throughout, with no orientation change or zooming out to fit the scene.
// The top-right sparkles in Dunhuang and Nanchang can lie under the card's close
// button. The initial tap must never also activate a control in the new dialog.
import { chromium, webkit, devices } from 'playwright'
import { testSite } from './preview.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { scenes, chooseSpots } from '../src/scenes.ts'

const allSpots = process.argv.includes('--spots')
const server = await testSite(4261)
const base = server.url
const out = 'test-results/portrait/'
fs.mkdirSync(out, { recursive: true })

async function center(locator) {
  const box = await locator.boundingBox()
  assert.ok(box)
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function play(engine, profile, lang) {
  const executablePath =
    engine === chromium
      ? process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
      : engine.executablePath()
  const browser = await engine.launch({ executablePath })
  const settings = allSpots
    ? {
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
        viewport: engine === webkit ? { width: 430, height: 932 } : { width: 360, height: 740 },
      }
    : { deviceScaleFactor: 1 }
  const page = await browser.newPage({ ...devices[profile], ...settings })
  const { width, height } = page.viewportSize()
  const cdp = engine === chromium ? await page.context().newCDPSession(page) : null
  const errors = []
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url())
  })
  const shot = (id) => page.screenshot({ path: out + engine.name() + '-' + id + '.png' })
  const button = (tag) =>
    page
      .locator('[data-act="' + tag + '"]:visible')
      .last()
      .tap()
  const time = async () =>
    (await page.innerText('#time')).split(':').reduce((s, t) => 60 * s + Number(t), 0)

  async function tapInScene(locator) {
    for (let turn = 0; turn < 6; turn++) {
      const { x, y } = await center(locator)
      if (x > 22 && x < width - 22) {
        assert.ok(
          await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('.viewport') != null, {
            x,
            y,
          }),
        )
        const before = await time()
        await page.touchscreen.tap(x, y)
        return before
      }
      if (cdp) {
        const start = x >= width - 22 ? width - 40 : 40
        const swipe = Math.min(width - 80, Math.abs(x - width / 2)) * (x >= width - 22 ? -1 : 1)
        const move = (type, offset = 0) =>
          cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints:
              type === 'touchEnd' ? [] : [{ id: 1, x: start + offset, y: Math.floor(height / 2) }],
          })
        await move('touchStart')
        for (let i = 1; i <= 4; i++) await move('touchMove', (swipe * i) / 4)
        await page.waitForTimeout(100) // Release only after the finger has stopped moving.
        await move('touchEnd')
      } else {
        const slider = await page.locator('.slider').boundingBox()
        const world = await page.locator('.world').boundingBox()
        const ratio = (x - world.x) / world.width
        await page.touchscreen.tap(slider.x + ratio * slider.width, slider.y + slider.height / 2)
      }
      // CDP can deliver the final move late under load, triggering inertia.
      // Sample the next hit point only once the board has come to rest.
      await page.locator('.world').evaluate(async (el) => {
        let last,
          still = 0
        while (still < 3) {
          await new Promise((resolve) => requestAnimationFrame(resolve))
          still = last === el.style.transform ? still + 1 : 0
          last = el.style.transform
        }
      })
    }
    assert.fail('Could not bring ' + locator + ' into view')
  }

  async function findGoats(stars) {
    for (let j = 0; j < 5; j++) {
      await tapInScene(page.locator('.target').nth(j))
      await page.waitForFunction((n) => Number(document.querySelector('#goats')?.textContent) === n, j + 1)
    }
    await page.waitForSelector('.score')
    assert.equal(await page.locator('.score .bright').count(), stars)
  }

  async function checkBothSpots() {
    // Each bit chooses one of a pair. All off and all on cover every goat.
    for (const mask of [0, 31]) {
      for (const [i, scene] of scenes.entries()) {
        const invite = new URL(base)
        invite.searchParams.set('round', i + '-' + mask)
        invite.hash = 'play=' + (i + 1) + '.' + mask + '.0'
        await page.goto(invite.href)
        await button('challenge')
        if (i === 0 && mask === 0) await button('start')
        await page.waitForSelector('.target:visible')
        const expected = chooseSpots(scene, mask).map(([x]) => x)
        const actual = await page
          .locator('.target')
          .evaluateAll((nodes) =>
            nodes.map((el) => parseFloat(el.style.left) + parseFloat(el.style.width) / 2),
          )
        assert.deepEqual(actual, expected)
        await findGoats(2)
        console.log(engine.name(), width, height, scene.id, 'layout', mask, 'passed')
      }
    }
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'Tapped all 50 candidate locations with reduced motion.')
  }

  try {
    if (allSpots) {
      await checkBothSpots()
      return
    }
    await page.goto(base)
    await page.waitForSelector('.logo')
    assert.equal(await page.title(), 'Find the Hidden GOAT!')
    if (lang === 1) {
      await button('language')
      await button('zh')
    }
    await button('play')
    await button('start')
    for (const [i, scene] of scenes.entries()) {
      await page.waitForSelector('.target:visible')
      assert.equal(await page.innerText('.scene-name h2'), scene.place[lang])
      const clearScene = await page.locator('#celebrate').evaluate((canvas) => {
        const ctx = canvas.getContext('2d')
        return !ctx.getImageData(0, 0, canvas.width, canvas.height).data.some((v) => v !== 0)
      })
      assert.ok(clearScene, 'Celebration leaked into ' + scene.id)
      assert.equal(await page.locator('.target:visible').count(), 5)
      assert.equal(await page.locator('.sparkle:visible').count(), 3)
      assert.ok((await time()) >= 29)
      for (const [j, card] of scene.cards.entries()) {
        const before = await tapInScene(page.locator('.sparkle').nth(j))
        await page.waitForSelector('.story')
        const after = await time()
        assert.ok(after - before >= 9 && after - before <= 10)
        await page.waitForTimeout(400)
        assert.equal(await page.innerText('.story h3'), card.title[lang])
        assert.equal(await time(), after)
        assert.equal(await page.innerText('#cards'), String(j + 1))
        if ((i === 0 && j === 2) || (i === 2 && j === 0)) await shot(scene.id + '-card')
        await button('resume')
      }
      await findGoats(3)
      console.log(engine.name(), width, height, scene.id, '3 cards, 5 goats, 3 stars')
      await button(i === scenes.length - 1 ? 'tour' : 'next')
    }
    await page.waitForSelector('.tour')
    await page.waitForTimeout(500)
    await shot('tour')
    await button('album')
    assert.equal(await page.locator('.mini-card.open').count(), 15)
    await page.reload()
    await button('album')
    assert.equal(await page.locator('.mini-card.open').count(), 15)
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'Full portrait tour and saved collection passed.')
  } catch (e) {
    await shot('problem').catch(() => {})
    console.error(errors)
    throw e
  } finally {
    await browser.close()
  }
}

try {
  await play(chromium, 'Pixel 5', 0)
  await play(webkit, 'iPhone 13', 1)
} finally {
  await server.close?.()
}
