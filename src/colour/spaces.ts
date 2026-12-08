// Linear RGB ↔ CIE XYZ. Each matrix is derived from the space's primary
// chromaticities and its white point, so the white maps to exactly that white.

export type Vec3 = [number, number, number]
/** A 3×3 matrix in row-major order. */
export type Mat3 = [number, number, number, number, number, number, number, number, number]

export function mul(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ]
}

export function mulMat(a: Mat3, b: Mat3): Mat3 {
  const out = new Array<number>(9)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]
    }
  }
  return out as Mat3
}

export function invert(m: Mat3): Mat3 {
  const [a, b, c, d, e, f, g, h, i] = m
  const A = e * i - f * h
  const B = f * g - d * i
  const C = d * h - e * g
  const det = a * A + b * B + c * C
  if (det === 0) throw new Error('Matrix is singular')
  return [
    A / det, (c * h - b * i) / det, (b * f - c * e) / det,
    B / det, (a * i - c * g) / det, (c * d - a * f) / det,
    C / det, (b * g - a * h) / det, (a * e - b * d) / det,
  ]
}

/**
 * Freezes an exported constant so that an accidental in-place write throws
 * instead of corrupting every caller. The declared type stays mutable so that
 * the constant can still be passed wherever a `Vec3` or `Mat3` is expected.
 */
export function frozen<T extends object>(value: T): T {
  return Object.freeze(value) as T
}

/** XYZ with Y = 1 for a chromaticity x, y. */
export function fromChromaticity(x: number, y: number): Vec3 {
  return [x / y, 1, (1 - x - y) / y]
}

export type Xy = [number, number]

/** CIE D65 chromaticity, as used by sRGB, Display P3 and Adobe RGB. */
export const D65_XY: Xy = frozen([0.3127, 0.329])
/** CIE D50 chromaticity, the white of print viewing and of ICC profiles. */
export const D50_XY: Xy = frozen([0.3457, 0.3585])

/** The matrix taking linear RGB to XYZ for the given primaries and white. */
function rgbToXyz(red: Xy, green: Xy, blue: Xy, white: Xy): Mat3 {
  const [r, g, b] = [red, green, blue].map(([x, y]) => fromChromaticity(x, y))
  const primaries: Mat3 = [r[0], g[0], b[0], r[1], g[1], b[1], r[2], g[2], b[2]]
  const [sr, sg, sb] = mul(invert(primaries), fromChromaticity(...white))
  return [
    sr * r[0], sg * g[0], sb * b[0],
    sr * r[1], sg * g[1], sb * b[1],
    sr * r[2], sg * g[2], sb * b[2],
  ]
}

/** sRGB (IEC 61966-2-1), D65. */
export const SRGB_TO_XYZ = frozen(rgbToXyz([0.64, 0.33], [0.3, 0.6], [0.15, 0.06], D65_XY))
export const XYZ_TO_SRGB = frozen(invert(SRGB_TO_XYZ))

/** Display P3: DCI-P3 primaries with a D65 white. */
export const P3_TO_XYZ = frozen(rgbToXyz([0.68, 0.32], [0.265, 0.69], [0.15, 0.06], D65_XY))
export const XYZ_TO_P3 = frozen(invert(P3_TO_XYZ))

/** Adobe RGB (1998), D65. */
export const A98_TO_XYZ = frozen(rgbToXyz([0.64, 0.33], [0.21, 0.71], [0.15, 0.06], D65_XY))
export const XYZ_TO_A98 = frozen(invert(A98_TO_XYZ))

/** Relative luminance of linear sRGB, with the Rec. 709 weights. */
export function luminance(linearSrgb: Vec3): number {
  return 0.2126 * linearSrgb[0] + 0.7152 * linearSrgb[1] + 0.0722 * linearSrgb[2]
}
