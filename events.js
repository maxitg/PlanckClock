import { hexAt, localInput, parseLocal, timeLeft, wallTime } from './clock.js'

const storageKey = 'planck-clock.events.v1'
const byId = id => document.getElementById(id)
const dateFormat = new Intl.DateTimeFormat('en-US', {
  day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
})

export function decodeEvents(json) {
  if (json === null) return []
  const events = JSON.parse(json)
  const isDate = value => Number.isSafeInteger(value) && Math.abs(value) <= 8.64e15
  const valid = event => event && typeof event.id === 'string' &&
    typeof event.name === 'string' && event.name.trim() && isDate(event.start) &&
    (event.end === null || isDate(event.end) && event.end > event.start)
  if (!Array.isArray(events) || !events.every(valid)) throw new Error('Invalid event data')
  return events
}

function dateLine(ms, openSnapshot) {
  const row = document.createElement('p')
  const time = document.createElement('time')
  time.dateTime = new Date(ms).toISOString()
  time.textContent = dateFormat.format(ms)
  const stamp = document.createElement('button')
  stamp.textContent = wallTime(hexAt(ms))
  stamp.setAttribute('aria-haspopup', 'dialog')
  stamp.title = 'View all 52 digits'
  stamp.onclick = () => openSnapshot(ms)
  row.append(time, stamp)
  return row
}

export function setupEvents(showSnapshot) {
  const list = byId('event-list')
  const editor = byId('editor')
  const form = byId('event-form')
  const name = byId('name')
  const start = byId('start')
  const end = byId('end')
  const toggleEnd = byId('toggle-end')
  const confirm = byId('confirm')
  let selected
  let events = []
  let temporary = false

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
    render()
  }

  function showEnd(ms) {
    const enabled = ms != null
    end.disabled = !enabled
    end.value = enabled ? localInput(ms) : ''
    end.setCustomValidity('')
    byId('end-field').hidden = !enabled
    toggleEnd.setAttribute('aria-expanded', enabled)
    toggleEnd.textContent = enabled ? 'Remove end time' : 'Add end time'
  }

  toggleEnd.onclick = () => {
    if (!end.disabled) return showEnd(null)
    const ms = parseLocal(start.value) ?? Date.now()
    showEnd(ms + 3600000)
    end.focus()
  }

  function edit(event) {
    selected = event
    byId('editor-title').textContent = event ? 'Edit event' : 'Add event'
    name.value = event?.name ?? ''
    start.value = localInput(event?.start ?? Math.ceil(Date.now() / 3600000) * 3600000)
    showEnd(event?.end)
    for (const field of [name, start]) field.setCustomValidity('')
    byId('timezone').textContent = `Local time (${Intl.DateTimeFormat().resolvedOptions().timeZone})`
    editor.showModal()
    name.focus()
  }

  byId('add').onclick = () => edit(null)
  form.oninput = event => event.target.setCustomValidity('')
  start.oninput = () => end.setCustomValidity('')
  form.onsubmit = event => {
    event.preventDefault()
    const from = parseLocal(start.value)
    const to = parseLocal(end.value)
    if (!name.value.trim()) name.setCustomValidity('Enter an event name.')
    if (from === null) start.setCustomValidity('Choose a valid local time.')
    if (end.value && to === null) end.setCustomValidity('Choose a valid local time.')
    else if (to !== null && to <= from) end.setCustomValidity('End must be after start.')
    if (!form.reportValidity()) return

    const id = selected?.id ?? crypto.randomUUID()
    events = events.filter(item => item.id !== id)
    events.push({ id, name: name.value.trim(), start: from, end: to })
    editor.close()
    save()
  }

  byId('delete').onclick = () => {
    events = events.filter(item => item.id !== selected.id)
    confirm.close()
    save()
    byId('add').focus()
  }

  function update(now) {
    events.forEach((event, index) => {
      const item = list.children[index]
      item.classList.toggle('past', now > (event.end ?? event.start))
      item.classList.toggle('active', event.end !== null && event.start <= now && now < event.end)
      const relative = item.querySelector('.relative')
      const text = timeLeft(event, now)
      if (relative.textContent !== text) relative.textContent = text
    })
  }

  function render() {
    events.sort((a, b) => a.start - b.start)
    byId('empty').hidden = events.length > 0
    list.replaceChildren()
    for (const event of events) {
      const item = byId('item').content.firstElementChild.cloneNode(true)
      item.querySelector('h3').textContent = event.name
      const dates = item.querySelector('.event-dates')
      const openSnapshot = ms => showSnapshot(ms, event.name)
      dates.append(dateLine(event.start, openSnapshot))
      if (event.end !== null) dates.append(dateLine(event.end, openSnapshot))
      item.querySelector('.edit').onclick = () => edit(event)
      item.querySelector('.remove').onclick = () => {
        selected = event
        byId('delete-text').textContent = `“${event.name}” will be removed from this browser.`
        confirm.showModal()
      }
      list.append(item)
    }
    update(Date.now())
  }

  window.addEventListener('storage', event => {
    if (!temporary && (event.key === storageKey || event.key === null)) load()
  })
  load()
  return update
}
