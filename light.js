// Only the opt-in is persisted. Coordinates and derived rows stay in memory.
const key = 'planck-clock.civil-light'

export function setupLight(render, browser = window) {
  const { document, navigator } = browser
  const button = document.getElementById('light')
  const prompt = document.getElementById('light-prompt')
  const status = document.getElementById('location-status')
  const statusText = status.querySelector('span')
  const retry = document.getElementById('retry-light')
  let watch, position, calculate
  let enabled = false
  let generation = 0
  let rows = []

  function message(text, canRetry = false) {
    statusText.textContent = text
    retry.hidden = !canRetry
    status.hidden = !text
  }

  function stopWatching() {
    generation++
    if (watch !== undefined) navigator.geolocation.clearWatch(watch)
    watch = undefined
  }

  function clearLocation() {
    stopWatching()
    position = undefined
    if (rows.length) {
      rows = []
      render()
    }
  }

  function refresh(now) {
    try {
      rows = calculate(position, now)
    } catch {
      clearLocation()
      message('Could not predict local twilight.', true)
      return
    }
    render()
  }

  async function startWatching() {
    stopWatching()
    const request = generation
    if (!navigator.geolocation) return message('Location is unavailable in this browser.', true)
    message('Finding the next first and last light…')
    try {
      const { twilight } = await import('./twilight.js')
      if (request !== generation) return
      calculate = twilight
      watch = navigator.geolocation.watchPosition(({ coords }) => {
        if (request !== generation) return
        message('')
        if (position && Math.abs(position.latitude - coords.latitude) < .001 &&
            Math.abs(position.longitude - coords.longitude) < .001) return
        position = { latitude: coords.latitude, longitude: coords.longitude }
        refresh(Date.now())
      }, error => {
        if (request !== generation) return
        if (error.code === 1) {
          clearLocation()
          message('Allow location access for this site to show first and last light.', true)
        } else {
          // A watch can recover after a timeout or a temporary loss of signal.
          message(position ? 'Showing times for your last known location.'
            : 'Unable to locate you right now.', true)
        }
      }, { maximumAge: 300000, timeout: 30000 })
    } catch {
      if (request === generation) message('Could not start civil light.', true)
    }
  }

  // The display preference is independent of the browser's permission
  // lifetime. Only an explicit toggle changes the saved choice.
  function setEnabled(value) {
    enabled = value
    button.setAttribute('aria-pressed', enabled)
    button.title = enabled ? 'Stop following first and last light' : 'Show first and last light'
    if (enabled) startWatching()
    else {
      clearLocation()
      message('')
    }
  }

  function choose(value) {
    try {
      if (value) browser.localStorage.setItem(key, 'on')
      else browser.localStorage.removeItem(key)
    } catch { /* This session still works. */ }
    setEnabled(value)
  }

  button.onclick = () => {
    if (enabled) choose(false)
    else prompt.showModal()
  }
  document.getElementById('enable-light').onclick = () => {
    prompt.close()
    choose(true)
  }
  retry.onclick = startWatching

  browser.addEventListener('storage', event => {
    if (event.key === null || (event.key === key && event.newValue === null)) setEnabled(false)
  })
  let saved = false
  try {
    saved = browser.localStorage.getItem(key) === 'on'
  } catch { /* No saved preference is available. */ }
  setEnabled(saved)

  return {
    get rows() { return rows },
    update(now) {
      if (rows.some(row => row.start <= now)) refresh(now + 1000)
    },
  }
}
