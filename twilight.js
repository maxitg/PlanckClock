import { Observer, SearchAltitude } from './vendor/astronomy.js'

// Civil dawn and dusk are independent crossings. At the poles the next one
// can be months away, and dusk may precede dawn even over that whole period.
export function twilight({ latitude, longitude }, now) {
  const here = new Observer(latitude, longitude, 0)
  return [1, -1].map(direction => {
    const time = SearchAltitude('Sun', here, direction, new Date(now), 370, -6)
    if (!time) throw new Error('No crossing found within 370 days')
    return {
      name: direction === 1 ? 'First light' : 'Last light',
      start: time.date.getTime(),
      end: null,
      solar: true,
    }
  })
}
