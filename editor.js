import { eventStamp, hexAt, localInput, parseIpt, parseLocal, wallTime } from './clock.js'
import { iptText } from './display.js'

export const localDateTime = new Intl.DateTimeFormat('en-US', {
  day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
})

export function eventEditor(event, save, cancel) {
  const row = document.getElementById('editor').content.firstElementChild.cloneNode(true)
  const form = row.querySelector('form')
  const name = row.querySelector('#name')
  const preview = row.querySelector('output')
  const fields = [row.querySelector('#start'), row.querySelector('#end')]
  const buttons = row.querySelectorAll('[data-input]')
  // Keep the occurrence stable while typing, even if a short period rolls over.
  const reference = Date.now()
  let format
  name.value = event?.name ?? ''

  function read(field) {
    if (!field.value.trim()) return null
    // Switching views or renaming must not discard the original milliseconds.
    if (field.value === field.defaultValue) return field.instant
    return format === 'ipt' ? parseIpt(field.value, reference) : parseLocal(field.value)
  }

  function validate() {
    const [start, end] = fields.map(read)
    const invalid = format === 'ipt'
      ? 'Use a place mark and hexadecimal digits.'
      : 'Choose a valid local time.'
    const needsEnd = fields[1].value && end === null
    const reversed = start !== null && end !== null && end <= start
    fields[0].setCustomValidity(start === null && fields[0].value ? invalid : '')
    fields[1].setCustomValidity(needsEnd ? invalid : reversed ? 'End must be after start.' : '')
    name.setCustomValidity(name.value && !name.value.trim() ? 'Enter an event name.' : '')
    const error = fields.find(field => field.validity.customError)
    preview.classList.toggle('invalid', Boolean(error))
    if (error) {
      preview.textContent = error.validationMessage
      if (format === 'ipt' && !reversed) {
        preview.append(' Try ', iptText('44:70'), ' or ', iptText(':70'), '.')
      }
    } else if (start === null) {
      preview.textContent = format === 'ipt'
        ? 'Type 0–9 or A–F and include a place mark. Short readings use the nearest occurrence.'
        : 'Enter local time including seconds (' + localDateTime.resolvedOptions().timeZone + ').'
    } else {
      const describe = ms => {
        const compact = eventStamp(ms, reference)
        return [iptText(compact.includes('∵') ? wallTime(hexAt(ms)) : compact), ' IPT · ' + localDateTime.format(ms)]
      }
      preview.replaceChildren(...describe(start))
      if (end !== null) preview.append(' → ', ...describe(end))
    }
    return { start, end }
  }

  function setFormat(next, instants) {
    format = next
    for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.input === next)
    fields.forEach((field, index) => {
      const ms = instants[index]
      field.type = next === 'ipt' ? 'text' : 'datetime-local'
      field.classList.toggle('ipt', next === 'ipt')
      field.step = '1'
      field.min = '0001-01-01T00:00'
      field.max = '9999-12-31T23:59:59'
      field.placeholder = index ? ':80' : '44:70'
      field.instant = ms
      field.value = ms == null ? '' : next === 'ipt' ? wallTime(hexAt(ms)) : localInput(ms)
      field.defaultValue = field.value
    })
    validate()
  }

  for (const button of buttons) {
    button.onclick = () => {
      if (button.dataset.input === format) return
      const { start, end } = validate()
      for (const field of fields) {
        if (field.validity.badInput || field.value && !field.reportValidity()) {
          field.focus()
          return
        }
      }
      setFormat(button.dataset.input, [start, end])
    }
  }
  form.oninput = validate
  form.onsubmit = e => {
    e.preventDefault()
    const { start, end } = validate()
    if (!form.reportValidity()) return
    save({ id: event?.id ?? crypto.randomUUID(), name: name.value.trim(), start, end })
  }
  row.querySelector('.cancel').onclick = cancel
  row.onkeydown = e => {
    if (e.key === 'Escape') cancel()
  }
  setFormat('ipt', [event?.start ?? null, event?.end ?? null])
  return row
}
