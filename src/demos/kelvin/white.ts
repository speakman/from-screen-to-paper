import { whiteXy, xyToXyz } from '../../colour/cct'
import { D65_XY, mul, XYZ_TO_SRGB, type Vec3, type Xy } from '../../colour/spaces'

export const SCREEN_WHITE_K = 6504
const daylightWhite = whiteXy(SCREEN_WHITE_K)

export function lightXy(kelvin: number): Xy {
  const [x, y] = whiteXy(kelvin)
  // The daylight fit differs slightly from the tabulated D65 chromaticity.
  // Anchor the curve to that white without a discontinuity at its mark.
  return [D65_XY[0] + (x - daylightWhite[0]), D65_XY[1] + (y - daylightWhite[1])]
}

export function sheetRgb(kelvin: number): Vec3 {
  const [r, g, b] = mul(XYZ_TO_SRGB, xyToXyz(lightXy(kelvin)))
  const scale = 0.45 / Math.max(1, r, g, b)
  return [r * scale, g * scale, b * scale]
}
