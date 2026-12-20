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
  const { unixEpoch, ticksPerMsNumerator, ticksPerMsDenominator } = calibration
  const count = unixEpoch * ticksPerMsDenominator + BigInt(ms) * ticksPerMsNumerator
  return count / ticksPerMsDenominator
}

export function hexAt(ms) {
  return countAt(ms).toString(16).toUpperCase().padStart(52, '0')
}

export function wallTime(hex) {
  return hex.slice(0, 4) + '∷' + hex.slice(4, 8) + '∵' +
    hex.slice(8, 12) + ':' + hex.slice(12, 16) + '•'
}

// Decimal Earth time is for inputs only. Persist instants as Unix milliseconds.
export function localInput(ms) {
  const d = new Date(ms)
  const two = n => String(n).padStart(2, '0')
  return String(d.getFullYear()).padStart(4, '0') + '-' + two(d.getMonth() + 1) +
    '-' + two(d.getDate()) + 'T' + two(d.getHours()) + ':' + two(d.getMinutes())
}

export function parseLocal(input) {
  const ms = Date.parse(input)
  // Reject nonexistent local times that Date silently moves past a DST gap.
  if (!Number.isFinite(ms) || localInput(ms) !== input) return null
  return ms
}

export function timeLeft({ start, end }, now) {
  const active = end !== null && start <= now && now < end
  const target = now < start ? start : end ?? start
  const delta = target - now
  const seconds = Math.abs(Math.ceil(delta / 1000))
  if (seconds === 0) return 'Now'
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor(seconds / 3600) % 24
  const minutes = Math.floor(seconds / 60) % 60
  const duration = days ? `${days}d ${hours}h` :
    hours ? `${hours}h ${minutes}m` :
    minutes ? `${minutes}m ${seconds % 60}s` : `${seconds}s`
  if (active) return `${duration} left`
  return delta < 0 ? `${duration} ago` : `In ${duration}`
}
