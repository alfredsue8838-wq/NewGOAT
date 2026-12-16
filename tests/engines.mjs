// Optional cross-engine check: install Playwright's Firefox and WebKit builds first.
import { firefox, webkit, chromium } from 'playwright'
import { testSite } from './preview.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createServer } from 'node:http'

fs.mkdirSync('test-results', { recursive: true })
const offline = process.argv[2]
const server = offline ? undefined : await testSite(4258)
const url = offline ? pathToFileURL(offline).href : server.url
// Managed Chromium does not permit file: navigation. Expose just the HTML without an asset directory.
const single =
  offline &&
  createServer((req, res) => {
    if (req.url !== '/') {
      res.writeHead(404)
      res.end()
      return
    }
    res.setHeader('content-type', 'text/html;charset=utf-8')
    res.end(fs.readFileSync(offline))
  })
if (single) await new Promise((ok) => single.listen(0, '127.0.0.1', ok))
async function verify(engine) {
  const name = engine.name() + (offline ? '-file' : '')
  const executablePath =
    engine === chromium && fs.existsSync('/usr/bin/chromium')
      ? '/usr/bin/chromium'
      : engine.executablePath()
  const browser = await engine.launch({ executablePath })
  let page
  try {
    const errors = []
    page = await browser.newPage({
      viewport: { width: 393, height: 852 },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url())
    })
    page.setDefaultTimeout(12000)
    await page.addInitScript(() => {
      const start = AudioBufferSourceNode.prototype.start
      window.music = []
      AudioBufferSourceNode.prototype.start = function (...args) {
        const result = start.apply(this, args)
        if (this.loop && this.buffer) window.music.push(this.buffer.duration)
        return result
      }
    })
    const tap = (selector) => page.tap('[data-act="' + selector + '"]')
    const singlePage = offline && engine === chromium
    await page.goto(singlePage ? `http://127.0.0.1:${single.address().port}/` : url)
    await page.waitForSelector('.logo')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(420)
    assert.equal(await page.locator('.logo').evaluate((i) => i.naturalWidth > 0), true)
    assert.equal(
      await page
        .locator('#backdrop')
        .evaluate((el) => getComputedStyle(el).backgroundImage.includes('blob:')),
      !!offline,
    )
    await page.screenshot({ path: 'test-results/' + name + '-title.png' })
    await tap('play')
    await tap('start')
    await page.waitForSelector('.world')
    // In reduced-motion mode even a tiny transition delays the camera by a frame.
    assert.equal(
      await page.locator('.world').evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration)),
      0,
    )
    await page.waitForFunction(() => window.music.some((duration) => duration > 33 && duration < 34))
    assert.equal(await page.locator('.target').count(), 5)
    await page.screenshot({ path: 'test-results/' + name + '-play.png' })
    await page.setViewportSize({ width: 1024, height: 690 })
    await page.waitForTimeout(500)
    await page.screenshot({ path: 'test-results/' + name + '-landscape.png' })
    const time = async () =>
      (await page.innerText('#time')).split(':').reduce((s, t) => s * 60 + Number(t), 0)
    const tapAt = async (locator) => {
      const box = await locator.boundingBox()
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    }
    for (let i = 0; i < 3; i++) {
      const prev = await time()
      await tapAt(page.locator('.sparkle').nth(i))
      await page.waitForSelector('.story')
      assert.ok((await time()) >= prev + 8)
      await tap('resume')
    }
    for (let i = 0; i < 5; i++) await tapAt(page.locator('.target').nth(i))
    await page.waitForSelector('.results')
    assert.equal(await page.locator('.results .bright').count(), 3)
    await tap('share')
    await page.waitForSelector('.print img')
    const code = await page.innerText('.code-line')
    const layout = await page.locator('.target').evaluateAll((list) => list.map((el) => el.style.left))
    await page.screenshot({ path: 'test-results/' + name + '-share.png' })
    await tap('back')
    await tap('home')
    await tap('scenes')
    await tap('enter')
    await page.fill('#invite-code', code)
    await tap('submit')
    await page.waitForSelector('.target')
    assert.deepEqual(
      await page.locator('.target').evaluateAll((list) => list.map((el) => el.style.left)),
      layout,
    )
    assert.deepEqual(errors, [])
    console.log(name, 'passed portrait, resize, 3 cards, 5 goats, 3 stars and poster.')
  } catch (e) {
    if (page && !page.isClosed())
      await page.screenshot({ path: 'test-results/' + name + '-problem.png' }).catch(() => {})
    throw e
  } finally {
    await browser.close()
  }
}
try {
  const results = await Promise.allSettled(
    [webkit, firefox, chromium]
      .filter((e) => !process.env.ENGINE || e.name() === process.env.ENGINE)
      .map(verify),
  )
  for (const result of results) if (result.status === 'rejected') throw result.reason
} finally {
  await server?.close?.()
  if (single) single.close()
}
