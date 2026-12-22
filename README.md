# [Interplanetary Time (IPT)](https://planckclock.org/)

Interplanetary Time, formerly Planck Clock, counts Planck intervals since the Big Bang in hexadecimal.

[![Interplanetary Time above a mountain skyline with an example event board](READMEImages/clock.webp)](https://planckclock.org/)

## Reading the clock

The clock omits the leading zero and trailing dot; each separator precedes the next group, with `·` starting the sub-nov display. Each mark names the place just before it.

| Mark | Place | One step |
| --- | --- | --- |
| ∷ | doz | 10.72 million years |
| ∵ | und | 163.63 years |
| : | dec | 21 hours 53 minutes |
| · | nov | 1.202 seconds |

The rightmost digit of the full count advances once per **plin**, short for *Planck interval*. A plin is the clock’s estimate of the Planck time. The clock counts whole plins whether or not physical time is discrete.

| Hexadecimal count | IPT name | Plins (decimal) |
| --- | --- | ---: |
| `0x1` | plin | 1 |
| `0x10` | moplin | 16 |
| `0x100` | duplin | 256 |
| `0x1000` | triplin | 4,096 |
| `0x10000` | myr | 65,536 |

Within each group, the prefixes *mo-*, *du-* and *tri-* move one, two and three digits to the left. Read leftward from the colon to get *dec*, *modec*, *dudec* and *tridec*. Insert a *v* before a vowel, as in *duvund* and *movoct*.

For a short appointment, take two digits from each side of the colon. In `01:8C`, the day is `01` and the time slot is `8C`. One slot lasts a dunov, about five minutes and eight seconds. This short reading repeats every dudec, about 233 Earth days.

Open **Reading guide** to expand the live clock and replace the events board with the guide. Each group shows how long its rightmost digit takes to advance. Select any digit or use the left and right arrows to move one place at a time. **Back to events** or Escape restores the previous view, including an unfinished edit. If **Below the nov** is off, the guide shows a still blend of the fast digits.

For intervals under a year, the guide also gives the distance light travels in a vacuum during one tick, following the [natural units convention *c* = 1](https://math.ucr.edu/home/baez/physics/Relativity/SpeedOfLight/fast_light.html). For example, `1 mosept ≈ 4.48 ns ≈ 1.34 m`. Both conversions use the unrounded clock interval. For longer ticks, light-years would repeat the value in years. A duvund, for example, lasts about as long as [one cycle of Earth’s axial tilt](https://science.nasa.gov/science-research/earth-science/milankovitch-orbital-cycles-and-their-role-in-earths-climate/).

The comparisons describe physical scales. A sept is about one cycle of a 3.6 GHz processor. At the [Large Hadron Collider’s 13.6 TeV collision energy](https://home.cern/science/accelerators/large-hadron-collider), the characteristic time [ℏ](https://physics.nist.gov/cuu/pdf/JPCRD2022CODATA.pdf#page=45)/E is about 3.2 tris. This expresses an energy as a time scale. It does not measure the duration or spacing of collisions. A photon’s full wave period is *h/E*, or 2π times that characteristic time.

The moplin and duplin examples use [two proposed energy scales](https://arxiv.org/pdf/hep-ph/0612206#page=2). For a weakly coupled heterotic string model at 5 × 10¹⁷ GeV, ℏ/E is about 1.5 moplins. At a grand unification scale of 2 × 10¹⁶ GeV, ℏ/E is about 2.4 duplins.

The **triplin** example uses a hypothetical force carrier. In [Buchmüller, Domcke and Schmitz’s model](https://arxiv.org/pdf/1202.6679#page=14), the end of inflation produces heavy bosons that couple to baryon number minus lepton number (B−L). Their decays help populate the early universe with heavy neutrinos. A single such boson at rest has a 50% chance of decaying within about 1.2 triplins. This estimate depends on the model and has no experimental confirmation.

The authors use *g*² ≈ π/6 and *v* = 5 × 10¹⁵ GeV (sections 2.2 and 4). Equation (6) gives the boson’s rest energy E₀ = √8 × *g* × *v* ≈ 1.02 × 10¹⁶ GeV. Neglecting the much smaller masses of the decay products, the [sum of squared charges](https://arxiv.org/pdf/1307.3887#page=110) in equation (17) is 13 + 3 = 16. This gives a total decay width Γ ≈ *g*² E₀/π ≈ 1.71 × 10¹⁵ GeV and a half-life ℏ ln(2)/Γ ≈ 2.68 × 10⁻⁴⁰ seconds, or 1.21 triplins.

Switch between Argam numerals and A–F. Copying gives plain hex with the internal place marks only, for example `505∷EAD2∵9544:7000` or `9544:7000` in compact mode.

- **Display** offers a compact dec-and-nov view, the 36 places below the nov, optional human-scale highlighting and local Gregorian dates. The clock starts expanded with the sub-nov places shown (unless reduced motion is preferred); compact mode centers the colon, and highlighting starts off. Your choices are saved in this browser.
- **Below the nov** blends numeral shapes according to the fraction of a frame spent on each digit. The renderer counts complete cycles and weights the remaining partial cycle. When the difference from equal weights falls below one part in 4,096, it reuses the average of all sixteen shapes. Each bar under a mark shifts it sixteen places to the right.
- **Zen** leaves only the reading on screen. Tap anywhere or press Escape to return.

## Events

Choose **Add event** to insert a row. Enter a start and optional end in IPT or local Gregorian time. Switch formats to check the conversion, including Gregorian seconds. Distant events show unds and decs (`und∵dec`) in the table to fit. Click an event name to see both dates, with editing controls in the expanded row on small screens. Durations use hexadecimal decs and novs, and progress is the hexadecimal fraction elapsed.

The numeral switch applies to every IPT reading, including events. In Argam mode, type A–F or a–f to see the corresponding digits in the time fields. You can switch numerals mid-edit. Copy and paste still use plain hexadecimal text.

A mark fixes the places of the digits around it. The editor picks the nearest matching interval relative to when the row opened, breaking ties toward the future, then uses the beginning of that interval. For example, around `9544:5B00`, both `44:70` and `:70` select `9544:7000`. Add more leading digits to disambiguate distant dates. The editor accepts ∷, ∵, : and ·, a period for ·, and optional IPT or IPTv1 suffixes. You can enter up to two digits after · within the millisecond resolution of saved dates.

Countdowns and durations under one dec show whole novs without leading zeros, as in `95·`. From one dec onward, the colon separates decs from four nov digits, as in `1:0095`.

Each countdown ticks in novs relative to the exact event time. A countdown reaches `0·` when its event occurs. After that, it counts complete elapsed novs with a minus sign. Each end time has its own tick schedule, including dates entered in Gregorian seconds and the solar events below.

Events are saved locally as Unix milliseconds. They stay on the same browser profile and origin, survive a calibration change, and disappear if you clear site data. Use **Export events** before changing browsers or domains, then **Import events** on the new site. Imports skip duplicate entries and preserve other events. There is no server-side event store.

### First and last light

Choose **Civil light** and allow location access to follow the next civil dawn and dusk as you move. The clock remembers your choice in this browser and requests your current location on each visit until you turn Civil light off. Your browser may ask for permission again. If location is unavailable, use **Retry**. The site uses your coordinates locally without storing or transmitting them.

The clock uses the [US Naval Observatory definition](https://aa.usno.navy.mil/faq/RST_defs) of civil twilight. It searches up to 370 days ahead for each crossing of −6° solar altitude independently, including during polar day and night. These are ideal-horizon estimates. Terrain and weather can change how much light you see.

## Clock calibration v1

The version identifies the conversion between Earth time and the count. Version 1 gives the [previous web clock's constants](https://github.com/maxitg/PlanckClock/blob/350fb09/index.html#L66-L72) their first explicit label. With Unix time in milliseconds, the formula is

```text
epoch = 8071833529780809902742760646451040575040216335127996084558318
rate  = 1.85488921611077614362073522501613984835872810662879 × 10^40
count = floor(epoch + milliseconds × rate)
```

[The implementation](clock.js) uses a rational rate and native BigInt arithmetic, rounding down only once. The browser supplies Unix time. The optional fast digits use consecutive animation timestamps at microsecond resolution when available. The extra digits specify a reproducible convention, with no claim to physical precision beyond the input clock or the underlying measurements.

### December 2026 review

- **Age.** The convention implies about 13.7896 billion Julian years. Under flat ΛCDM, [Planck 2015](https://arxiv.org/pdf/1502.01589#page=32) reported 13.799 ± 0.021 billion years for a combined data set. The newer [CMB-SPA and DESI fit, Table VI](https://arxiv.org/pdf/2506.20707#page=47) gives 13.781 ± 0.012 billion years. The inferred age depends on the cosmological model and data set.
- **Rate.** One v1 interval lasts about 5.39115755 × 10⁻⁴⁴ s. [CODATA 2014](https://physics.nist.gov/cuu/pdf/CODATA_RMP2016.pdf#page=56) gave 5.39116(13) × 10⁻⁴⁴ s. The [2022 adjustment](https://physics.nist.gov/cuu/pdf/JPCRD2022CODATA.pdf#page=45) gives 5.391247(60) × 10⁻⁴⁴ s. The v1 interval falls 1.49 standard uncertainties below that central value.

Keep v1 until either uncertainty falls by a factor of 16 (`0x10`), the precision gain for one hexadecimal place. Neither measurement reached that threshold in this comparison.

With a fixed rate, revising the age changes the starting count by a constant offset at every date. Revising the number of Planck intervals per second changes the rate. For continuity, choose the new starting count so most digits agree when the new version takes effect. The difference due to the rate change grows with the time from that instant, in both the past and the future. Saved events retain their Unix timestamps even when their IPT readings change. Increment the calibration version and keep earlier reference readings in the tests.

## Development

Serve the repository root over HTTP, for example with `python3 -m http.server 8000`, then open [localhost:8000](http://localhost:8000/). Run `npm test` with Node.js 22 or later. No package installation or build step is needed.

If you change the Argam drawings in [display.js](display.js), run `uv run tools/argam.py` to regenerate [the web font](assets/argam.woff2) used for text and inputs.

[GitHub Actions](https://github.com/maxitg/PlanckClock/actions/workflows/ci.yml) runs the same test suite on Node.js 22, 24 and 26 for pushes and pull requests.

GitHub Pages serves the root of `master`. All assets use relative paths. The [Astronomy Engine module](vendor/README.md) loads on demand for civil light. The site uses [Michael De Vlieger’s Hexadecimal Argam](https://www.vincico.com/arqam/arqamexample20090611.pdf) as drawn for *Sixteen digits on the Planck clock*, [Manrope](assets/manrope-OFL.txt) under the SIL Open Font License, and a generated night landscape.
