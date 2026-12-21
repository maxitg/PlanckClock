import { places, wallTime } from './clock.js'

export function clockCaption(compact, fine) {
  if (compact) return fine ? 'Counting Planck intervals' : ''
  return fine ? 'Planck intervals since the Big Bang' : 'Time since the Big Bang'
}

// Monoline drawings from Sixteen digits on the Planck clock (30 × 40 cells).
// The six extra digits follow Michael De Vlieger’s Hexadecimal Argam.
const argam = {
  0: "M15 3C2 3 2 37 15 37S28 3 15 3Z",
  1: "M7 10L16 3V37M7 37H25",
  2: "M5 11C8 -2 28 1 24 15C23 19 19 23 5 37H25",
  3: "M6 8C11 0 24 2 24 11Q24 19 13 19C31 18 27 37 15 37Q8 37 5 31",
  4: "M20 37V3L3 26H26",
  5: "M24 3H8L6 19C14 13 25 16 25 26C25 38 11 41 5 32",
  6: "M22 3C12 8 5 17 5 26C5 41 25 41 25 27S6 14 5 26",
  7: "M5 3H25Q14 20 10 37",
  8: "M15 19C-1 13 7 3 15 3S31 13 15 19C-2 25 5 37 15 37S32 25 15 19Z",
  9: "M8 37C18 32 25 23 25 14C25 -1 5 -1 5 13S24 26 25 14",
  A: "M25 29C22 42 2 39 6 25C7 21 11 17 25 3H5",
  B: "M25 3H5Q9 20 21 37",
  C: "M4 4C12 9 21 24 21 31A6 6 0 0 1 9 31C9 24 18 9 26 4",
  D: "M9 3C19 8 25 18 25 27C25 41 5 40 5 26S24 15 25 27",
  E: "M24 8C18 0 6 2 6 11Q6 19 17 19C-1 18 3 37 15 37Q22 37 25 31",
  F: "M21 37C11 32 5 22 5 13C5 -1 25 0 25 14S6 25 5 13",
}

const letters = {
  A: 'M4 37L15 3L26 37M8 26H22',
  B: 'M6 3V37H16C29 37 29 20 16 20H6M16 20C28 20 28 3 16 3H6',
  C: 'M25 10C22 -2 4 -1 4 20S22 42 25 30',
  D: 'M6 3V37H13C30 37 30 3 13 3Z',
  E: 'M25 3H6V37H25M6 19H22',
  F: 'M25 3H6V37M6 19H22',
}

const dots = [
  [[-6, -6], [6, -6], [-6, 6], [6, 6]],
  [[-6, -6], [6, -6], [0, 6]],
  [[0, -6], [0, 6]],
  [[0, 0]],
]

