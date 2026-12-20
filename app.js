import { calibration, hexAt } from './clock.js'
import { makeDisplay, numeralKey } from './display.js'
import { setupEvents } from './events.js'

const byId = id => document.getElementById(id)
const drawClock = makeDisplay(byId('clock'))
const drawSnapshot = makeDisplay(byId('sample'), { full: true })
const updateEvents = setupEvents(showSnapshot)
const modes = document.querySelectorAll('[data-mode]')
const modeKey = 'planck-clock.numerals'
let mode = 'argam'
try {
  if (localStorage.getItem(modeKey) === 'hex') mode = 'hex'
} catch { /* Storage is optional. */ }

const localDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' })
const localTime = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
})

let lastSecond
function tick() {
  const now = Date.now()
  drawClock(hexAt(now), mode)
  const second = Math.floor(now / 1000)
  if (second === lastSecond) return
  lastSecond = second
  byId('earth-date').textContent = localDate.format(now)
  byId('earth-time').textContent = localTime.format(now)
  updateEvents(now)
}

for (const button of modes) {
  button.setAttribute('aria-pressed', button.dataset.mode === mode)
  button.onclick = () => {
    mode = button.dataset.mode
    for (const option of modes) option.setAttribute('aria-pressed', option === button)
    tick()
    try {
      localStorage.setItem(modeKey, mode)
    } catch { /* Keep the preference in this tab. */ }
  }
}

let timer
function sync() {
  clearInterval(timer)
  if (!document.hidden) {
    tick()
    timer = setInterval(tick, 100)
  }
}
document.addEventListener('visibilitychange', sync)
sync()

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

function capture(ms) {
  const hex = hexAt(ms)
  const timestamp = new Date(ms).toISOString()
  byId('sample-time').dateTime = timestamp
  byId('sample-time').textContent = timestamp.replace('T', ' ').replace('Z', ' UTC')
  byId('raw').textContent = hex
  byId('full-copied').textContent = ''
  drawSnapshot(hex, mode)
}
function showSnapshot(ms, eventName) {
  byId('sample-event').textContent = eventName ?? ''
  byId('resample').hidden = eventName !== undefined
  capture(ms)
  byId('snapshot').showModal()
}
byId('full').onclick = () => showSnapshot(Date.now())
byId('resample').onclick = () => capture(Date.now())

async function copy(text, feedback) {
  clearTimeout(feedback.messageTimer)
  try {
    await navigator.clipboard.writeText(text)
    feedback.textContent = 'Copied to clipboard'
  } catch {
    feedback.textContent = feedback.id === 'full-copied'
      ? 'Select the digits above to copy them manually.' : text
    return
  }
  feedback.messageTimer = setTimeout(() => { feedback.textContent = '' }, 2500)
}
byId('copy-reading').onclick = () => copy(byId('clock').getAttribute('aria-label'), byId('copied'))
byId('copy-full').onclick = () => copy(byId('raw').textContent, byId('full-copied'))

// A distraction-free view also works on browsers without the Fullscreen API.
const expand = byId('focus-clock')
function focusClock(focused) {
  document.body.classList.toggle('focus', focused)
  expand.title = focused ? 'Exit expanded view' : 'Expand clock'
  expand.setAttribute('aria-label', expand.title)
  expand.querySelector('use').setAttribute('href', focused ? '#shrink' : '#expand')
}
expand.onclick = async () => {
  const enter = !document.body.classList.contains('focus')
  focusClock(enter)
  try {
    if (enter) await document.documentElement.requestFullscreen?.()
    else if (document.fullscreenElement) await document.exitFullscreen()
  } catch { /* The in-page view is already active. */ }
}
document.addEventListener('fullscreenchange', () => focusClock(Boolean(document.fullscreenElement)))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.querySelector('dialog[open]')) focusClock(false)
})
