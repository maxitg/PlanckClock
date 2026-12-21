import test from 'node:test'
import assert from 'node:assert/strict'
import { novMs, places } from '../clock.js'
import { digitScale } from '../guide.js'

test('guide steps follow the clock from the leading doz through all 36 sub-nov digits', () => {
  const digits = Array.from({ length: 52 }, (_, index) => digitScale(index))
  assert.ok(Math.abs(digits[15].seconds * 1000 - novMs) < 1e-6)
  assert.ok(Math.abs(digits.at(-1).seconds / 5.39115755e-44 - 1) < 1e-9)
  for (const [i, digit] of digits.entries()) {
    assert.equal(digit.name, places[Math.floor(i / 4)])
    assert.ok(digit.description && digit.duration)
    if (i) assert.equal(digits[i - 1].seconds, 16 * digit.seconds)
  }
  assert.equal(digits[13].duration, '5 min 8 s')
  assert.equal(digits[16].duration, '75.1 ms')
})

test('labels give the duration of the last digit in each group', () => {
  const labels = places.map((_, i) => digitScale(4 * i + 3))
  assert.deepEqual(labels.map(label => label.duration), [
    '10.72 million years', '163.63 years', '21 h 53 min', '1.202 seconds',
    '18.3 µs', '280 ps', '4.27 fs', '6.52 × 10⁻²⁰ s', '9.94 × 10⁻²⁵ s',
    '1.52 × 10⁻²⁹ s', '2.32 × 10⁻³⁴ s', '3.53 × 10⁻³⁹ s', '5.39 × 10⁻⁴⁴ s',
  ])
  const sept = labels[places.indexOf('sept')]
  const tri = labels[places.indexOf('tri')]
  assert.equal((sept.seconds * 3.6e9).toFixed(1), '1.0')
  assert.equal((6.582119569e-16 / 13.6e12 / tri.seconds).toFixed(1), '3.2')
})
