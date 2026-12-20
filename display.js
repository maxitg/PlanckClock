import { places, wallTime } from './clock.js'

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

function mark(group) {
  if (group === 12) return ''
  const pattern = dots[group % 4]
  const circles = pattern.map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="${pattern.length === 1 ? 4 : 3.1}"/>`)
  const bars = ['M-10 14H10', 'M-10 19H10'].slice(0, Math.floor(group / 4))
  return `<g class="mark" transform="translate(154 20)">${circles.join('')}
    <path d="${bars.join(' ')}" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></g>`
}

export function numeralKey() {
  return ['dess', 'ell', 'zen', 'thise', 'zeff', 'trick'].map((name, i) => {
    const digit = 'ABCDEF'[i]
    return `<div><svg viewBox="0 0 30 40" aria-hidden="true">
      <path class="numeral" d="${argam[digit]}"/></svg><b>${digit}</b> ${name}</div>`
  }).join('')
}

// Build a stable layout once. A tick usually changes just the last path.
export function makeDisplay(container, { full = false } = {}) {
  const groups = full ? places : places.slice(0, 4)
  container.innerHTML = groups.map((name, index) => `
    <div class="group" aria-hidden="true">
      <svg viewBox="0 0 176 40">
        ${[0, 32, 68, 100].map(x => `<path class="numeral" transform="translate(${x})"/>`).join('')}
        ${mark(index)}
      </svg>
      <span>${name}</span>
    </div>`).join('')
  const paths = [...container.querySelectorAll('.numeral')]
  let previous = ''
  let previousMode
  return (hex, mode) => {
    const visible = hex.slice(0, paths.length)
    if (visible === previous && previousMode === mode) return
    paths.forEach((path, index) => {
      const digit = visible[index]
      if (digit === previous[index] && previousMode === mode) return
      const glyph = mode === 'hex' ? letters[digit] ?? argam[digit] : argam[digit]
      path.setAttribute('d', glyph)
    })
    container.setAttribute('aria-label', full ? hex : wallTime(hex))
    previous = visible
    previousMode = mode
  }
}
