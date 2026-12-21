import test from 'node:test'
import assert from 'node:assert/strict'
import { setupLight } from '../light.js'

const location = { coords: { latitude: 40, longitude: -105 } }

// Simulate a browser with geolocation but no Permissions API. Only storage
// survives a reload, so each new visit needs a fresh location.
function visit(storage) {
  const toggle = { setAttribute(key, value) { this[key] = String(value) } }
  const confirm = {}
  const retry = {}
  const elements = {
    light: toggle,
    'enable-light': confirm,
    'light-prompt': { close() {} },
    'location-status': { querySelector: () => ({}) },
    'retry-light': retry,
  }
  let pending = Promise.withResolvers()
  const light = setupLight(() => {}, {
    document: { getElementById: id => elements[id] },
    navigator: {
      geolocation: {
        watchPosition(success, error) {
          const watch = { success, error }
          pending.resolve(watch)
          return watch
        },
        clearWatch(watch) { watch.cancelled = true },
      },
    },
    localStorage: {
      getItem: key => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key),
    },
    addEventListener() {},
  })
  async function nextWatch() {
    const watch = await pending.promise
    pending = Promise.withResolvers()
    return watch
  }
  return { light, toggle, confirm, retry, nextWatch }
}

test('civil light remembers an opt-in even before locating, and an explicit opt-out', async () => {
  const storage = new Map()
  const first = visit(storage)
  assert.equal(first.toggle['aria-pressed'], 'false')
  first.confirm.onclick()
  assert.deepEqual([...storage], [['planck-clock.civil-light', 'on']])

  const second = visit(storage)
  const watch = await second.nextWatch()
  watch.success(location)
  assert.deepEqual(second.light.rows.map(row => row.name), ['First light', 'Last light'])
  assert.deepEqual([...storage], [['planck-clock.civil-light', 'on']])

  second.toggle.onclick()
  assert.equal(watch.cancelled, true)
  watch.success(location)
  assert.deepEqual(second.light.rows, [])
  assert.equal(visit(storage).toggle['aria-pressed'], 'false')
})

test('a timeout preserves sun events and permission loss allows retry without losing the preference', async () => {
  const storage = new Map([['planck-clock.civil-light', 'on']])
  const tab = visit(storage)
  const watch = await tab.nextWatch()
  watch.success(location)
  watch.error({ code: 3 })
  assert.equal(tab.light.rows.length, 2)
  assert.equal(tab.retry.hidden, false)
  watch.success(location)
  assert.equal(tab.retry.hidden, true)

  watch.error({ code: 1 })
  assert.equal(tab.light.rows.length, 0)
  assert.equal(tab.toggle['aria-pressed'], 'true')
  assert.equal(storage.get('planck-clock.civil-light'), 'on')
  tab.retry.onclick()
  const retry = await tab.nextWatch()
  watch.success(location)
  assert.equal(tab.light.rows.length, 0)
  retry.success(location)
  assert.equal(tab.light.rows.length, 2)
})
