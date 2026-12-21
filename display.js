import { novMs, places, wallTime } from './clock.js'

export function clockCaption(compact, fine) {
  if (compact) return fine ? 'Counting Planck intervals' : ''
  return fine ? 'Planck intervals since the Big Bang' : 'Time since the Big Bang'
}

// Monoline drawings from Sixteen digits on the Planck clock (30 × 40 cells).
// The six extra digits follow Michael De Vlieger’s Hexadecimal Argam.
export const argam = {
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

export const dots = [
  [[-6, -6], [6, -6], [-6, 6], [6, 6]],
  [[-6, -6], [6, -6], [0, 6]],
  [[0, -6], [0, 6]],
  [[0, 0]],
]

// Keep readings as selectable hex text. Only these runs use the Argam font.
export function iptText(text) {
  const span = document.createElement('span')
  span.className = 'ipt'
  span.textContent = text
  return span
}

function mark(group, x = 23) {
  if (group < 0) return ''
  const pattern = dots[group % 4]
  const circles = pattern.map(([cx, cy]) =>
    `<circle cx="${cx}" cy="${cy}" r="${pattern.length === 1 ? 4 : 3.1}"/>`)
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
  // Each separator precedes its group; doz has none because no higher digit is shown.
  container.innerHTML = places.slice(0, 4).map((name, index) => {
    return `<div class="group" aria-hidden="true">
      <svg viewBox="${index ? '0 0 176 40' : '46 0 130 40'}">
        ${[46, 78, 114, 146].map(x => `<path class="numeral" transform="translate(${x})"/>`).join('')}
        ${mark(index - 1)}
      </svg>
      <span>${name}</span>
    </div>`
  }).join('')
  const paths = [...container.querySelectorAll('.numeral')]
  const [, , dec, nov] = container.querySelectorAll('.group svg')
  let previous = ''
  let previousMode
  let previousCompact = false
  let previousLabel = ''
  return (hex, mode, compact) => {
    const visible = hex.slice(0, 16)
    if (compact !== previousCompact) {
      // Let the two halves meet at the colon, with 23 units of space
      // between it and each 130-unit run of digits.
      dec.setAttribute('viewBox', compact ? '46 0 153 40' : '0 0 176 40')
      nov.setAttribute('viewBox', compact ? '23 0 153 40' : '0 0 176 40')
      previousCompact = compact
    }
    if (visible[0] !== previous[0]) {
      const padded = visible[0] === '0'
      container.classList.toggle('padded', padded)
      paths[0].ownerSVGElement.setAttribute('viewBox', padded ? '78 0 98 40' : '46 0 130 40')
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
    if (label !== previousLabel) {
      previousLabel = label
      container.setAttribute('aria-label', label)
    }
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

const cellW = 60
const cellH = 80

// Exact exposure trapezoid keyframes over one 16-digit cycle `period = 16 * stepMs`
// for a trailing frame window of length `frameMs`.
// Returns `{ baseOpacity, keyframes }` where `baseOpacity` is the constant
// equal-weight contribution from complete cycles (`16 * k * stepMs / frameMs`)
// and `keyframes` gives digit 0's partial-cycle opacity vs cycle phase in [0, 1].
export function exposureKeyframes(stepMs, frameMs) {
  if (!(stepMs > 0) || !(frameMs > 0)) throw new RangeError('Expected positive durations')
  const period = 16 * stepMs
  const fullCycles = Math.floor(frameMs / period)
  const baseOpacity = (fullCycles * period) / frameMs
  const r = frameMs - fullCycles * period
  if (r <= 1e-12) return { baseOpacity: 1, keyframes: null }
  const maxW = Math.min(stepMs, r) / frameMs
  if (r <= stepMs) {
    return {
      baseOpacity,
      keyframes: [
        { offset: 0, opacity: 0 },
        { offset: r / period, opacity: maxW },
        { offset: stepMs / period, opacity: maxW },
        { offset: (stepMs + r) / period, opacity: 0 },
        { offset: 1, opacity: 0 },
      ],
    }
  }
  if (stepMs + r <= period) {
    return {
      baseOpacity,
      keyframes: [
        { offset: 0, opacity: 0 },
        { offset: stepMs / period, opacity: maxW },
        { offset: r / period, opacity: maxW },
        { offset: (stepMs + r) / period, opacity: 0 },
        { offset: 1, opacity: 0 },
      ],
    }
  }
  const wrap = stepMs + r - period
  const wrapW = wrap / frameMs
  return {
    baseOpacity,
    keyframes: [
      { offset: 0, opacity: wrapW },
      { offset: wrap / period, opacity: wrapW },
      { offset: stepMs / period, opacity: maxW },
      { offset: r / period, opacity: maxW },
      { offset: 1, opacity: wrapW },
    ],
  }
}

function buildSpriteUrls(mode) {
  const glyphCanvases = Array.from({ length: 16 }, (_, d) => {
    const c = document.createElement('canvas')
    c.width = cellW
    c.height = cellH
    const ctx = c.getContext('2d')
    ctx.scale(2, 2)
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.strokeStyle = '#e0f8ff'
    ctx.lineWidth = 3.8
    ctx.stroke(new Path2D(glyph('0123456789ABCDEF'[d], mode)))
    return c
  })
  const evenCell = document.createElement('canvas')
  evenCell.width = cellW
  evenCell.height = cellH
  const ectx = evenCell.getContext('2d')
  ectx.globalCompositeOperation = 'lighter'
  ectx.globalAlpha = 1 / 16
  for (let d = 0; d < 16; d++) ectx.drawImage(glyphCanvases[d], 0, 0)

  const evenStrip = document.createElement('canvas')
  evenStrip.width = 260
  evenStrip.height = 80
  const sctx = evenStrip.getContext('2d')
  for (const x of [0, 64, 136, 200]) sctx.drawImage(evenCell, x, 0)

  return {
    glyphs: glyphCanvases.map(c => c.toDataURL()),
    even: evenCell.toDataURL(),
    evenStrip: evenStrip.toDataURL(),
  }
}

export function supportsCompositedFractions() {
  return typeof CSS !== 'undefined' && Boolean(CSS.supports?.('mix-blend-mode', 'plus-lighter')) &&
    typeof Element !== 'undefined' && 'animate' in Element.prototype
}

function makeCanvasFractions(container) {
  container.innerHTML = places.slice(4).map((_, index) => `
    <div class="fraction">
      <svg viewBox="0 0 46 40">${mark(index + 3)}</svg>
      <canvas width="260" height="80"></canvas>
    </div>`).join('')
  const contexts = [...container.querySelectorAll('canvas')].map(canvas => {
    const ctx = canvas.getContext('2d')
    ctx.globalCompositeOperation = 'lighter'
    return ctx
  })
  const cellX = [0, 64, 136, 200]
  const steps = Array.from({ length: 36 }, (_, i) => 16n ** BigInt(35 - i))
  const previous = []
  let tiles, evenTile, previousMode

  function buildTiles(mode) {
    const list = Array.from({ length: 16 }, (_, d) => {
      const c = document.createElement('canvas')
      c.width = cellW
      c.height = cellH
      const ctx = c.getContext('2d')
      ctx.scale(2, 2)
      ctx.lineJoin = ctx.lineCap = 'round'
      ctx.strokeStyle = '#e0f8ff'
      ctx.lineWidth = 3.8
      ctx.stroke(new Path2D(glyph('0123456789ABCDEF'[d], mode)))
      return c
    })
    const avg = document.createElement('canvas')
    avg.width = cellW
    avg.height = cellH
    const actx = avg.getContext('2d')
    actx.globalCompositeOperation = 'lighter'
    actx.globalAlpha = 1 / 16
    for (const tile of list) actx.drawImage(tile, 0, 0)
    return { list, avg }
  }

  return {
    composited: false,
    still(mode) { this.draw(0n, 16n ** 36n, mode) },
    draw(from, to, mode) {
      if (to <= from) return
      if (mode !== previousMode) {
        previousMode = mode
        previous.length = 0
        ;({ list: tiles, avg: evenTile } = buildTiles(mode))
      }
      for (let i = 0; i < 36; i++) {
        const step = steps[i]
        const weights = to - from > step * 4096n ? even : exposure(from, to, step)
        if (previous[i] === weights) continue
        previous[i] = weights
        const ctx = contexts[i >> 2]
        const dx = cellX[i & 3]
        ctx.clearRect(dx, 0, cellW, cellH)
        if (weights === even) {
          ctx.globalAlpha = 1
          ctx.drawImage(evenTile, dx, 0)
        } else {
          for (let d = 0; d < 16; d++) {
            if (!weights[d]) continue
            ctx.globalAlpha = weights[d]
            ctx.drawImage(tiles[d], dx, 0)
          }
        }
      }
    },
    stop() {},
    setMode() {},
  }
}

export function makeFractions(container) {
  if (!supportsCompositedFractions()) return makeCanvasFractions(container)
  // Places 0, 1, 2 use compositor-driven WAAPI opacity animations over pre-rendered
  // glyph layers with additive blending (`plus-lighter`), matching the exact frame
  // exposure trapezoid with zero per-frame JS or canvas rasterization.
  // Place 3 (`18.34 us/step`, <0.3/255 deviation at 60Hz) and places 4..35 use the
  // pre-blended equal-weight average image.
  const cellBoxes = [0, 64, 136, 200].map((x, idx) => {
    const left = (x / 260 * 100).toFixed(4)
    const width = (60 / 260 * 100).toFixed(4)
    const imgs = idx < 3
      ? Array.from({ length: 16 }, () => '<img class="flayer" alt="">').join('') + '<img class="flayer feven" alt="" hidden>'
      : '<img class="fstatic" alt="">'
    return `<div class="fcell" style="left:${left}%;width:${width}%">${imgs}</div>`
  }).join('')
  container.innerHTML = places.slice(4).map((_, index) => {
    const body = index === 0
      ? `<div class="fgroup">${cellBoxes}</div>`
      : `<img class="fstrip" alt="" width="260" height="80">`
    return `<div class="fraction"><svg viewBox="0 0 46 40">${mark(index + 3)}</svg>${body}</div>`
  }).join('')

  const cells = [...container.querySelectorAll('.fcell')].map(el => [...el.querySelectorAll('img')])
  const strips = [...container.querySelectorAll('.fstrip')]
  const cache = new Map()
  const anims = []
  let previousMode
  let activeFrameMs = 0

  function setMode(mode) {
    if (mode === previousMode) return
    previousMode = mode
    let sprites = cache.get(mode)
    if (!sprites) {
      sprites = buildSpriteUrls(mode)
      cache.set(mode, sprites)
    }
    for (let i = 0; i < 3; i++) {
      for (let d = 0; d < 16; d++) cells[i][d].src = sprites.glyphs[d]
      cells[i][16].src = sprites.even
    }
    cells[3][0].src = sprites.even
    for (const strip of strips) strip.src = sprites.evenStrip
  }

  function stop() {
    for (const anim of anims) anim.cancel()
    anims.length = 0
    activeFrameMs = 0
  }

  function start(count, mode, frameMs = 1000 / 60, timelineTime = document.timeline?.currentTime) {
    setMode(mode)
    stop()
    activeFrameMs = frameMs
    const periodMs0 = novMs
    for (let i = 0; i < 3; i++) {
      const periodMs = periodMs0 / (16 ** i)
      const stepMs = periodMs / 16
      const shift = BigInt(4 * (36 - i))
      const periodMask = (1n << shift) - 1n
      const phaseFraction = Number(count & periodMask) / Number(1n << shift)
      const phaseMs = phaseFraction * periodMs
      const { baseOpacity, keyframes } = exposureKeyframes(stepMs, frameMs)
      const evenEl = cells[i][16]
      evenEl.hidden = baseOpacity <= 0
      if (baseOpacity > 0) evenEl.style.opacity = String(baseOpacity)
      if (!keyframes) {
        for (let d = 0; d < 16; d++) cells[i][d].style.opacity = '0'
        continue
      }
      for (let d = 0; d < 16; d++) {
        const startPhase = ((phaseMs - d * stepMs) % periodMs + periodMs) % periodMs
        const anim = cells[i][d].animate(keyframes, {
          duration: periodMs,
          delay: -startPhase,
          iterations: Infinity,
          easing: 'linear',
        })
        if (typeof timelineTime === 'number') anim.startTime = timelineTime
        anims.push(anim)
      }
    }
  }

  return {
    composited: true,
    // A full nov gives all glyphs equal exposure without starting animations.
    still(mode) { start(0n, mode, novMs) },
    start,
    setMode,
    stop,
    get frameMs() { return activeFrameMs },
  }
}
