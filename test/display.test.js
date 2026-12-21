import test from 'node:test'
import assert from 'node:assert/strict'
import { clockCaption, exposure, exposureKeyframes, makeDisplay, makeFractions } from '../display.js'
import { countAt, countAtMicros, novMs } from '../clock.js'

test('only complete readings name the Big Bang, and fine readings name the unit', () => {
  assert.equal(clockCaption(true, false), '')
  assert.equal(clockCaption(false, false), 'Time since the Big Bang')
  assert.equal(clockCaption(false, true), 'Planck intervals since the Big Bang')
  assert.equal(clockCaption(true, true), 'Counting Planck intervals')
})

test('main clock places separators before und, dec and nov, and sub-novs lead with the nov dot', () => {
  const main = { innerHTML: '', querySelectorAll: () => [] }
  makeDisplay(main)
  const mainGroups = [...main.innerHTML.matchAll(/<div class="group"[\s\S]*?<\/div>/g)].map(m => m[0])
  assert.equal(mainGroups.length, 4)
  assert.equal(mainGroups[0].includes('class="mark"'), false)
  assert.equal((mainGroups[1].match(/<circle /g) ?? []).length, 4)
  assert.equal((mainGroups[2].match(/<circle /g) ?? []).length, 3)
  assert.equal((mainGroups[3].match(/<circle /g) ?? []).length, 2)

  const sub = { innerHTML: '', querySelectorAll: () => [] }
  makeFractions(sub)
  const subGroups = [...sub.innerHTML.matchAll(/<div class="fraction">[\s\S]*?<\/div>/g)].map(m => m[0])
  assert.equal(subGroups.length, 9)
  // Every sub-nov group starts with its separator SVG before the digit container.
  assert.ok(subGroups.every(g => g.startsWith('<div class="fraction">\n      <svg ') || g.startsWith('<div class="fraction"><svg ')))
  // First sub-nov group leads with the single nov dot (no bar); last leads with myr (1 dot, 2 bars).
  assert.equal((subGroups[0].match(/<circle /g) ?? []).length, 1)
  assert.ok(subGroups[0].includes('d=""'))
  assert.equal((subGroups[8].match(/<circle /g) ?? []).length, 1)
  assert.ok(subGroups[8].includes('M-10 14H10 M-10 19H10'))
})

test('glyph weights match direct enumeration across wraps and uneven partial cycles', () => {
  for (const [from, to, step] of [[9,11,10],[0,10,10],[155,176,10],[311,3918,13],[40,56,1]]) {
    const expected = Array(16).fill(0)
    for (let t = from; t < to; t++) expected[Math.floor(t / step) % 16]++
    const actual = exposure(BigInt(from), BigInt(to), BigInt(step))
    assert.deepEqual(actual, expected.map(n => n / (to - from)))
  }
})

test('a real frame resolves slower places while the last place averages to a sixteenth', () => {
  const start = countAt(1797821148265)
  const end = countAt(1797821148281)
  assert.equal(exposure(start, end, 16n ** 35n)[0], 1)
  assert.equal(exposure(start, end, 16n ** 34n).filter(n => n > 0).length, 4)
  assert.deepEqual(exposure(start, end, 1n), Array(16).fill(1 / 16))
})

test('exposureKeyframes reproduce exact glyph weights across frame rates and wrapped partials', () => {
  function sampleKeyframes(keyframes, offset) {
    const o = ((offset % 1) + 1) % 1
    for (let i = 0; i < keyframes.length - 1; i++) {
      const a = keyframes[i], b = keyframes[i + 1]
      if (o >= a.offset && o <= b.offset) {
        return b.offset === a.offset ? a.opacity : a.opacity + (o - a.offset) / (b.offset - a.offset) * (b.opacity - a.opacity)
      }
    }
    return keyframes.at(-1).opacity
  }
  const base = Date.UTC(2026, 11, 21, 5)
  // Cover r <= step (place 0), step < r <= 15*step (place 1 & 2 @ 60/120Hz), and wrapped r > 15*step.
  const cases = [
    [0, 1000 / 60],
    [1, 1000 / 60],
    [2, 1000 / 60],
    [0, 1000 / 120],
    [1, 1000 / 120],
    [2, 1000 / 120],
    [2, 3 * (novMs / 256) + 15.6 * (novMs / 4096)],
  ]
  for (const [place, frameMs] of cases) {
    const periodMs = novMs / (16 ** place)
    const stepMs = periodMs / 16
    const stepBig = 16n ** BigInt(35 - place)
    const shift = BigInt(4 * (36 - place))
    const mask = (1n << shift) - 1n
    const { baseOpacity, keyframes } = exposureKeyframes(stepMs, frameMs)
    for (let k = 0; k < 20; k++) {
      const tMs = base + k * 7.319
      const from = countAtMicros(Math.round((tMs - frameMs) * 1000))
      const to = countAtMicros(Math.round(tMs * 1000))
      const exact = exposure(from, to, stepBig)
      const phase = Number(to & mask) / Number(1n << shift)
      for (let d = 0; d < 16; d++) {
        const approx = baseOpacity / 16 + (keyframes ? sampleKeyframes(keyframes, phase - d / 16) : 0)
        assert.ok(Math.abs(approx - exact[d]) < 1e-4, `place=${place} frameMs=${frameMs} d=${d}`)
      }
    }
  }
})
