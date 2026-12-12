import { srgbEncode } from '../colour/transfer'
import { fromChromaticity, mul, XYZ_TO_SRGB, P3_TO_XYZ, SRGB_TO_XYZ, type Mat3, type Vec3, type Xy } from '../colour/spaces'

export function chromaticity([x, y, z]: Vec3): Xy {
  const total = x + y + z
  return [x / total, y / total]
}

function primaries(matrix: Mat3): Xy[] {
  return [0, 1, 2].map(i => chromaticity([matrix[i]!, matrix[i + 3]!, matrix[i + 6]!]))
}

export const presets = {
  srgb: primaries(SRGB_TO_XYZ),
  p3: primaries(P3_TO_XYZ),
}

function cross(a: Xy, b: Xy, c: Xy): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

function hullHalf(sorted: Xy[]): Xy[] {
  const half: Xy[] = []
  for (const point of sorted) {
    while (half.length >= 2 && cross(half.at(-2)!, half.at(-1)!, point) <= 0) half.pop()
    half.push(point)
  }
  return half.slice(0, -1)
}

export const FIRST_NM = 380
export const LAST_NM = 700

/**
 * CIE 1931 2° spectral chromaticity from Thomas Puls's analytic approximation
 * (JCGT 14(1), 2025, chromaticity functions). The sigmoids approximate the
 * normalised coordinates directly, including where the eye's sensitivity fades.
 */
export function spectralChromaticity(nm: number): Xy {
  const sigmoid = (centre: number, slope: number) => 1 / (1 + Math.exp(slope * (centre - nm)))
  const y = 0.015917 / 2
    + 1.60616 * sigmoid(502.008, 0.0967029)
    - 0.80058 * sigmoid(513.882, 0.0881333)
    - 0.55039 * sigmoid(572.074, 0.0499662)
  const z = 0.87853 * sigmoid(500.859, -0.1076130)
    - 0.05693 * sigmoid(470.256, -0.0756868)
  return [1 - y - z, y]
}

// Take the convex hull of sampled single wavelengths. The long nearly straight
// edges close the gamut under mixing and smooth small kinks in the analytic fit.
const samples = Array.from({ length: LAST_NM - FIRST_NM + 1 }, (_, i) => spectralChromaticity(i + FIRST_NM))
  .sort(([x, y], [u, v]) => x - u || y - v)

export const visibleOutline = [...hullHalf(samples), ...hullHalf(samples.toReversed())]

function area(points: readonly Xy[]): number {
  return Math.abs(points.reduce((sum, [x, y], i) => {
    const [u, v] = points[(i + 1) % points.length]!
    return sum + x * v - y * u
  }, 0)) / 2
}

const visibleArea = area(visibleOutline)

export function coverage(points: readonly Xy[]): number {
  return 100 * area(points) / visibleArea
}

/** Closest point of a counterclockwise convex diagram, in its x,y coordinates. */
export function nearestInPolygon(point: Xy, polygon: readonly Xy[]): Xy {
  let nearest = point
  let distance = Infinity
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]!
    const b = polygon[(i + 1) % polygon.length]!
    if (cross(a, b, point) >= 0) continue
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    const projected: Xy = [a[0] + t * dx, a[1] + t * dy]
    const squared = (point[0] - projected[0]) ** 2 + (point[1] - projected[1]) ** 2
    if (squared < distance) {
      nearest = projected
      distance = squared
    }
  }
  return nearest
}

export function clampToOutline(point: Xy): Xy {
  return nearestInPolygon(point, visibleOutline)
}

/** Nearest sRGB chromaticity in the x,y diagram, with its brightest channel at full scale. */
export function spectrumRgb(nm: number): Vec3 {
  const closest = nearestInPolygon(spectralChromaticity(nm), presets.srgb)
  const linear = mul(XYZ_TO_SRGB, fromChromaticity(...closest))
  const peak = Math.max(...linear)
  return linear.map(value => Math.round(255 * srgbEncode(Math.max(0, value / peak)))) as Vec3
}
