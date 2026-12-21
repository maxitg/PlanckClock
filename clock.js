// Calibration versions identify the conversion, independently of the UI.
// v1 keeps every decimal in the published rate, including the fractional tick.
export const calibration = Object.freeze({
  version: 1,
  unixEpoch: 8071833529780809902742760646451040575040216335127996084558318n,
  ticksPerMsNumerator: 185488921611077614362073522501613984835872810662879n,
  ticksPerMsDenominator: 10_000_000_000n,
})

export const places = [
  'doz', 'und', 'dec', 'nov',
  'oct', 'sept', 'sext', 'quint',
  'quad', 'tri', 'bi', 'myr',
  'unit',
]

// Divide only after adding the epoch so dates before 1970 also round down.
export function countAt(ms) {
  return countAtMicros(BigInt(ms) * 1000n)
}

export function countAtMicros(micros) {
  const { unixEpoch, ticksPerMsNumerator, ticksPerMsDenominator } = calibration
  const denominator = ticksPerMsDenominator * 1000n
  return (unixEpoch * denominator + BigInt(micros) * ticksPerMsNumerator) / denominator
}

export function hexAt(ms) {
  return countAt(ms).toString(16).toUpperCase().padStart(52, '0')
}

export function wallTime(hex, compact = false) {
  const prefix = compact ? '' : hex.slice(0, 4).replace(/^0+/, '') + '∷' + hex.slice(4, 8) + '∵'
  return prefix + hex.slice(8, 12) + ':' + hex.slice(12, 16) + '•'
}

export function eventStamp(ms) {
  return wallTime(hexAt(ms), true).slice(0, -1)
}

// Absolute positions between digits in the zero-padded 52-place register.
const anchors = { '∷': 4, '∵': 8, ':': 12, '•': 16 }
const hexPlace = digits => 1n << BigInt(4 * digits)

export function parseIpt(input, referenceMs) {
  const text = input.toUpperCase().replaceAll(/\s/g, '')
    .replace(new RegExp('IPT(V' + calibration.version + ')?$'), '')
    .replaceAll(/[.·]/g, '•').replaceAll('::', '∷')
  let first
  let digits = ''
  for (const char of text) {
    if (/[0-9A-F]/.test(char)) {
      digits += char
    } else if (char in anchors) {
      const offset = anchors[char] - digits.length
      if (first !== undefined && first !== offset) return null
      first = offset
    } else return null
  }
  if (!digits || first === undefined || first < 0) return null
  const after = first + digits.length
  // A third sub-nov place is shorter than a browser millisecond.
  if (after > 18) return null

  const unit = hexPlace(52 - after)
  const period = hexPlace(52 - first)
  const base = BigInt('0x' + digits) * unit
  // The supplied digits describe an interval. Choose the nearest occurrence
  // (ties go forward), then clear the less significant places.
  const now = countAt(referenceMs)
  const periods = (now - base + (period - unit + 1n) / 2n) / period
  const target = base + periods * period
  const { unixEpoch, ticksPerMsNumerator: n, ticksPerMsDenominator: d } = calibration
  const delta = (target - unixEpoch) * d
  // Round up to the first millisecond inside this interval, even before 1970.
  const ms = Number((delta > 0n ? delta + n - 1n : delta) / n)
  if (!Number.isSafeInteger(ms) || ms < -62135596800000 || ms >= 253402300800000) return null
  return ms
}

// Subtract the displayed novs. Flooring the difference in milliseconds
// instead can lose a nov when the two IPT boundaries round differently.
export function duration(from, to) {
  const delta = (countAt(to) >> 144n) - (countAt(from) >> 144n)
  const novs = (delta < 0n ? -delta : delta).toString(16).toUpperCase().padStart(5, '0')
  return (delta < 0n ? '−' : '') + novs.slice(0, -4) + ':' + novs.slice(-4)
}

// Decimal Earth time is for inputs only. Persist instants as Unix milliseconds.
export function localInput(ms) {
  const d = new Date(ms)
  const two = n => String(n).padStart(2, '0')
  return String(d.getFullYear()).padStart(4, '0') + '-' + two(d.getMonth() + 1) +
    '-' + two(d.getDate()) + 'T' + two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds())
}

export function parseLocal(input) {
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(input)) input += ':00'
  const ms = Date.parse(input)
  // Reject nonexistent local times that Date silently moves past a DST gap.
  if (!Number.isFinite(ms) || localInput(ms) !== input) return null
  return ms
}
