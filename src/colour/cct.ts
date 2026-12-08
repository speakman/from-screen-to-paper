// Chromaticity of white light as a function of its colour temperature.
import { fromChromaticity, type Vec3, type Xy } from './spaces'

function checkRange(kelvin: number, low: number, high: number): void {
  if (!(kelvin >= low && kelvin <= high)) {
    throw new RangeError(`Temperature ${kelvin} K is outside ${low}..${high} K`)
  }
}

/**
 * Chromaticity of a Planck radiator, 1000..25000 K.
 *
 * Up to 15000 K: the rational approximation in CIE 1960 u, v by M. Krystek,
 * "An algorithm to calculate correlated colour temperature", Color Research
 * & Application 10(1), 38–40 (1985), valid 1000..15000 K.
 * Above: the cubic approximation in x, y by B. Kang et al., "Design of
 * advanced color temperature control system for HDTV applications", Journal
 * of the Korean Physical Society 41(6), 865–871 (2002), valid 1667..25000 K.
 * The two agree to about 1e-4 where they meet.
 */
export function planckianXy(kelvin: number): Xy {
  checkRange(kelvin, 1000, 25000)
  const t = kelvin
  if (t < 15000) {
    const u = (0.860117757 + 1.54118254e-4 * t + 1.28641212e-7 * t * t) / (1 + 8.42420235e-4 * t + 7.08145163e-7 * t * t)
    const v = (0.317398726 + 4.22806245e-5 * t + 4.20481691e-8 * t * t) / (1 - 2.89741816e-5 * t + 1.61456053e-7 * t * t)
    const d = 2 * u - 8 * v + 4
    return [(3 * u) / d, (2 * v) / d]
  }
  const x = -3.0258469e9 / t ** 3 + 2.1070379e6 / t ** 2 + 0.2226347e3 / t + 0.24039
  const y = 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483
  return [x, y]
}

/**
 * Chromaticity of CIE daylight, 4000..25000 K: the daylight locus of
 * CIE 15:2004 Colorimetry, after Judd, MacAdam and Wyszecki (1964).
 */
export function daylightXy(kelvin: number): Xy {
  checkRange(kelvin, 4000, 25000)
  const t = kelvin
  const x =
    t <= 7000
      ? -4.607e9 / t ** 3 + 2.9678e6 / t ** 2 + 0.09911e3 / t + 0.244063
      : -2.0064e9 / t ** 3 + 1.9018e6 / t ** 2 + 0.24748e3 / t + 0.23704
  return [x, -3 * x * x + 2.87 * x - 0.275]
}

/**
 * The white a kelvin control shows: a Planck radiator up to 4000 K, CIE
 * daylight from 5000 K, and a straight blend between the two in between.
 */
export function whiteXy(kelvin: number): Xy {
  if (kelvin <= 4000) return planckianXy(kelvin)
  if (kelvin >= 5000) return daylightXy(kelvin)
  const share = (kelvin - 4000) / 1000
  const p = planckianXy(kelvin)
  const d = daylightXy(kelvin)
  return [p[0] + share * (d[0] - p[0]), p[1] + share * (d[1] - p[1])]
}

/** XYZ with Y = 1 for a chromaticity. */
export function xyToXyz(xy: Xy): Vec3 {
  return fromChromaticity(xy[0], xy[1])
}
