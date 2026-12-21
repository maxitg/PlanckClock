import test from 'node:test'
import assert from 'node:assert/strict'
import { clockCaption, exposure } from '../display.js'
import { countAt } from '../clock.js'

test('only complete readings name the Big Bang, and fine readings name the unit', () => {
  assert.equal(clockCaption(true, false), '')
  assert.equal(clockCaption(false, false), 'Time since the Big Bang')
  assert.equal(clockCaption(false, true), 'Planck intervals since the Big Bang')
  assert.equal(clockCaption(true, true), 'Counting Planck intervals')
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