function mark(group, x = 154) {
  if (group === 12) return ''
  const pattern = dots[group % 4]
  const circles = pattern.map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="${pattern.length === 1 ? 4 : 3.1}"/>`)
  const bars = ['M-10 14H10', 'M-10 19H10'].slice(0, Math.floor(group / 4))
  return `<g class="mark" transform="translate(${x} 20)">${circles.join('')}
    <path d="${bars.join(' ')}" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></g>`
}

export function numeralKey() {
  return ['dess', 'ell', 'zen', 'thise', 'zeff', 'trick'].map((name, i) => {
    const digit = 'ABCDEF'[i]
    return `<div><svg viewBox="0 0 30 40" aria-hidden="true">
      <path class="numeral" d="${argam[digit]}"/></svg><b>${digit}</b> ${name}</div>`
  }).join('')
}

function glyph(digit, mode) {
  return mode === 'hex' ? letters[digit] ?? argam[digit] : argam[digit]
}

export function makeDisplay(container) {
  // Crop the padding cell from the left edge, never a significant digit.
  container.innerHTML = places.slice(0, 4).map((name, index) => {
    return `<div class="group" aria-hidden="true">
      <svg viewBox="0 0 176 40">
        ${[0, 32, 68, 100].map(x => `<path class="numeral" transform="translate(${x})"/>`).join('')}
        ${mark(index)}
      </svg>
      <span>${name}</span>
    </div>`
  }).join('')
  const paths = [...container.querySelectorAll('.numeral')]
  const [, , dec, nov] = container.querySelectorAll('.group svg')
  let previous = ''
  let previousMode
  let previousCompact = false
  return (hex, mode, compact) => {
    const visible = hex.slice(0, 16)
    if (compact !== previousCompact) {
      // Let the two halves meet at the colon, with 24 units of space
      // between it and each 130-unit run of digits.
      dec.setAttribute('viewBox', compact ? '0 0 154 40' : '0 0 176 40')
      nov.setAttribute('viewBox', compact ? '-24 0 154 40' : '0 0 176 40')
      previousCompact = compact
    }
    if (visible[0] !== previous[0]) {
      const padded = visible[0] === '0'
      container.classList.toggle('padded', padded)
      paths[0].ownerSVGElement.setAttribute('viewBox', padded ? '32 0 144 40' : '0 0 176 40')
      paths[0].style.display = padded ? 'none' : ''
    }
    if (visible !== previous || previousMode !== mode) {
      paths.forEach((path, index) => {
        const digit = visible[index]
        if (digit === previous[index] && previousMode === mode) return
        path.setAttribute('d', glyph(digit, mode))
      })
      previous = visible
      previousMode = mode
    }
    const label = wallTime(hex, compact)
    if (label !== container.getAttribute('aria-label')) container.setAttribute('aria-label', label)
  }
}

const even = Array(16).fill(1 / 16)

// Fraction of [from, to) spent showing each glyph. A whole cycle adds
// exactly one step per glyph. Only the two partial cycles need inspection.
export function exposure(from, to, step) {
  const span = to - from
  if (span <= 0n) throw new RangeError('Expected a positive exposure')
  const period = 16n * step
  const base = (span / period) * step
  const left = from % period
  const right = left + span % period
  function overlap(x) {
    const lo = left > x ? left : x
    const hi = right < x + step ? right : x + step
    return hi > lo ? hi - lo : 0n
  }
  return even.map((_, digit) => {
    const x = BigInt(digit) * step
    return Number(base + overlap(x) + overlap(x + period)) / Number(span)
  })
}

export function makeFractions(container) {
  container.innerHTML = places.slice(4).map((_, index) => `
    <div class="fraction">
      <canvas width="260" height="80"></canvas>
      <svg viewBox="0 0 46 40">${mark(index + 4, 24)}</svg>
    </div>`).join('')
  const contexts = [...container.querySelectorAll('canvas')].map(canvas => {
    const ctx = canvas.getContext('2d')
    ctx.scale(2, 2)
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.strokeStyle = '#e0f8ff'
    ctx.lineWidth = 3.8
    ctx.globalCompositeOperation = 'lighter'
    return ctx
  })
  const steps = Array.from({ length: 36 }, (_, i) => 16n ** BigInt(35 - i))
  const previous = []
  let paths, previousMode
  return (from, to, mode) => {
    if (to <= from) return
    if (mode !== previousMode) {
      previousMode = mode
      previous.length = 0
      paths = [...'0123456789ABCDEF'].map(d => new Path2D(glyph(d, mode)))
    }
    for (const [i, step] of steps.entries()) {
      // A partial cycle contributes less than 1/4096 of the exposure here,
      // far below one 8-bit alpha level. Reuse the blended glyph.
      const weights = to - from > step * 4096n ? even : exposure(from, to, step)
      if (previous[i] === weights) continue
      previous[i] = weights
      const ctx = contexts[Math.floor(i / 4)]
      ctx.save()
      ctx.translate([0, 32, 68, 100][i % 4], 0)
      ctx.clearRect(0, 0, 30, 40)
      weights.forEach((weight, digit) => {
        if (!weight) return
        ctx.globalAlpha = weight
        ctx.stroke(paths[digit])
      })
      ctx.restore()
    }
  }
}
