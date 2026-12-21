import { countdown, duration, eventStamp, hexAt, wallTime } from './clock.js'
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

function stamp(cell, ms) {
  if (ms === null) {
    cell.textContent = '—'
    return
  }
  const local = localDateTime.format(ms)
  const time = document.createElement('time')
  time.dateTime = new Date(ms).toISOString()
  time.textContent = eventStamp(ms)
  time.title = local
  const small = document.createElement('small')
  small.textContent = local
  cell.append(time, small)
}

function addDetails(event, row) {
  const details = document.createElement('tr')
  details.className = 'details'
  const cell = details.insertCell()
  cell.colSpan = 8
  for (const [label, ms] of [['Start', event.start], ['End', event.end]]) {
    if (ms === null) continue
    const p = document.createElement('p')
    p.textContent = label + '  ' + wallTime(hexAt(ms)) + ' IPT · ' + localDateTime.format(ms)
    cell.append(p)
  }
  if (event.end !== null) {
    const summary = document.createElement('div')
    summary.className = 'summary'
    cell.append(summary)
  }
  if (!event.solar) {
    const tools = document.createElement('div')
    tools.className = 'detail-tools'
    for (const button of row.querySelectorAll('.row-tools button')) tools.append(button.cloneNode(true))
    cell.append(tools)
  }
  return details
}

function makeRow(event, edit, remove) {
  const row = byId('item').content.firstElementChild.cloneNode(true)
  const name = row.querySelector('.event-name')
  name.querySelector('span').textContent = event.name
  name.title = event.name
  stamp(row.querySelector('.start'), event.start)
  stamp(row.querySelector('.end'), event.end)
  row.querySelector('.duration').textContent = event.end === null ? '—' : duration(event.start, event.end)
  if (event.solar) {
    row.classList.add('solar')
    row.querySelector('.row-tools').innerHTML = '<svg class="icon" aria-label="Civil light"><use href="#sun"/></svg>'
  }
  const details = addDetails(event, row)
  details.hidden = true
  name.onclick = () => {
    details.hidden = !details.hidden
    name.setAttribute('aria-expanded', !details.hidden)
  }
  if (!event.solar) {
    for (const part of [row, details]) {
      part.querySelector('.edit').onclick = () => edit(event, row, details)
      part.querySelector('.remove').onclick = () => remove(event)
    }
  }
  const toStart = row.querySelector('.to-start')
  const toEnd = row.querySelector('.to-end')
  const fraction = row.querySelector('.progress span')
  const bar = row.querySelector('progress')
  const summary = details.querySelector('.summary')
  const span = row.querySelector('.duration').textContent
  let last, next
  function update(now) {
    if (now >= last && now < next) return next
    last = now
    const start = countdown(now, event.start)
    const end = event.end === null ? null : countdown(now, event.end)
    next = Math.min(start.next, end?.next ?? Infinity)
    const active = event.end !== null && event.start <= now && now < event.end
    row.classList.toggle('past', now >= (event.end ?? event.start))
    row.classList.toggle('active', active)
    toStart.textContent = start.text
    toEnd.textContent = end?.text ?? '—'
    fraction.textContent = progressAt(event, now)
    bar.hidden = !active
    if (active) bar.value = (now - event.start) / (event.end - event.start)
    if (summary) summary.textContent = 'Until end ' + toEnd.textContent +
      ' · Duration ' + span + ' · ' + fraction.textContent
    return next
  }
  return { row, details, update }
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

  function render() {
    // Never discard an unsaved row when a location or another tab updates.
    if (editor) return
    const sorted = [...events, ...light.rows].sort((a, b) => a.start - b.start)
    byId('export').hidden = !events.length
    byId('empty').hidden = sorted.length > 0
    table.hidden = sorted.length === 0
    rows = sorted.map(event => makeRow(event, edit, remove))
    list.replaceChildren(...rows.flatMap(({ row, details }) => [row, details]))
    schedule()
  }

  // One timer wakes at the earliest of all the independent boundaries.
  // Recompute from the wall clock so late or background timers never drift.
  function schedule() {
    clearTimeout(timer)
    if (document.hidden) return
    const now = Date.now()
    let next = Infinity
    for (const row of rows) next = Math.min(next, row.update(now))
    if (Number.isFinite(next)) timer = setTimeout(schedule, Math.max(1, next - Date.now()))
    light.update(now)
  }

  window.addEventListener('storage', event => {
    if (!temporary && (event.key === storageKey || event.key === null)) load()
  })
  document.addEventListener('visibilitychange', schedule)
  load()
}
