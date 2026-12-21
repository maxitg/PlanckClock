import { calibration, places } from './clock.js'

// Within each group, read from right to left: base, mo-, du-, tri-.
const prefixes = ['', 'mo', 'du', 'tri']
const scales = {
  doz: {
    example: 'Continental drift',
    steps: [
      'At two centimeters a year, a continent moves about 214 km in a doz.',
      'About one tick separates the first dinosaurs from the asteroid that ended the Cretaceous.',
      'The entire history of Earth fits into fewer than two ticks.',
      'Even three times the age of the universe wouldn’t move this digit from zero.',
    ],
  },
  und: {
    example: 'Generations',
    steps: [
      'Six generations of 27 years each fit into one und.',
      'One tick ago, the Great Pyramid of Giza was already nearly 2,000 years old.',
      'Earth’s tilt swings from its shallowest to its steepest and back in about one tick.',
      'The giant eruption that formed Yellowstone’s present caldera was less than a tick ago.',
    ],
  },
  dec: {
    example: 'Earth’s rotation',
    steps: [
      'Earth turns about 329° in a dec, leaving just 31° to finish a spin.',
      'Start at a new Moon and you’ll see an almost full Moon one tick later.',
      'Venus completes an orbit around the Sun and still falls 14° short of a full spin.',
      'The Sun’s magnetic poles trade places roughly once per tick.',
    ],
  },
  nov: {
    example: 'Earth to Moon',
    steps: [
      'A radio message from Earth would be almost at the Moon by the next tick.',
      'Usain Bolt’s 200 m sprint in Berlin fits into one tick with 0.05 seconds to spare.',
      'A five-minute song leaves eight seconds for applause.',
      'Sunlight reaching Saturn’s rings is about one tick old.',
    ],
  },
  oct: {
    example: 'Digital audio',
    steps: [
      'At 48 kHz, audio samples arrive just over one oct apart.',
      'While the lightning flash races ahead, the thunder travels just ten centimeters.',
      'Pluck a violin’s A string at 440 Hz and it vibrates just over twice in a tick.',
      'A 90 mph fastball flies about three meters in one tick.',
    ],
  },
  sept: {
    example: 'CPU cycle',
    steps: [
      'A 3.6 GHz computer processor completes about one cycle in a sept.',
      'The electric field in a 2.45 GHz microwave oven oscillates about eleven times.',
      'A car racing along at 100 km/h advances just two micrometers.',
      'At a million frames per second, one tick lasts barely longer than one frame.',
    ],
  },
  sext: {
    example: 'Infrared light',
    steps: [
      'One cycle of near-infrared light, or two of deep red, fits into this tick.',
      'A laser pulse this short is about as long as a 20-micrometer cell is wide.',
      'In a glass of water, a hydrogen bond between molecules lasts about one tick.',
      'At 100 gigabits per second you can send one bit and most of the next.',
    ],
  },
  quint: {
    example: 'Atomic scale',
    steps: [
      'Light takes about five quints to cross an atom a tenth of a nanometer wide.',
      'Stretch this tick to a second and a real second would outlast two ages of the universe.',
      'A flash this short would span about 15 rungs of the DNA ladder.',
      'One of the 250-attosecond flashes behind the 2023 physics Nobel fits inside a tick.',
    ],
  },
  quad: {
    example: 'Proton scale',
    steps: [
      'Light needs about six of these ticks to cross a proton.',
      'A flash lasting one tick would be about as long as a carbon nucleus is wide.',
      'Line up five uranium nuclei and light could cross the whole row in a tick.',
      'A photon with this period nearly matches the mass energy of an electron–positron pair.',
    ],
  },
  tri: {
    example: 'LHC scale',
    steps: [
      'The Large Hadron Collider’s 13.6 TeV collision energy corresponds to about 3.2 tris (ℏ/E).',
      'A photon with this period would pack more energy than an entire LHC proton collision.',
      'Put the top quark’s rest energy into ℏ/E and you get almost exactly one tick.',
      'At Japan’s SuperKEKB collider, the collision energy of 10.58 GeV gives ℏ/E of about one tick.',
    ],
  },
  bi: {
    example: 'Unknown',
    steps: [
      'A 32-bit counter advancing every Planck interval would wrap back to zero in one tick.',
      'If this tick lasted a second, a single attosecond would stretch to 8.6 million years.',
      'Enlarge a proton to the size of Earth and a one-tick light pulse grows to about 13 cm.',
      'The energy scale here (ℏ/t) is about 51 times the LHC’s proton collision energy.',
    ],
  },
  myr: {
    example: 'Unknown',
    steps: [
      'Count Planck intervals from 0000 through FFFF in hex and you’ve filled one myr.',
      'Give every possible sequence of 20 coin flips one Planck interval. They fill one tick.',
      'Flash a new 24-bit color every Planck interval and the whole palette fits in a tick.',
      'If each Planck length were a millimeter, a one-tick light pulse would stretch 268 km.',
    ],
  },
  unit: {
    example: 'Planck time',
    steps: [
      'This digit counts Planck intervals. Whether time itself ticks is an open question.',
      'All sixteen numerals take a turn in the last position during this tick.',
      'Paint one pixel per Planck interval and you can finish a 16 × 16 sprite in a tick.',
      'Lay out 64 chessboards. Every square gets one Planck interval.',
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
// the unit so omitting the initial zero never changes the scale.
export function digitScale(index) {
  const name = places[Math.floor(index / 4)]
  const offset = 3 - index % 4
  const prefix = prefixes[offset]
  const joiner = prefix && /^[aeiou]/.test(name) ? '-' : ''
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
