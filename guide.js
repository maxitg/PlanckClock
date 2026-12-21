import { calibration, places } from './clock.js'

const scales = {
  doz: ['Continental drift', 'At two centimeters a year, a continent moves about 214 km in a doz.'],
  und: ['Generations', 'Six generations of 27 years each fit into one und.'],
  dec: ['Earth’s rotation', 'One dec is about two hours shorter than an Earth day.'],
  nov: ['Earth to Moon', 'In one nov, light travels about 360,000 km, almost the distance to the Moon.'],
  oct: ['Digital audio', 'At 48 kHz, audio samples arrive just over one oct apart.'],
  sept: ['CPU cycle', 'A 3.6 GHz computer processor completes about one cycle in a sept.'],
  sext: ['Infrared light', 'Infrared light with a wavelength of 1.28 µm oscillates once per sext.'],
  quint: ['Atomic scale', 'Light takes about five quints to cross an atom 0.1 nanometers wide.'],
  quad: ['Proton scale', 'Light travels 0.3 femtometers in a quad, a fraction of a proton’s width.'],
  tri: ['LHC scale', 'The Large Hadron Collider’s 13.6 TeV collision energy corresponds to about 3.2 tris (ℏ/E).'],
  bi: ['Unknown', 'What happens in a bi is unknown. This scale is beyond the LHC’s reach.'],
  myr: ['Unknown', 'Even this unexplored interval spans 65,536 Planck intervals.'],
  unit: ['Planck time', 'One step here adds a single Planck interval to the count.'],
}

const interval = Number(calibration.ticksPerMsDenominator) / Number(calibration.ticksPerMsNumerator) / 1000
const year = 365.25 * 86400
const rounded = value => value.toLocaleString('en-US', { maximumSignificantDigits: 3 })

function scientific(value) {
  const [mantissa, power] = value.toExponential(2).split('e-')
  return Number(mantissa) + ' × 10⁻' + power.replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])
}

function duration(seconds) {
  const years = seconds / year
  if (years >= 1e9) return rounded(years / 1e9) + ' billion years'
  if (years >= 1e6) return Number((years / 1e6).toFixed(2)) + ' million years'
  if (years >= 1) return years.toLocaleString('en-US', { maximumFractionDigits: years >= 1000 ? 0 : 2 }) + ' years'
  if (seconds >= 86400) return rounded(seconds / 86400) + ' days'
  if (seconds >= 3600) return Math.floor(seconds / 3600) + ' h ' + Math.round(seconds % 3600 / 60) + ' min'
  if (seconds >= 60) return Math.floor(seconds / 60) + ' min ' + Math.round(seconds % 60) + ' s'
  if (seconds >= 1) return Number(seconds.toPrecision(4)) + ' seconds'
  for (const [i, unit] of ['ms', 'µs', 'ns', 'ps', 'fs'].entries()) {
    const value = seconds * 1000 ** (i + 1)
    if (value >= 1) return rounded(value) + ' ' + unit
  }
  return scientific(seconds) + ' s'
}

function lightTravel(seconds) {
  const meters = seconds * 299792458
  let distance
  if (seconds >= year) distance = rounded(seconds / year) + ' light-years'
  else if (meters >= 1000) distance = rounded(meters / 1000) + ' km'
  else if (meters >= 1) distance = rounded(meters) + ' m'
  else if (meters >= 1e-3) distance = rounded(meters * 1000) + ' mm'
  else if (meters >= 1e-6) distance = rounded(meters * 1e6) + ' µm'
  else if (meters >= 1e-9) distance = rounded(meters * 1e9) + ' nm'
  else distance = scientific(meters) + ' m'
  return 'In one step of this digit, light travels about ' + distance + '.'
}

// Each name refers to the rightmost digit of its group. Work back from
// the unit so omitting the initial zero never changes the scale.
export function digitScale(index) {
  const name = places[Math.floor(index / 4)]
  const [example, comparison] = scales[name]
  const count = 16 ** (3 - index % 4)
  const seconds = interval * 16 ** (places.length * 4 - 1 - index)
  const amount = count === 1 ? '1 ' + name : count.toLocaleString('en-US') + ' × ' + name
  return {
    name, example, seconds, amount, duration: duration(seconds),
    description: count === 1 ? comparison : lightTravel(seconds),
  }
}

const byId = id => document.getElementById(id)

export function annotateClock() {
  const groups = document.querySelectorAll('#clock .group, #fractions .fraction')
  const buttons = []
  const first = byId('clock').classList.contains('padded') ? 1 : 0
  const slower = byId('slower')
  const faster = byId('faster')
  let selected

  function select(index) {
    if (index < first || index >= buttons.length || index === selected) return
    if (selected !== undefined) {
      buttons[selected].tabIndex = -1
      buttons[selected].removeAttribute('aria-current')
    }
    selected = index
    buttons[index].tabIndex = 0
    buttons[index].setAttribute('aria-current', 'true')
    slower.disabled = index === first
    faster.disabled = index === buttons.length - 1
    const scale = digitScale(index)
    byId('step').textContent = scale.amount + ' ≈ ' + scale.duration
    byId('comparison').textContent = scale.description
  }

  // A pointer click on a button can leave focus on the body in Safari.
  document.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    if (event.altKey || event.metaKey || event.ctrlKey || byId('guide').hidden) return
    if (event.target !== document.body && !event.target.closest('.place-guide, #scale')) return
    event.preventDefault()
    select(selected + (event.key === 'ArrowRight' ? 1 : -1))
    buttons[selected].focus()
  })

  groups.forEach((group, i) => {
    group.querySelector('svg').setAttribute('aria-hidden', 'true')
    const guide = document.createElement('div')
    guide.className = 'place-guide'
    for (let j = 0; j < 4; j++) {
      const index = 4 * i + j
      const scale = digitScale(index)
      const button = document.createElement('button')
      button.tabIndex = -1
      button.setAttribute('aria-label', scale.amount + ', ' + scale.duration + (j === 3 ? ', ' + scale.example : ''))
      if (j === 3) {
        button.innerHTML = `<b>${scale.name}</b>${scale.duration}<small>${scale.example}</small>`
      }
      button.onclick = () => select(index)
      buttons.push(button)
      guide.append(button)
    }
    group.append(guide)
  })
  slower.onclick = () => select(selected - 1)
  faster.onclick = () => select(selected + 1)
  select(places.indexOf('nov') * 4 + 3)
}
