// Chromatic adaptation with the Bradford cone-response transform.
import { D50_XY, D65_XY, fromChromaticity, frozen, invert, mul, mulMat, type Mat3, type Vec3 } from './spaces'

/** CIE D65 white, Y = 1. */
export const WHITE_D65: Vec3 = frozen(fromChromaticity(...D65_XY))
/** CIE D50 white, Y = 1. */
export const WHITE_D50: Vec3 = frozen(fromChromaticity(...D50_XY))

const BRADFORD: Mat3 = [
  0.8951, 0.2664, -0.1614,
  -0.7502, 1.7135, 0.0367,
  0.0389, -0.0685, 1.0296,
]
const BRADFORD_INVERSE = invert(BRADFORD)

/** The matrix taking XYZ seen under `fromWhite` to XYZ that looks the same under `toWhite`. */
export function bradford(fromWhite: Vec3, toWhite: Vec3): Mat3 {
  const [s0, s1, s2] = mul(BRADFORD, fromWhite)
  const [d0, d1, d2] = mul(BRADFORD, toWhite)
  const scale: Mat3 = [d0 / s0, 0, 0, 0, d1 / s1, 0, 0, 0, d2 / s2]
  return mulMat(BRADFORD_INVERSE, mulMat(scale, BRADFORD))
}
