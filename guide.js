import { calibration, places } from './clock.js'

// Within each group, read from right to left: base, mo-, du-, tri-.
const prefixes = ['', 'mo', 'du', 'tri']
const scales = {
  doz: {
    example: 'Continental drift',
    steps: [
      'The Atlantic Ocean widens by about 270 km in a doz.',
      'The age of dinosaurs lasted about a modoz.',
      'Earth is about 1.7 dudoz old.',
      'An orange dwarf star burns hydrogen for roughly a tridoz.',
    ],
  },
  und: {
    example: 'Neptune’s orbit',
    steps: [
      'Neptune completes one orbit around the Sun in about an und.',
      'The Great Pyramid of Giza is about 2 movunds old.',
      'Earth’s axial tilt completes a full cycle in about a duvund.',
      'Yellowstone’s last supereruption happened about a trivund ago.',
    ],
  },
  dec: {
    example: 'Earth’s rotation',
    steps: [
      'Earth rotates about 330° on its axis in a dec.',
      'The Moon goes from new to full in about a modec.',
      'Venus orbits the Sun in about a dudec.',
      'The Sun’s magnetic poles flip roughly once a tridec.',
    ],
  },
  nov: {
    example: 'Earth to Moon',
    steps: [
      'Light takes about a nov to travel from Earth to the Moon.',
      'Usain Bolt ran 200 meters in almost exactly a monov.',
      'Sound waves make the Sun’s surface rise and fall about once a dunov.',
      'Sunlight takes about a trinov to reach Saturn.',
    ],
  },
  oct: {
    example: 'Digital audio',
    steps: [
      'At 48 kHz, digital audio samples arrive just over one oct apart.',
      'Sound travels about 10 cm through air in a movoct.',
      'A honeybee beats its wings about once a duvoct.',
      'Closing your eyelids in a blink takes about a trivoct.',
    ],
  },
  sept: {
    example: 'CPU cycle',
    steps: [
      'A 3.6 GHz computer processor completes about one cycle in a sept.',
      'A fluorescent dye molecule stays excited for about a mosept before emitting a photon.',
      'A computer processor takes about a dusept to fetch data from main memory.',
      'An 870 kHz AM radio wave oscillates once in a trisept.',
    ],
  },
  sext: {
    example: 'Infrared light',
    steps: [
      'Near-infrared light completes one wave cycle in a sext.',
      'A rhodopsin molecule in your retina twists to trigger vision in about 3 mosexts.',
      'A hydrogen bond in liquid water lasts about a dusext.',
      'A 60 GHz millimeter-wave signal oscillates about once in a trisext.',
    ],
  },
  quint: {
    example: 'Medical X-ray',
    steps: [
      'A 60 keV medical X-ray oscillates about once in a quint.',
      'Light crosses a water molecule in about a moquint.',
      'A soft X-ray wave oscillates once in a duquint.',
      'The 250-attosecond laser flashes behind the 2023 physics Nobel last about a triquint.',
    ],
  },
  quad: {
    example: 'Top quark',
    steps: [
      'A top quark lasts only about half a quad—too brief to bind with other quarks.',
      'Light crosses a carbon nucleus in about a moquad.',
      'A Higgs boson lives for about two-thirds of a duquad before decaying.',
      'A gamma ray able to create an electron–positron pair oscillates once in a triquad.',
    ],
  },
  tri: {
    example: 'LHC scale',
    steps: [
      'The Large Hadron Collider’s 13.6 TeV collision energy corresponds to about 3.2 tris (ℏ/E).',
      'A 17 TeV cosmic gamma ray from a pulsar nebula oscillates once in a motri.',
      'Light crosses the range of the weak nuclear force in about 2 dutris.',
      'SuperKEKB’s 10.58 GeV electron–positron collisions correspond to about a tritri (ℏ/E).',
    ],
  },
  bi: {
    example: 'Unknown',
    steps: [
      '????',
      '????',
      '????',
      'The highest-energy cosmic rays hit Earth’s atmosphere at a collision scale (ℏ/E) near a tribi.',
    ],
  },
  myr: {
    example: 'Seesaw scale?',
    steps: [
      'In the seesaw mechanism, heavy neutrinos at the myr scale (ℏ/E) explain tiny neutrino masses.',
      'In high-scale cosmic inflation, the early universe doubled in size roughly every momyr.',
      'In Peccei–Quinn theory, axion dark matter forms at an energy scale (ℏ/E) near a dumyr.',
      'Without new physics, the Higgs field turns unstable near the energy scale (ℏ/E) of a trimyr.',
    ],
  },
  plin: {
    example: 'Planck time',
    steps: [
      'A plin is this clock’s estimate of the Planck time. Whether time itself is discrete is an open question.',
      'At a proposed string scale of 5 × 10¹⁷ GeV, ℏ/E is about 1.5 moplins.',
      'The strong, weak and electromagnetic forces may unify near 2 × 10¹⁶ GeV (ℏ/E ≈ 2.4 duplins).',
      'In one model, B−L bosons produced at the end of inflation have a half-life of about 1.2 triplins.',
    ],
  },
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

const lengths = [
  [149597870700, 'AU'], [1000, 'km'], [1, 'm'], [1e-2, 'cm'], [1e-3, 'mm'],
  [1e-6, 'µm'], [1e-9, 'nm'], [1e-12, 'pm'], [1e-15, 'fm'],
]

function lightDistance(seconds) {
  // A number in light-years would just repeat the duration in years.
  if (seconds >= year) return ''
  const meters = seconds * 299792458
  for (const [size, unit] of lengths) {
    if (meters >= size) return rounded(meters / size) + ' ' + unit
  }
  return scientific(meters) + ' m'
}

// Each name refers to the rightmost digit of its group. Work back from
// the plin so omitting the initial zero never changes the scale.
export function digitScale(index) {
  // A cached clock.js can still call the last group "unit".
  const place = places[Math.floor(index / 4)]
  const name = place === 'unit' ? 'plin' : place
  const offset = 3 - index % 4
  const prefix = prefixes[offset]
  const joiner = prefix && /^[aeiou]/.test(name) ? 'v' : ''
  const amount = '1 ' + prefix + joiner + name
  const { example, steps } = scales[name]
  const seconds = interval * 16 ** (places.length * 4 - 1 - index)
  return {
    name, example, seconds, amount, duration: duration(seconds),
    distance: lightDistance(seconds), description: steps[offset],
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
    byId('step').innerHTML = `<span>${scale.amount} ≈ ${scale.duration}</span>` +
      (scale.distance ? ` <span>≈ ${scale.distance}</span>` : '')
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
      const label = [scale.amount, scale.duration, scale.distance, j === 3 && scale.example]
      button.setAttribute('aria-label', label.filter(Boolean).join(', '))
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
