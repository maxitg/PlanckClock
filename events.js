import { countAt, countdownBlock, duration, eventAnchor, eventStamp, hexAt, novMs, wallTime } from './clock.js'
import { iptText } from './display.js'
import { eventEditor, localDateTime } from './editor.js'
import { setupLight } from './light.js'

const storageKey = 'planck-clock.events.v1'
const byId = id => document.getElementById(id)

export function decodeEvents(json) {
  if (json === null) return []
  const events = JSON.parse(json)
  const isDate = value => Number.isSafeInteger(value) && Math.abs(value) <= 8.64e15
  const valid = event => event && typeof event.id === 'string' &&
    typeof event.name === 'string' && event.name.trim() && isDate(event.start) &&
    (event.end === null || isDate(event.end) && event.end > event.start)
  if (!Array.isArray(events) || !events.every(valid)) throw new Error('Invalid event data')
  return events.map(({ id, name, start, end }) => ({ id, name, start, end }))
}

// Import is additive. A repeat import skips identical entries and keeps
// both versions if the same event has since been edited on either site.
export function mergeEvents(existing, incoming) {
  const result = [...existing]
  const ids = new Set(existing.map(event => event.id))
  const key = event => JSON.stringify([event.name, event.start, event.end])
  const known = new Set(existing.map(key))
  for (const event of incoming) {
    if (known.has(key(event))) continue
    const id = ids.has(event.id) ? crypto.randomUUID() : event.id
    result.push({ ...event, id })
    known.add(key(event))
    ids.add(id)
  }
  return result
}

export function progressAt({ start, end }, now) {
  if (end === null) return '—'
  if (now < start) return 'Pending'
  if (now >= end) return 'Done'
  const fraction = Math.floor((now - start) / (end - start) * 4096)
  return '.' + fraction.toString(16).toUpperCase().padStart(3, '0')
}

function stamp(cell, ms, now) {
  if (ms === null) {
    cell.textContent = '—'
    return
  }
  const local = localDateTime.format(ms)
  const time = document.createElement('time')
  time.className = 'ipt'
  time.dateTime = new Date(ms).toISOString()
  time.textContent = eventStamp(ms, now)
  time.title = local
  const small = document.createElement('small')
  small.textContent = local
  cell.append(time, small)
}

function addDetails(event, row, durationText) {
  const details = document.createElement('tr')
  details.className = 'details'
  const cell = details.insertCell()
  cell.colSpan = 8
  for (const [label, ms] of [['Start', event.start], ['End', event.end]]) {
    if (ms === null) continue
    const p = document.createElement('p')
    const dates = document.createElement('span')
    const local = document.createElement('time')
    local.dateTime = new Date(ms).toISOString()
    local.textContent = localDateTime.formatToParts(ms).map(({ type, value }) => {
      if (type === 'day') return value.padStart(2, '0')
      if (type === 'year') return value.padStart(4, '0')
      return value
    }).join('')
    dates.append(iptText(wallTime(hexAt(ms))), ' IPT · ', local)
    p.append(label + ' ', dates)
    cell.append(p)
  }
  let summary = null
  if (event.end !== null) {
    const line = document.createElement('div')
    line.className = 'summary'
    summary = { untilEnd: iptText(''), progress: document.createElement('span') }
    const untilEnd = document.createElement('span')
    const durationLabel = document.createElement('span')
    untilEnd.append('Until end ', summary.untilEnd)
    durationLabel.append('Duration ', iptText(durationText))
    line.append(untilEnd, durationLabel, summary.progress)
    cell.append(line)
  }
  if (!event.solar) {
    const tools = document.createElement('div')
    tools.className = 'detail-tools'
    for (const button of row.querySelectorAll('.row-tools button')) tools.append(button.cloneNode(true))
    cell.append(tools)
  }
  return { details, summary }
}

