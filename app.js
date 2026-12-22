import { calibration, countAtMicros, hexAt, nextNov } from './clock.js'
import { clockCaption, iptText, makeDisplay, makeFractions, numeralKey } from './display.js'
import { setupEvents } from './events.js'
import { annotateClock } from './guide.js?triplin'

const byId = id => document.getElementById(id)
const drawClock = makeDisplay(byId('clock'))
setupEvents()
const localDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' })
const localTime = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
})

function preference(key, value) {
  try {
    if (value === undefined) return localStorage.getItem('planck-clock.' + key)
    localStorage.setItem('planck-clock.' + key, value)
  } catch { /* Display preferences also work in memory. */ }
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const modes = document.querySelectorAll('[data-mode]')
const guide = byId('guide')
const guideButton = byId('guide-button')
let mode = preference('numerals') === 'hex' ? 'hex' : 'argam'
let fractions, frame, timer, lastSecond
let compact = false, gregorian = false, fine = false
let clockOrigin = performance.timeOrigin
let measuredFrameMs = 1000 / 60
let lastSyncMs = 0

function tick(now, hex) {
  drawClock(hex, mode, compact)
  if (!gregorian) return
  const second = Math.floor(now / 1000)
  if (second === lastSecond) return
  lastSecond = second
  byId('earth-date').textContent = localDate.format(now)
  byId('earth-time').textContent = localTime.format(now)
}

function syncFractionsAt(frameMs, timelineTime = document.timeline?.currentTime) {
  const perfNow = performance.now()
  const wallNow = Date.now()
  clockOrigin = wallNow - perfNow
  const freshTl = typeof timelineTime === 'number' && Math.abs(perfNow - timelineTime) < 100
  const syncNow = freshTl ? wallNow - (perfNow - timelineTime) : wallNow
  fractions.start(countAtMicros(Math.round(syncNow * 1000)), mode, frameMs, freshTl ? timelineTime : undefined)
  lastSyncMs = wallNow
}

// Measure the display's refresh interval over a few frames, then hand off
// sub-nov blending to compositor WAAPI animations synchronized to the exact
// Planck phase, eliminating the per-frame rAF loop.
function startFractions() {
  if (!fractions.composited) {
    let previousFrame
    function animate(timestamp) {
      const origin = Date.now() - performance.now()
      if (Math.abs(origin - clockOrigin) > 100) {
        clockOrigin = origin
        previousFrame = undefined
      }
      const now = clockOrigin + timestamp
      const count = countAtMicros(Math.round(now * 1000))
      if (previousFrame !== undefined) fractions.draw(previousFrame, count, mode)
      previousFrame = count
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return
  }
  syncFractionsAt(measuredFrameMs)
  const samples = []
  let prevTs
  function probe(ts) {
    if (prevTs !== undefined) {
      const dt = ts - prevTs
      if (dt >= 2 && dt <= 50) samples.push(dt)
    }
    prevTs = ts
    if (samples.length < 7) {
      frame = requestAnimationFrame(probe)
      return
    }
    samples.sort((a, b) => a - b)
    const median = samples[samples.length >> 1]
    if (Math.abs(median - measuredFrameMs) / measuredFrameMs > 0.1) {
      measuredFrameMs = median
      syncFractionsAt(measuredFrameMs, ts)
    }
  }
  frame = requestAnimationFrame(probe)
}

function tickWallClock() {
  const now = Date.now()
  tick(now, hexAt(now))
  if (fine && fractions?.composited) {
    const origin = now - performance.now()
    if (Math.abs(origin - clockOrigin) > 50 || now - lastSyncMs > 30000) {
      clockOrigin = origin
      syncFractionsAt(measuredFrameMs)
    }
  }
  const second = now + 1000 - now % 1000
  const next = gregorian ? Math.min(nextNov(now), second) : nextNov(now)
  timer = setTimeout(tickWallClock, Math.max(1, next - Date.now()))
}

function sync() {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  if (document.hidden) {
    fractions?.stop()
    return
  }
  lastSecond = undefined
  clockOrigin = Date.now() - performance.now()
  if (fine) {
    startFractions()
  } else {
    fractions?.stop()
  }
  tickWallClock()
}

function applySettings() {
  for (const option of modes) option.setAttribute('aria-pressed', option.dataset.mode === mode)
  document.body.classList.toggle('argam', mode === 'argam')
  const guiding = !guide.hidden
  compact = !guiding && byId('compact').checked
  gregorian = byId('gregorian').checked
  const wasFine = fine
  fine = byId('fine').checked
  document.body.classList.toggle('compact', compact)
  document.body.classList.toggle('accent', !guiding && byId('accent').checked)
  document.body.classList.toggle('gregorian', gregorian)
  const caption = byId('clock-caption')
  caption.textContent = guiding ? 'Select a digit to explore its scale' : clockCaption(compact, fine)
  caption.hidden = !caption.textContent
  document.querySelector('.earth').hidden = !gregorian
  byId('fractions').hidden = !fine && !guiding
  if (fine || guiding) fractions ??= makeFractions(byId('fractions'))
  if (guiding && !fine) fractions.still(mode)
  if (fine && wasFine && !document.hidden) {
    fractions.setMode(mode)
    lastSecond = undefined
    clearTimeout(timer)
    tickWallClock()
  } else {
    sync()
  }
}

for (const button of modes) {
  button.onclick = () => {
    mode = button.dataset.mode
    preference('numerals', mode)
    applySettings()
  }
}

for (const input of document.querySelectorAll('#settings input')) {
  const saved = preference(input.id)
  input.checked = saved === null || saved === undefined
    ? input.id === 'fine' && !reducedMotion.matches
    : saved === 'true'
  input.onchange = () => {
    preference(input.id, input.checked)
    applySettings()
  }
}
reducedMotion.onchange = () => {
  if (preference('fine') == null) {
    byId('fine').checked = !reducedMotion.matches
    applySettings()
  }
}
document.addEventListener('visibilitychange', sync)
applySettings()

byId('key').innerHTML = numeralKey()
for (const label of document.querySelectorAll('.version-text, #version')) {
  label.textContent = 'v' + calibration.version
}
for (const button of document.querySelectorAll('.close')) {
  button.onclick = () => button.closest('dialog').close()
}
function showGuide(open) {
  guide.hidden = !open
  document.querySelector('.events').hidden = open
  document.body.classList.toggle('guiding', open)
  guideButton.setAttribute('aria-expanded', open)
  guideButton.querySelector('use').setAttribute('href', open ? '#x' : '#book')
  guideButton.querySelector('span').textContent = open ? 'Close guide' : 'Reading guide'
  byId('scale').hidden = !open
  applySettings()
  if (open && !byId('clock').querySelector('.place-guide')) annotateClock()
  for (const group of document.querySelectorAll('#clock .group, #fractions')) {
    group.setAttribute('aria-hidden', !open)
  }
  if (open) document.querySelector('.place-guide [aria-current]').focus({ preventScroll: true })
  else guideButton.focus()
}
guideButton.onclick = () => showGuide(guide.hidden)
byId('close-guide').onclick = () => showGuide(false)
byId('version').onclick = () => byId('calibration').showModal()
byId('about-button').onclick = () => byId('calibration').showModal()
byId('display').onclick = () => byId('settings').showModal()

byId('copy-reading').onclick = async () => {
  const text = byId('clock').getAttribute('aria-label')
  const feedback = byId('copied')
  clearTimeout(feedback.messageTimer)
  try {
    await navigator.clipboard.writeText(text)
    feedback.textContent = 'Copied to clipboard'
    feedback.messageTimer = setTimeout(() => { feedback.textContent = '' }, 2500)
  } catch {
    feedback.replaceChildren(iptText(text))
  }
}

const sky = document.querySelector('.sky')
const zen = byId('focus-clock')
function leaveZen() {
  if (!document.body.classList.contains('zen')) return
  document.body.classList.remove('zen')
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  zen.focus({ preventScroll: true })
}

zen.onclick = event => {
  event.stopPropagation()
  document.body.classList.add('zen')
  document.documentElement.requestFullscreen?.().catch(() => {})
}
sky.addEventListener('click', leaveZen)
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) leaveZen()
})
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return
  if (!guide.hidden) showGuide(false)
  else leaveZen()
})
