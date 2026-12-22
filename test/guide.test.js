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

test('each digit has a place name read from right to left and names its own unit', () => {
  const digits = Array.from({ length: 52 }, (_, index) => digitScale(index))
  const triIndex = places.indexOf('tri') * 4 + 3
  const known = digits.filter(d => d.description !== '????')
  assert.equal(new Set(known.map(d => d.description)).size, known.length)
  assert.ok(digits.every((d, i) => d.description !== '????' || i > triIndex))
  assert.ok(known.every(d => d.description.includes(d.amount.slice(2))))
  assert.ok(known.every(d => !/\bticks?\b/i.test(d.description)))
  assert.equal(new Set(digits.map(d => d.amount)).size, digits.length)
  assert.ok(digits.every(d => /^1 [a-z]+$/.test(d.amount)))
  assert.deepEqual(digits.slice(4, 20).reverse().map(d => d.amount), [
    '1 oct', '1 movoct', '1 duvoct', '1 trivoct',
    '1 nov', '1 monov', '1 dunov', '1 trinov',
    '1 dec', '1 modec', '1 dudec', '1 tridec',
    '1 und', '1 movund', '1 duvund', '1 trivund',
  ])
  assert.equal(digits[36].amount, '1 tritri')
  assert.deepEqual(digits.slice(-4).reverse().map(d => d.amount), [
    '1 plin', '1 moplin', '1 duplin', '1 triplin',
  ])
})

test('a cached clock with the old unit name still renders all four plin hints', t => {
  const last = places.length - 1
  const original = places[last]
  t.after(() => { places[last] = original })
  places[last] = 'unit'
  for (const [offset, name] of ['plin', 'moplin', 'duplin', 'triplin'].entries()) {
    const digit = digitScale(51 - offset)
    assert.equal(digit.name, 'plin')
    assert.equal(digit.amount, '1 ' + name)
    assert.equal(digit.example, 'Planck time')
    assert.ok(digit.description.includes(name))
  }
})

test('moplin and duplin examples use the characteristic time ℏ/E', () => {
  const hbar = 6.582119569e-25 // GeV s
  const unification = hbar / 2e16
  const duplin = digitScale(49)
  const moplin = digitScale(50)
  const plin = digitScale(51)
  assert.equal(duplin.seconds, 256 * plin.seconds)
  assert.ok(moplin.description.includes((hbar / 5e17 / moplin.seconds).toFixed(1) + ' moplins'))
  assert.ok(duplin.description.includes((unification / duplin.seconds).toFixed(1) + ' duplins'))
})

test('the triplin example uses the B−L boson rest-frame half-life', () => {
  const triplin = digitScale(48)
  assert.equal(triplin.seconds, 4096 * digitScale(51).seconds)

  // arXiv:1202.6679, Eqs. (6) and (17), neglecting daughter masses.
  const gSquared = Math.PI / 6
  const restEnergy = Math.sqrt(8 * gSquared) * 5e15 // GeV
  const width = gSquared * restEnergy * (13 + 3) / (16 * Math.PI)
  const halfLife = 6.582119569e-25 * Math.LN2 / width
  assert.ok(triplin.description.includes('half-life'))
  assert.ok(triplin.description.includes((halfLife / triplin.seconds).toFixed(1) + ' triplins'))
})

test('short steps show light travel from the unrounded interval and long steps omit light-years', () => {
  const und = digitScale(5)
  assert.equal(und.duration, '41,889 years')
  assert.equal(und.distance, '')
  assert.equal(digitScale(8).distance, '')
  assert.equal(digitScale(9).distance, '40,400 AU')
  assert.equal(digitScale(15).distance, '360,000 km')
  const mosept = digitScale(22)
  assert.deepEqual([mosept.amount, mosept.duration, mosept.distance], ['1 mosept', '4.48 ns', '1.34 m'])
  assert.equal(digitScale(23).distance, '8.39 cm')
  assert.equal(digitScale(51).distance, '1.62 × 10⁻³⁵ m')
})