const reelUp = [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(0,-100%,0)' }]
const reelDown = [{ transform: 'translate3d(0,-93.75%,0)' }, { transform: 'translate3d(0,6.25%,0)' }]
const canAnimateReels = typeof Element !== 'undefined' && 'animate' in Element.prototype

function makeReelDigit() {
  const win = document.createElement('span')
  win.className = 'cd-win'
  win.setAttribute('aria-hidden', 'true')
  const reel = document.createElement('span')
  reel.className = 'cd-reel'
  win.append(reel)
  let anim = null
  return {
    el: win,
    setStatic(digit) {
      if (anim) { anim.cancel(); anim = null }
      reel.style.transform = `translate3d(0,${-digit * 6.25}%,0)`
    },
    start(dir, durationMs, phaseMs, timelineTime) {
      if (anim) { anim.cancel(); anim = null }
      reel.style.transform = ''
      const p = durationMs > 0 ? ((phaseMs % durationMs) + durationMs) % durationMs : 0
      if (!canAnimateReels || !(durationMs > 0)) {
        const step = durationMs > 0 ? Math.floor((p / durationMs) * 16) & 15 : 0
        const digit = dir < 0 ? 15 - step : step
        reel.style.transform = `translate3d(0,${-digit * 6.25}%,0)`
        return
      }
      anim = reel.animate(dir < 0 ? reelDown : reelUp, {
        duration: durationMs,
        delay: -p,
        iterations: Infinity,
        easing: 'steps(16, end)',
      })
      if (typeof timelineTime === 'number') anim.startTime = timelineTime
    },
    stop() {
      if (anim) { anim.cancel(); anim = null }
    },
  }
}

function makeCountdownDisplay(cell) {
  const wrap = document.createElement('span')
  wrap.className = 'cd ipt'
  const hiText = document.createTextNode('')
  const d1 = makeReelDigit()
  const d0 = makeReelDigit()
  wrap.append(hiText, d1.el, d0.el)
  cell.append(wrap)
  let prevHi = ''
  return {
    sync(block, timelineTime) {
      if (block.hi !== prevHi) {
        prevHi = block.hi
        hiText.data = block.hi
        wrap.classList.toggle('has-decs', block.hi.includes(':'))
      }
      const k0 = block.dir < 0 ? 15 - block.d0 : block.d0
      if (block.dir === 0) d0.setStatic(0)
      else d0.start(block.dir, 16 * novMs, (k0 + block.frac) * novMs, timelineTime)

      d1.el.hidden = block.d1 === null
      if (block.d1 === null) {
        d1.stop()
      } else {
        const k1 = block.dir < 0 ? 15 - block.d1 : block.d1
        d1.start(block.dir, 256 * novMs, (k1 * 16 + k0 + block.frac) * novMs, timelineTime)
      }
    },
    stop() {
      d1.stop()
      d0.stop()
    },
  }
}

function makeRow(event, now, edit, remove, onExpand) {
  const row = byId('item').content.firstElementChild.cloneNode(true)
  const name = row.querySelector('.event-name')
  name.querySelector('span').textContent = event.name
  name.title = event.name
  stamp(row.querySelector('.start'), event.start, now)
  stamp(row.querySelector('.end'), event.end, now)
  const durationText = event.end === null ? '—' : duration(event.start, event.end)
  const durationCell = row.querySelector('.duration')
  durationCell.textContent = durationText
  durationCell.classList.toggle('has-decs', durationText.includes(':'))
  if (event.solar) {
    row.classList.add('solar')
    row.querySelector('.row-tools').innerHTML = '<svg class="icon" aria-label="Civil light"><use href="#sun"/></svg>'
  }
  const { details, summary } = addDetails(event, row, durationText)
  details.hidden = true
  if (!event.solar) {
    for (const part of [row, details]) {
      part.querySelector('.edit').onclick = () => edit(event, row, details)
      part.querySelector('.remove').onclick = () => remove(event)
    }
  }
  const startDisp = makeCountdownDisplay(row.querySelector('.to-start'))
  const toEndCell = row.querySelector('.to-end')
  const endDisp = event.end === null ? null : makeCountdownDisplay(toEndCell)
  if (event.end === null) toEndCell.textContent = '—'

  const fracContainer = row.querySelector('.progress > span')
  const fracPrefix = document.createTextNode('')
  const p0 = event.end === null ? null : makeReelDigit()
  if (p0) {
    fracContainer.append(fracPrefix, p0.el)
    p0.el.hidden = true
  } else {
    fracPrefix.data = '—'
    fracContainer.append(fracPrefix)
  }
  const bar = row.querySelector('.bar')
  const barFill = bar.firstElementChild
  const startAnchor = eventAnchor(event.start)
  const endAnchor = event.end === null ? null : eventAnchor(event.end)
  const rangeMs = event.end === null ? 0 : event.end - event.start
  const pastAt = event.end ?? event.start

  let nextStart = -Infinity
  let nextEnd = event.end === null ? Infinity : -Infinity
  let nextProg = event.end === null ? Infinity : -Infinity
  let nextFrac = -Infinity
  let nextSummary = Infinity
  let prevPast, prevActive, prevFracHi = '', prevBarStep = -1

  function stopProgress() {
    p0?.stop()
    if (p0) p0.el.hidden = true
    nextFrac = -Infinity
    prevBarStep = -1
  }

  function stop() {
    startDisp.stop()
    endDisp?.stop()
    stopProgress()
    nextStart = -Infinity
    nextEnd = event.end === null ? Infinity : -Infinity
    nextProg = event.end === null ? Infinity : -Infinity
    nextSummary = Infinity
    prevFracHi = ''
  }

  name.onclick = () => {
    details.hidden = !details.hidden
    name.setAttribute('aria-expanded', !details.hidden)
    if (!details.hidden && summary) {
      nextSummary = -Infinity
      onExpand()
    }
  }

  function update(now, nowTicks, timelineTime, force = false, tlShift = 0) {
    const needStart = force || now >= nextStart
    const needEnd = endAnchor !== null && (force || now >= nextEnd)
    const needProg = endAnchor !== null && (force || now >= nextProg)
    const needSummary = summary !== null && !details.hidden && (force || now >= nextSummary)
    const past = now >= pastAt
    const active = endAnchor !== null && event.start <= now && now < event.end
    const stateChanged = past !== prevPast || active !== prevActive

    if (!needStart && !needEnd && !needProg && !needSummary && !stateChanged) {
      return Math.min(nextStart, nextEnd, nextProg, nextSummary)
    }

    let startBlock, endBlock
    if (needStart) {
      startBlock = countdownBlock(nowTicks, startAnchor)
      startDisp.sync(startBlock, timelineTime)
      nextStart = Math.max(now + 1, canAnimateReels ? startBlock.next : startBlock.nextNov)
      if (event.solar && now < event.start && nextStart > event.start) nextStart = event.start
    }
    if (needEnd) {
      endBlock = countdownBlock(nowTicks, endAnchor)
      endDisp.sync(endBlock, timelineTime)
      nextEnd = Math.max(now + 1, canAnimateReels ? endBlock.next : endBlock.nextNov)
    }
    if (past !== prevPast) {
      prevPast = past
      row.classList.toggle('past', past)
    }
    if (active !== prevActive) {
      prevActive = active
      row.classList.toggle('active', active)
      fracContainer.classList.toggle('ipt', active)
      summary?.progress.classList.toggle('ipt', active)
      bar.hidden = !active
    }
    if (endAnchor !== null && (needProg || stateChanged)) {
      if (active) {
        const elapsed = Math.max(0, now - event.start)
        const barStep = Math.round((elapsed / rangeMs) * 104)
        if (barStep !== prevBarStep) {
          prevBarStep = barStep
          const val = barStep / 104
          barFill.style.transform = `scaleX(${val})`
          bar.setAttribute('aria-valuenow', val.toFixed(2))
        }
        const nextBar = barStep < 104
          ? Math.max(now + 1, event.start + Math.ceil(((barStep + 0.5) / 104) * rangeMs))
          : event.end
        const frac4096 = Math.min(4095, Math.floor((elapsed / rangeMs) * 4096))
        if (rangeMs < 4096 * 10000 && canAnimateReels) {
          const hi2 = '.' + (frac4096 >> 4).toString(16).toUpperCase().padStart(2, '0')
          if (hi2 !== prevFracHi) {
            prevFracHi = hi2
            fracPrefix.data = hi2
          }
          p0.el.hidden = false
          if (force || stateChanged || now >= nextFrac) {
            p0.start(1, rangeMs / 256, Math.max(0, now - tlShift - event.start), timelineTime)
          }
          const nextBlock = ((frac4096 >> 4) + 1) * 16
          nextFrac = nextBlock >= 4096
            ? event.end
            : Math.max(now + 1, event.start + Math.ceil((nextBlock / 4096) * rangeMs))
        } else {
          p0.stop()
          p0.el.hidden = true
          const txt = '.' + frac4096.toString(16).toUpperCase().padStart(3, '0')
          if (txt !== prevFracHi) {
            prevFracHi = txt
            fracPrefix.data = txt
          }
          nextFrac = frac4096 >= 4095
            ? event.end
            : Math.max(now + 1, event.start + Math.ceil(((frac4096 + 1) / 4096) * rangeMs))
        }
        nextProg = Math.min(nextBar, nextFrac, event.end)
      } else {
        stopProgress()
        const label = now < event.start ? 'Pending' : 'Done'
        if (label !== prevFracHi) {
          prevFracHi = label
          fracPrefix.data = label
        }
        nextProg = now < event.start ? event.start : Infinity
      }
    }
    if (summary && !details.hidden) {
      endBlock ??= countdownBlock(nowTicks, endAnchor)
      summary.untilEnd.textContent = endBlock.text
      summary.progress.textContent = progressAt(event, now)
      nextSummary = Math.max(now + 1, endBlock.nextNov)
    } else {
      nextSummary = Infinity
    }
    // Also ensure we wake at exact start/end transitions for active/past state.
    let wake = Math.min(nextStart, nextEnd, nextProg, nextSummary)
    if (now < event.start && event.start < wake) wake = event.start
    if (event.end !== null && now < event.end && event.end < wake) wake = event.end
    return wake
  }
  return { row, details, update, stop }
}

export function setupEvents() {
  const list = byId('event-list')
  const table = list.closest('table')
  const confirm = byId('confirm')
  let events = []
  let temporary = false
  let editor
  let rows = []
  let timer
  const light = setupLight(render)

  function storageError() {
    temporary = true
    byId('storage').classList.add('error')
    byId('storage').textContent = 'Browser storage unavailable. Changes will last only until you reload.'
  }

  function load() {
    try {
      events = decodeEvents(localStorage.getItem(storageKey))
    } catch {
      // Never overwrite data that this version could not read.
      storageError()
    }
    render()
  }

  function save() {
    if (!temporary) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(events))
      } catch {
        storageError()
      }
    }
    finish()
  }

  function finish() {
    editor = undefined
    byId('add').disabled = false
    byId('import').disabled = false
    render()
  }

  function edit(event, row, details) {
    editor = eventEditor(event, saved => {
      events = events.filter(item => item.id !== saved.id)
      events.push(saved)
      save()
    }, finish)
    table.hidden = false
    byId('empty').hidden = true
    byId('add').disabled = true
    byId('import').disabled = true
    for (const action of list.querySelectorAll('.edit, .remove')) action.disabled = true
    if (row) {
      details.remove()
      row.replaceWith(editor)
    } else list.prepend(editor)
    editor.querySelector('#name').focus()
  }
  byId('add').onclick = () => edit(null)

  byId('export').onclick = () => {
    const file = new Blob([JSON.stringify(events, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'ipt-events.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
  }
  const file = byId('event-file')
  byId('import').onclick = () => file.click()
  file.onchange = async () => {
    const input = file.files[0]
    if (!input) return
    file.value = ''
    const status = byId('transfer-status')
    try {
      const incoming = decodeEvents(await input.text())
      const merged = mergeEvents(events, incoming)
      const count = merged.length - events.length
      if (count) {
        events = merged
        save()
      }
      status.textContent = count ? `Imported ${count} event${count === 1 ? '' : 's'}.` : 'No new events.'
    } catch {
      status.textContent = 'Could not read this file. Choose an IPT event export.'
    }
  }

  function remove(event) {
    byId('delete-text').textContent = `“${event.name}” will be removed from this browser.`
    byId('delete').onclick = () => {
      events = events.filter(item => item.id !== event.id)
      confirm.close()
      save()
    }
    confirm.showModal()
  }

  let clockOrigin = Date.now() - performance.now()

  function render() {
    // Never discard an unsaved row when a location or another tab updates.
    if (editor) return
    for (const row of rows) row.stop()
    const sorted = [...events, ...light.rows].sort((a, b) => a.start - b.start)
    byId('export').hidden = !events.length
    byId('empty').hidden = sorted.length > 0
    table.hidden = sorted.length === 0
    const now = Date.now()
    rows = sorted.map(event => makeRow(event, now, edit, remove, () => schedule(false)))
    list.replaceChildren(...rows.flatMap(({ row, details }) => [row, details]))
    schedule(true)
  }

  // One timer wakes at the earliest prefix/state boundary across all rows;
  // individual nov ticks run on GPU-composited step animations in between.
  function schedule(force = false) {
    clearTimeout(timer)
    if (document.hidden) {
      for (const row of rows) row.stop()
      return
    }
    const perfNow = performance.now()
    const now = Date.now()
    const origin = now - perfNow
    if (Math.abs(origin - clockOrigin) > 50) {
      clockOrigin = origin
      force = true
    }
    const rawTl = document.timeline?.currentTime
    const freshTl = typeof rawTl === 'number' && Math.abs(perfNow - rawTl) < 100
    const timelineTime = freshTl ? rawTl : undefined
    const tlShift = freshTl ? perfNow - rawTl : 0
    const animNow = now - tlShift
    const animTicks = rows.length ? countAt(Math.round(animNow)) : 0n
    let next = Infinity
    for (const row of rows) next = Math.min(next, row.update(now, animTicks, timelineTime, force, tlShift))
    if (Number.isFinite(next)) timer = setTimeout(() => schedule(false), Math.max(1, next - Date.now()))
    light.update(now)
  }

  window.addEventListener('storage', event => {
    if (!temporary && (event.key === storageKey || event.key === null)) load()
  })
  document.addEventListener('visibilitychange', () => schedule(true))
  load()
}
