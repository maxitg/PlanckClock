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
  return prefix + hex.slice(8, 12) + ':' + hex.slice(12, 16)
}

export function eventStamp(ms) {
  return wallTime(hexAt(ms), true)
}

// Absolute positions between digits in the zero-padded 52-place register.
const anchors = { '∷': 4, '∵': 8, ':': 12, '·': 16 }
const hexPlace = digits => 1n << BigInt(4 * digits)
const nov = hexPlace(36)

export const novMs = Number((nov * calibration.ticksPerMsDenominator * 1_000_000n) / calibration.ticksPerMsNumerator) / 1_000_000

// First representable millisecond at or after the specified Planck count.
function millisecondAt(ticks) {
  const { unixEpoch, ticksPerMsNumerator: n, ticksPerMsDenominator: d } = calibration
  const delta = (ticks - unixEpoch) * d
  return Number((delta > 0n ? delta + n - 1n : delta) / n)
}

export function parseIpt(input, referenceMs) {
  const text = input.toUpperCase().replaceAll(/\s/g, '')
    .replace(new RegExp('IPT(V' + calibration.version + ')?$'), '')
    .replaceAll(/[.•⋅]/g, '·').replaceAll('::', '∷')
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
  const ms = millisecondAt(target)
  if (!Number.isSafeInteger(ms) || ms < -62135596800000 || ms >= 253402300800000) return null
  return ms
}

// Recover the exact boundary for whole-nov IPT inputs saved at the first
// millisecond inside a nov. Other instants retain their fractional offset.
function eventCount(ms) {
  const ticks = countAt(ms)
  const boundary = ticks - ticks % nov
  return countAt(ms - 1) < boundary ? boundary : ticks
}

export function eventAnchor(ms) {
  return eventCount(ms)
}

function formatNovs(delta) {
  const novs = (delta < 0n ? -delta : delta).toString(16).toUpperCase().padStart(5, '0')
  return (delta < 0n ? '−' : '') + novs.slice(0, -4) + ':' + novs.slice(-4)
}

export function duration(from, to) {
  return formatNovs((eventCount(to) - eventCount(from)) / nov)
}

export function nextNov(ms) {
  return millisecondAt((countAt(ms) / nov + 1n) * nov)
}

// The last positive tick lasts until the event. Zero begins at that
// instant, and negative values count complete novs elapsed since then.
export function countdownFrom(nowTicks, anchor) {
  const delta = anchor - nowTicks
  const remaining = delta > 0n ? (delta + nov - 1n) >> 144n : -((-delta) >> 144n)
  return {
    text: formatNovs(remaining),
    next: millisecondAt(anchor - ((remaining - 1n) << 144n)),
  }
}

export function countdown(now, target) {
  return countdownFrom(countAt(now), eventCount(target))
}

// Block state for compositor-driven countdown reels (last two hex nov digits).
export function countdownBlock(nowTicks, anchor) {
  const delta = anchor - nowTicks
  const remaining = delta > 0n ? (delta + nov - 1n) >> 144n : -((-delta) >> 144n)
  const text = formatNovs(remaining)
  const hi = text.slice(0, -2)
  if (remaining === 0n) {
    const next = millisecondAt(anchor + nov)
    return { hi, d1: 0, d0: 0, dir: 0, frac: 0, text, next, nextNov: next }
  }
  const absR = remaining > 0n ? remaining : -remaining
  const d0 = Number(absR & 15n)
  const d1 = Number((absR >> 4n) & 15n)
  const dir = remaining > 0n ? -1 : 1
  const novStart = remaining > 0n ? anchor - (remaining << 144n) : anchor + (absR << 144n)
  const frac = Number(nowTicks - novStart) / Number(nov)
  const next = remaining > 0n
    ? (remaining >= 0x100n
        ? millisecondAt(anchor - (((remaining & ~0xFFn) - 1n) << 144n))
        : millisecondAt(anchor))
    : millisecondAt(anchor + (((absR & ~0xFFn) + 0x100n) << 144n))
  return {
    hi, d1, d0, dir, frac, text, next,
    nextNov: millisecondAt(anchor - ((remaining - 1n) << 144n)),
  }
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
