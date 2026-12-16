import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Round, formatTime } from '../src/game.ts'
import { scenes, chooseSpots, WIDTH, HEIGHT } from '../src/scenes.ts'
import { parseChallenge, link } from '../src/challenge.ts'
import { challengeCode, parseCode } from '../src/challenge.ts'
import { timer } from '../src/game.ts'

test('30 seconds of active play, excluding pauses and reading', () => {
  const r = new Round()
  assert.equal(r.tick(140000), false)
  r.resume(150000)
  r.pause(151100)
  assert.equal(r.remaining, 28900)
  assert.equal(r.tap('card', 0, 153000), false)
  r.resume(200000)
  assert.equal(r.tap('card', 0, 200400), true)
  assert.equal(r.remaining, 38500)
  assert.equal(r.phase, 'reading')
  assert.equal(r.tap('goat', 0, 245000), false)
  r.resume(260000)
  assert.equal(r.tap('card', 0, 261000), false)
  assert.equal(r.remaining, 37500)
  r.tick(298499)
  assert.equal(r.phase, 'search')
  r.tick(298500)
  assert.equal(r.phase, 'lost')
  assert.equal(r.remaining, 0)
})
test('three unique cards give a maximum 60 seconds', () => {
  const r = new Round()
  r.resume(0)
  for (let i = 0; i < 3; i++) {
    assert.equal(r.tap('card', i, 0), true)
    r.resume(0)
  }
  assert.equal(r.tap('card', 3, 0), false)
  assert.equal(r.remaining, 60000)
  assert.ok(!r.tap('goat', 4, 60000))
  assert.equal(r.phase, 'lost')
  r.resume(60000)
  assert.equal(r.phase, 'lost')
})
test('an input at the deadline cannot rescue an expired round', () => {
  const r = new Round()
  r.resume(100)
  assert.equal(r.tap('card', 0, 30100), false)
  assert.equal(r.phase, 'lost')
  assert.equal(r.cards.size, 0)
})
test('duplicates and invalid targets cannot win, stars are independent', () => {
  for (let c = 0; c < 4; c++)
    for (let h = 0; h < 2; h++) {
      const r = new Round()
      r.resume(0)
      r.hints = h
      for (let i = 0; i < c; i++) {
        r.tap('card', i, 0)
        r.resume(0)
      }
      for (const i of [0, 0, 0, 8, -1, 1, 2, 3, 1.5]) r.tap('goat', i, 10)
      assert.equal(r.phase, 'search')
      assert.equal(r.goats.size, 4)
      assert.ok(r.tap('goat', 4, 12345))
      assert.equal(r.phase, 'won')
      assert.equal(r.stars, 1 + Number(c === 3) + Number(!h))
      assert.equal(formatTime(r.elapsed), '12.4s')
      assert.equal(r.tap('card', 1, 14000), false)
    }
})
test('five scenes each have 32 layouts with 5 distinct visible goats and 3 bilingual stories', () => {
  assert.equal(scenes.length, 5)
  const stories = new Set()
  for (const [index, scene] of scenes.entries()) {
    assert.equal(scene.cards.length, 3)
    for (const card of scene.cards) {
      for (const text of [...card.title, ...card.story]) assert.ok(text.length > 1)
      stories.add(card.title[0])
    }
    const layouts = new Set()
    for (let seed = 0; seed < 32; seed++) {
      const points = chooseSpots(scene, seed)
      const hash = link('https://game.example.org/newgoat/?foo=1', { index, seed, goal: 12921 })
      assert.deepEqual(parseChallenge(new URL(hash).hash), { index, seed, goal: 13000 })
      assert.equal(points.length, 5)
      layouts.add(JSON.stringify(points))
      for (const [i, [x, y, w, , visible]] of points.entries()) {
        assert.ok(x > w / 2 && y > w * visible && x < WIDTH - w / 2 && y < HEIGHT)
        for (const [x2, y2] of points.slice(i + 1)) assert.ok(Math.hypot(x - x2, y - y2) > 120)
        for (const {
          area: [cx, cy],
        } of scene.cards)
          assert.ok(Math.hypot(x - cx, y - cy) > 125)
      }
    }
    assert.equal(layouts.size, 32)
  }
  assert.equal(stories.size, 15)
})
test('reject malformed invite links', () => {
  for (const s of [
    '',
    '#play=6.0.0',
    '#play=0.5.4',
    '#play=1.32.3',
    '#play=5.1.601',
    '#play=1.2.a',
    '#play=1.1.1<script>',
  ])
    assert.equal(parseChallenge(s), undefined)
})

test('all codes round-trip, and one minute is displayed as 1:00', () => {
  for (let index = 0; index < 5; index++)
    for (let seed = 0; seed < 32; seed++)
      for (const goal of [0, 100, 27900, 60000]) {
        const task = { index, seed, goal }
        const code = challengeCode(task)
        assert.deepEqual(parseCode(code), task)
        assert.deepEqual(parseCode(code.slice(-6)), task)
        assert.deepEqual(parseCode(' ' + code.toLowerCase() + ' '), task)
      }
  for (const bad of ['GOAT-132000', '100601', '600000', '1000000', '111', '0', '<img>'])
    assert.equal(parseCode(bad), undefined)
  assert.equal(timer(59999), '1:00')
  assert.equal(timer(30000), '0:30')
  assert.equal(timer(0), '0:00')
})
