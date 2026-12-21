import assert from 'node:assert/strict'
import test from 'node:test'
import { calibration, countAt, hexAt, wallTime, localInput, parseLocal, countdown, countdownBlock, eventAnchor, nextNov, novMs, duration, parseIpt, eventStamp } from '../clock.js'
import { decodeEvents, mergeEvents, progressAt } from '../events.js'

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
  assert.equal(wallTime(hexAt(0)), '505∷EAD2∵3C23:170F')
  assert.equal(wallTime('23FBFED966018CDE31E9'), '23FB∷FED9∵6601:8CDE')
  const boundary = (0x0505ead267000000n << 144n) - calibration.unixEpoch
  const { ticksPerMsNumerator: n, ticksPerMsDenominator: d } = calibration
  const ms = (boundary * d + n - 1n) / n
  assert.equal(wallTime(hexAt(ms - 1n)), '505∷EAD2∵66FF:FFFF')
  assert.equal(wallTime(hexAt(ms)), '505∷EAD2∵6700:0000')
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
    '505::ead2∵95 44:7000', '∵95447000', '95447000•', '44:70 00.', '44:7000·0', '44:7000⋅0']) {
    assert.equal(parseIpt(input, now), target, input)
  }
  assert.equal(eventStamp(target, now), '9544:7000')
  assert.equal(eventStamp(target - 1, now), '9544:6FFF')
  assert.equal(eventStamp(parseIpt('44:', now), now), '9544:0000')
  assert.equal(hexAt(parseIpt('ED•3', now)).slice(14, 17), 'ED3')
  assert.equal(eventStamp(parseIpt('3:59 ipt', now), now), '9543:5900')
  assert.equal(eventStamp(parseIpt('aB:cDeF', now), now), '95AB:CDEF')
  assert.equal(eventStamp(parseIpt(':01', parseIpt('44:FE', now)), now), '9545:0100')
  assert.equal(eventStamp(parseIpt(':FE', parseIpt('44:02', now)), now), '9543:FE00')
  assert.equal(eventStamp(parseIpt('00:01', parseIpt('95FF:FF', now)), now), '9600:0100')
  assert.ok(parseIpt(wallTime(hexAt(0)), 0) <= 0)
})

