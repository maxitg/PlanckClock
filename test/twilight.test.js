import test from 'node:test'
import assert from 'node:assert/strict'
import { twilight } from '../twilight.js'

const day = 86400000
const june = Date.UTC(2026, 5, 1)
test('civil dawn and dusk advance independently after a crossing', () => {
  const equator = { latitude: 0, longitude: 0 }
  const [dawn, dusk] = twilight(equator, Date.UTC(2026, 2, 20))
  assert.equal(dawn.name, 'First light')
  assert.equal(dusk.name, 'Last light')
  assert.ok(Math.abs(dawn.start - Date.UTC(2026, 2, 20, 5, 43)) < 120000)
  assert.ok(Math.abs(dusk.start - Date.UTC(2026, 2, 20, 18, 31)) < 120000)
  const next = twilight(equator, dawn.start + 1000)
  assert.ok(next[0].start > dusk.start)
  assert.ok(Math.abs(next[1].start - dusk.start) < 1000)
})

test('a long polar day or night still has two future crossings', () => {
  for (const latitude of [80, 90, -90]) {
    const [dawn, dusk] = twilight({ latitude, longitude: 0 }, june)
    for (const row of [dawn, dusk]) {
      assert.ok(row.start > june + 60 * day && row.start < june + 370 * day)
    }
    assert.equal(dawn.start > dusk.start, latitude > 0)
  }
})
