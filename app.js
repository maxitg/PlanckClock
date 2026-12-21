import { calibration, countAtMicros, hexAt, nextNov } from './clock.js'
import { clockCaption, makeDisplay, makeFractions, numeralKey } from './display.js'
import { setupEvents } from './events.js'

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

const phone = matchMedia('(max-width: 650px)')
const modes = document.querySelectorAll('[data-mode]')
let mode = preference('numerals') === 'hex' ? 'hex' : 'argam'
let previousFrame, drawFractions, frame, timer, lastSecond
let clockOrigin = performance.timeOrigin

function tick(now, hex) {
  drawClock(hex, mode, byId('compact').checked)
  const second = Math.floor(now / 1000)
  if (second === lastSecond) return
  lastSecond = second
  if (byId('gregorian').checked) {
    byId('earth-date').textContent = localDate.format(now)
    byId('earth-time').textContent = localTime.format(now)
  }
}

// Use the frame clock for sub-millisecond exposure times. Rebase after
// system clock changes or sleep, without smearing across the gap.
function animate(timestamp) {
  const origin = Date.now() - performance.now()
  if (Math.abs(origin - clockOrigin) > 100) {
    clockOrigin = origin
    previousFrame = undefined
  }
  const now = clockOrigin + timestamp
  const count = countAtMicros(Math.round(now * 1000))
  if (previousFrame !== undefined) drawFractions(previousFrame, count, mode)
  previousFrame = count
  tick(Math.floor(now), count.toString(16).toUpperCase().padStart(52, '0'))
  frame = requestAnimationFrame(animate)
}

function tickWallClock() {
  const now = Date.now()
  tick(now, hexAt(now))
  const second = now + 1000 - now % 1000
  const next = byId('gregorian').checked ? Math.min(nextNov(now), second) : nextNov(now)
  timer = setTimeout(tickWallClock, Math.max(1, next - Date.now()))
}

function sync() {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  if (document.hidden) return
  previousFrame = undefined
  lastSecond = undefined
  if (byId('fine').checked) {
    drawFractions ??= makeFractions(byId('fractions'))
    frame = requestAnimationFrame(animate)
  } else {
    tickWallClock()
  }
}

function applySettings() {
  for (const option of modes) option.setAttribute('aria-pressed', option.dataset.mode === mode)
  for (const key of ['compact', 'accent', 'gregorian']) {
    document.body.classList.toggle(key, byId(key).checked)
  }
  const fine = byId('fine').checked
  const caption = byId('clock-caption')
  caption.textContent = clockCaption(byId('compact').checked, fine)
  caption.hidden = !caption.textContent
  document.querySelector('.earth').hidden = !byId('gregorian').checked
  byId('fractions').hidden = !fine
  sync()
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
    ? input.id === 'compact' && phone.matches
    : saved === 'true'
  input.onchange = () => {
    preference(input.id, input.checked)
    applySettings()
  }
}
phone.onchange = () => {
  if (preference('compact') == null) {
    byId('compact').checked = phone.matches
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
byId('guide-button').onclick = () => byId('guide').showModal()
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
    feedback.textContent = text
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
  if (event.key === 'Escape') leaveZen()
})