test('eventStamp switches to und∵dec for distant dates while preserving novs across nearby rollovers', () => {
  assert.equal(eventStamp(Date.UTC(1970, 0, 1), now), '3C23:170F')
  assert.equal(eventStamp(Date.UTC(2100, 0, 1), now), 'EAD3∵0785')
  assert.equal(eventStamp(Date.UTC(1900, 0, 1), now), 'EAD1∵CE9F')
  // Across the EAD2→EAD3 boundary, a nearby event keeps dec:nov precision,
  // while an event in the same und more than half an und away shows und∵dec.
  const lateEad2 = parseIpt('EAD2∵FFF8:0000', Date.UTC(2095, 0, 1))
  const earlyEad3 = parseIpt('EAD3∵0002:8C00', lateEad2)
  const earlyEad2 = parseIpt('EAD2∵0100:1234', Date.UTC(1932, 0, 1))
  assert.equal(eventStamp(earlyEad3, lateEad2), '0002:8C00')
  assert.equal(eventStamp(earlyEad2, lateEad2), 'EAD2∵0100')
  assert.equal(eventStamp(parseIpt('EAD3∵0785', now), now), 'EAD3∵0785')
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
  assert.equal(duration(a, b), '200·')
  assert.equal(duration(b, a), '−200·')
  assert.equal(duration(a, a + 1), '0·')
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

test('intervals use a trailing nov mark only below one dec', () => {
  const start = parseIpt('9544:A750', now)
  for (const [stamp, expected] of [
    ['9544:A750', '0·'],
    ['9544:A75F', 'F·'],
    ['9544:A760', '10·'],
    ['9544:A7E5', '95·'],
    ['9545:A74F', 'FFFF·'],
    ['9545:A750', '1:0000'],
    ['9545:A7EA', '1:009A'],
    ['9554:A750', '10:0000'],
  ]) {
    const end = parseIpt(stamp, now)
    const negative = end === start ? expected : '−' + expected
    assert.equal(eventStamp(end, now), stamp)
    assert.equal(duration(start, end), expected)
    assert.equal(duration(end, start), negative)
    assert.equal(countdown(start, end).text, expected)
    assert.equal(countdown(end, start).text, negative)
  }
})

test('copied readings omit the trailing mark and version, and round trip', () => {
  const hex = '0505EAD2954467B5'
  for (const [compact, expected] of [[true, '9544:67B5'], [false, '505∷EAD2∵9544:67B5']]) {
    assert.equal(wallTime(hex, compact), expected)
    assert.equal(eventStamp(parseIpt(expected, now), now), '9544:67B5')
  }
})

test('countdowns tick relative to each event, including within a wall nov', () => {
  const base = parseIpt(':70', now)
  const first = base + 200
  const second = base + 790
  assert.deepEqual(countdown(base, first), { text: '1·', next: first })
  assert.deepEqual(countdown(base, second), { text: '1·', next: second })
  assert.equal(countdown(first - 1, first).text, '1·')
  assert.equal(countdown(first, first).text, '0·')
  assert.equal(countdown(first, second).text, '1·')
  assert.equal(countdown(nextNov(base), first).text, '0·')
  assert.equal(countdown(first, first).next, first + 1203)
  assert.equal(countdown(first + 1203, first).text, '−1·')
  assert.equal(duration(first, first + 1100), '0·')
  assert.equal(duration(first, first + 1203), '1·')
})

test('absolute IPT countdowns stay aligned and fractional schedules never accumulate drift', () => {
  const start = parseIpt(':70', now)
  const end = parseIpt(':72', now)
  assert.deepEqual(countdown(start, end), { text: '200·', next: nextNov(start) })
  for (const target of [end, end + 319, -14829340001]) {
    let ms = target - 500000
    for (let i = 0; i < 1000; ++i) {
      const { text, next } = countdown(ms, target)
      assert.ok(next > ms && next - ms <= 1203)
      assert.equal(countdown(next - 1, target).text, text)
      assert.notEqual(countdown(next, target).text, text)
      if (target === end) assert.equal(next, nextNov(ms))
      ms = next
    }
  }
})

test('event imports preserve existing events and skip repeats', () => {
  const event = { id: 'a', name: 'Old', start: now, end: null }
  const newer = { ...event, name: 'New' }
  const merged = mergeEvents([event], [event, newer])
  assert.equal(merged.length, 2)
  assert.deepEqual(merged[0], event)
  assert.notEqual(merged[1].id, event.id)
  assert.deepEqual(mergeEvents(merged, [event, newer]), merged)
})

test('countdownBlock schedules prefix boundaries and reel phase across sign and block rollovers', () => {
  const targets = [parseIpt(':70', now), parseIpt(':70', now) + 319, -14829340001]
  for (const target of targets) {
    const anchor = eventAnchor(target)
    for (const startMs of [
      target - Math.round(65538 * novMs),
      target - Math.round(258 * novMs),
      target - Math.round(18 * novMs),
      target - Math.round(3 * novMs),
      target + Math.round(14 * novMs),
      target + Math.round(254 * novMs),
      target + Math.round(65534 * novMs),
    ]) {
      let blockAt = startMs
      let blk = countdownBlock(countAt(blockAt), anchor)
      for (let dt = 0; dt < 5000; dt += 37) {
        const ms = startMs + dt
        if (ms >= blk.next) {
          blockAt = ms
          blk = countdownBlock(countAt(blockAt), anchor)
        }
        const expected = countdown(ms, target).text
        const elapsed = ms - blockAt
        let d1 = '', d0 = 0
        if (blk.dir !== 0) {
          const k0 = blk.dir < 0 ? 15 - blk.d0 : blk.d0
          const s0 = Math.floor((((k0 + blk.frac) * novMs + elapsed) % (16 * novMs)) / novMs) & 15
          d0 = blk.dir < 0 ? 15 - s0 : s0
          if (blk.d1 !== null) {
            const k1 = blk.dir < 0 ? 15 - blk.d1 : blk.d1
            const s1 = Math.floor((((k1 * 16 + k0 + blk.frac) * novMs + elapsed) % (256 * novMs)) / (16 * novMs)) & 15
            d1 = (blk.dir < 0 ? 15 - s1 : s1).toString(16)
          }
        }
        const mark = blk.hi.includes(':') ? '' : '·'
        const actual = blk.hi + (d1 + d0.toString(16)).toUpperCase() + mark
        if (actual !== expected) {
          assert.ok(actual === countdown(ms - 1, target).text || actual === countdown(ms + 1, target).text)
        }
      }
    }
  }
})
