// Only the opt-in is persisted. Coordinates and derived rows stay in memory.
const key = 'planck-clock.civil-light'

export function setupLight(render) {
  const button = document.getElementById('light')
  const prompt = document.getElementById('light-prompt')
  const status = document.getElementById('location-status')
  let watch, position, calculate
  let generation = 0
  let rows = []

  function message(text) {
    status.textContent = text
    status.hidden = !text
  }

  function remember(enabled) {
    try {
      if (enabled) localStorage.setItem(key, 'on')
      else localStorage.removeItem(key)
    } catch { /* This session still works. */ }
  }

  function disable(error = '') {
    generation++
    if (watch !== undefined) navigator.geolocation.clearWatch(watch)
    watch = position = undefined
    rows = []
    button.setAttribute('aria-pressed', false)
    button.title = 'Show first and last light'
    remember(false)
    message(error)
    render()
  }

  function refresh(now) {
    try {
      rows = calculate(position, now)
    } catch {
      return disable('Could not predict local twilight. Please try again.')
    }
    message('')
    remember(true)
    render()
  }

  async function enable() {
    const request = ++generation
    if (!navigator.geolocation) return disable('Location is unavailable in this browser.')
    message('Finding the next first and last light…')
    button.setAttribute('aria-pressed', true)
    button.title = 'Stop following first and last light'
    try {
      const { twilight } = await import('./twilight.js')
      if (request !== generation) return
      calculate = twilight
      watch = navigator.geolocation.watchPosition(({ coords }) => {
        if (request !== generation) return
        if (position && Math.abs(position.latitude - coords.latitude) < .001 &&
            Math.abs(position.longitude - coords.longitude) < .001) return
        position = { latitude: coords.latitude, longitude: coords.longitude }
        refresh(Date.now())
      }, error => {
        if (request !== generation) return
        disable(error.code === 1
          ? 'Location access is off. Allow location for this site to follow civil light.'
          : 'Unable to locate you. Try Civil light again later.')
      }, { maximumAge: 300000, timeout: 30000 })
    } catch {
      disable('Could not start civil light. Please try again.')
    }
  }

  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') disable()
    else prompt.showModal()
  }
  document.getElementById('enable-light').onclick = () => {
    prompt.close()
    enable()
  }

  async function resume() {
    try {
      if (localStorage.getItem(key) !== 'on') return
      const permission = await navigator.permissions.query({ name: 'geolocation' })
      if (permission.state === 'granted' && !generation) enable()
    } catch { /* Wait for a click if permission status is unavailable. */ }
  }
  window.addEventListener('storage', event => {
    if (event.key === null || (event.key === key && event.newValue === null)) disable()
  })
  resume()

  return {
    get rows() { return rows },
    update(now) {
      if (rows.some(row => row.start <= now)) refresh(now + 1000)
    },
  }
}
