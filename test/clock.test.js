import assert from 'node:assert/strict'
import test from 'node:test'
import { calibration, countAt, hexAt, wallTime, localInput, parseLocal, duration, parseIpt, eventStamp } from '../clock.js'
import { decodeEvents, progressAt } from '../events.js'

test('v1 matches the published decimal formula down to the last interval', () => {
  // Independent Decimal evaluations, including fractional ticks on both sides of 1970.
  assert.equal(calibration.version, 1)
  assert.equal(hexAt(0), '0505EAD23C23170FEBA84AF7C86F2256D87518D3044EAD4899EE')
  assert.equal(hexAt(-1), '0505EAD23C23170FEB71C855191E332370823597B0208BB18F6A')
  assert.equal(hexAt(1), '0505EAD23C23170FEBDECD9A77C0118A4067FC0E587CCEDFA471')
  assert.equal(hexAt(1605484800123), '0505EAD28BBB5E5D30CB1788588251FA4CAA5EC1CE29D4611F99')
  assert.equal(countAt(1000) - countAt(0), 18548892161107761436207352250161398483587281n)
})

test('wall time omits the leading zero and stops at the nov', () => {
  assert.equal(wallTime(hexAt(0)), '505∷EAD2∵3C23:170F•')
  assert.equal(wallTime('23FBFED966018CDE31E9'), '23FB∷FED9∵6601:8CDE•')
  const boundary = (0x0505ead267000000n << 144n) - calibration.unixEpoch
  const { ticksPerMsNumerator: n, ticksPerMsDenominator: d } = calibration
  const ms = (boundary * d + n - 1n) / n
  assert.equal(wallTime(hexAt(ms - 1n)), '505∷EAD2∵66FF:FFFF•')
  assert.equal(wallTime(hexAt(ms)), '505∷EAD2∵6700:0000•')
})

test('local input round-trips dates and rejects missing hours', () => {
  const tz = process.env.TZ
  try {
    process.env.TZ = 'America/Los_Angeles'
    assert.equal(parseLocal('2026-03-08T02:30'), null)
    assert.equal(parseLocal('2026-02-29T12:00'), null)
    assert.equal(parseLocal(''), null)
    assert.equal(parseLocal('1969-12-31T16:00'), 0)
    assert.equal(parseLocal('1969-12-31T16:00:09'), 9000)
    assert.equal(parseLocal('2026-03-08T02:30:45'), null)
    const ms = parseLocal('2024-02-29T17:00')
    assert.equal(ms, Date.UTC(2024, 2, 1, 1))
    process.env.TZ = 'Asia/Kolkata'
    assert.equal(localInput(ms), '2024-03-01T06:30:00')
  } finally {
    if (tz === undefined) delete process.env.TZ
    else process.env.TZ = tz
  }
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

const now = Date.UTC(2026, 11, 21, 1)
test('IPT shorthand restores a nearby prefix, respecting all embedded marks', () => {
  const target = 1797821148265
  for (const input of ['44:70', ':70', '9544:7000 IPT', '44:7 IPTv1', '505∷EAD2∵9544:7000•',
    '505::ead2∵95 44:7000', '∵95447000', '95447000•', '44:70 00.', '44:7000·0']) {
    assert.equal(parseIpt(input, now), target, input)
  }
  assert.equal(eventStamp(target), '9544:7000')
  assert.equal(eventStamp(target - 1), '9544:6FFF')
  assert.equal(eventStamp(parseIpt('44:', now)), '9544:0000')
  assert.equal(hexAt(parseIpt('ED•3', now)).slice(14, 17), 'ED3')
  assert.equal(eventStamp(parseIpt('3:59 ipt', now)), '9543:5900')
  assert.equal(eventStamp(parseIpt(':01', parseIpt('44:FE', now))), '9545:0100')
  assert.equal(eventStamp(parseIpt(':FE', parseIpt('44:02', now))), '9543:FE00')
  assert.equal(eventStamp(parseIpt('00:01', parseIpt('95FF:FF', now))), '9600:0100')
  assert.ok(parseIpt(wallTime(hexAt(0)), 0) <= 0)
})

test('invalid, ambiguous and unrepresentable readings fail explicitly', () => {
  for (const input of ['', ' ', ':', '5', '44:7Z', '0:3:1', '44:70•', '1234567890123:',
    ':70 IPTv2', 'G1:0', '•123', 'F∷', 'A:BCDE•12F']) {
    assert.equal(parseIpt(input, now), null, input)
  }
})

test('IPT boundaries round into the correct nov, including pre-1970 instants', () => {
  for (let ms = -10e12; ms <= 10e12; ms += 91372192129) {
    const original = wallTime(hexAt(ms))
    const resolved = parseIpt(original, ms)
    assert.ok(resolved <= ms && ms - resolved <= 1203)
    assert.equal(wallTime(hexAt(resolved)), original)
    assert.notEqual(wallTime(hexAt(resolved - 1)), original)
  }
  const a = parseIpt(':70', now)
  const b = parseIpt(':72', now)
  assert.equal(duration(a, b), '0:0200')
  assert.equal(duration(b, a), '−0:0200')
  assert.equal(duration(a, a + 1), '0:0000')
})

test('event board shows hex fractions only during a range', () => {
  const range = { start: 1000, end: 9192 }
  assert.equal(progressAt({ start: 1000, end: null }, now), '—')
  assert.equal(progressAt(range, 999), 'Pending')
  assert.equal(progressAt(range, 1000), '.000')
  assert.equal(progressAt(range, 5096), '.800')
  assert.equal(progressAt(range, 9191), '.FFF')
  assert.equal(progressAt(range, 9192), 'Done')
})
