import assert from 'node:assert/strict'
import test from 'node:test'
import { calibration, countAt, hexAt, wallTime, localInput, parseLocal, timeLeft } from '../clock.js'
import { decodeEvents } from '../events.js'

test('v1 matches the published decimal formula down to the last interval', () => {
  // Independent Decimal evaluations, including fractional ticks on both sides of 1970.
  assert.equal(calibration.version, 1)
  assert.equal(hexAt(0), '0505EAD23C23170FEBA84AF7C86F2256D87518D3044EAD4899EE')
  assert.equal(hexAt(-1), '0505EAD23C23170FEB71C855191E332370823597B0208BB18F6A')
  assert.equal(hexAt(1), '0505EAD23C23170FEBDECD9A77C0118A4067FC0E587CCEDFA471')
  assert.equal(hexAt(1605484800123), '0505EAD28BBB5E5D30CB1788588251FA4CAA5EC1CE29D4611F99')
  assert.equal(countAt(1000) - countAt(0), 18548892161107761436207352250161398483587281n)
})

test('wall time retains leading zeros and stops at the nov', () => {
  assert.equal(wallTime(hexAt(0)), '0505∷EAD2∵3C23:170F•')
  assert.equal(wallTime('23FBFED966018CDE31E9'), '23FB∷FED9∵6601:8CDE•')
  const boundary = (0x0505ead267000000n << 144n) - calibration.unixEpoch
  const { ticksPerMsNumerator: n, ticksPerMsDenominator: d } = calibration
  const ms = (boundary * d + n - 1n) / n
  assert.equal(wallTime(hexAt(ms - 1n)), '0505∷EAD2∵66FF:FFFF•')
  assert.equal(wallTime(hexAt(ms)), '0505∷EAD2∵6700:0000•')
})

test('local input round-trips dates and rejects missing hours', () => {
  const tz = process.env.TZ
  try {
    process.env.TZ = 'America/Los_Angeles'
    assert.equal(parseLocal('2026-03-08T02:30'), null)
    assert.equal(parseLocal('2026-02-29T12:00'), null)
    assert.equal(parseLocal(''), null)
    assert.equal(parseLocal('1969-12-31T16:00'), 0)
    const ms = parseLocal('2024-02-29T17:00')
    assert.equal(ms, Date.UTC(2024, 2, 1, 1))
    process.env.TZ = 'Asia/Kolkata'
    assert.equal(localInput(ms), '2024-03-01T06:30')
  } finally {
    if (tz === undefined) delete process.env.TZ
    else process.env.TZ = tz
  }
})

test('single events and ranges show time to the correct boundary', () => {
  const point = { start: 10000, end: null }
  const range = { start: 10000, end: 7200000 }
  assert.equal(timeLeft(point, 0), 'In 10s')
  assert.equal(timeLeft(point, 10500), 'Now')
  assert.equal(timeLeft(point, 80000), '1m 10s ago')
  assert.equal(timeLeft(range, 9500), 'In 1s')
  assert.equal(timeLeft(range, 10000), '1h 59m left')
  assert.equal(timeLeft(range, 7199999), '1s left')
  assert.equal(timeLeft(range, 7200000), 'Now')
  assert.equal(timeLeft(range, 7201000), '1s ago')
})

test('stored event data is validated before being displayed or replaced', () => {
  const valid = [{ id: 'a', name: 'Epoch', start: 0, end: null }]
  assert.deepEqual(decodeEvents(null), [])
  assert.deepEqual(decodeEvents(JSON.stringify(valid)), valid)
  for (const invalid of ['broken', 'null', '{}', '[{}]', '[null]']) {
    assert.throws(() => decodeEvents(invalid))
  }
  for (const change of [{ end: -1 }, { start: 9e17 }, { name: '   ' }]) {
    assert.throws(() => decodeEvents(JSON.stringify([{ ...valid[0], ...change }])))
  }
})
