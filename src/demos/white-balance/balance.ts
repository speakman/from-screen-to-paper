import { bradford, WHITE_D65 } from '../../colour/adapt'
import { planckianXy } from '../../colour/cct'
import { fromChromaticity, mul, mulMat, SRGB_TO_XYZ, XYZ_TO_SRGB, type Vec3, type Xy } from '../../colour/spaces'
import { srgbDecode } from '../../colour/transfer'
import type { PixelMap } from '../../ui/photo'

export const MIN_KELVIN = 2000
export const MAX_KELVIN = 10000
export const MAX_TINT = 40
const tintStep = 0.001

function toUv(x: number, y: number): Xy {
  const denominator = -2 * x + 12 * y + 3
  return [4 * x / denominator, 6 * y / denominator]
}

function locus(temperature: number): Xy {
  return toUv(...planckianXy(temperature))
}

function normal(temperature: number): Xy {
  const [u0, v0] = locus(temperature - 1)
  const [u1, v1] = locus(temperature + 1)
  const length = Math.hypot(u1 - u0, v1 - v0)
  return [(v1 - v0) / length, (u0 - u1) / length]
}

/** Estimate source white using a temperature and a signed CIE 1960 u,v offset. */
export function whiteAt(temperature: number, tint: number): Vec3 {
  const [u0, v0] = locus(temperature)
  const [du, dv] = normal(temperature)
  const u = u0 + tint * tintStep * du
  const v = v0 + tint * tintStep * dv
  const d = 2 * u - 8 * v + 4
  return fromChromaticity(3 * u / d, 2 * v / d)
}

export function sampledWhite(sample: Vec3): Vec3 | undefined {
  const xyz = mul(SRGB_TO_XYZ, sample.map(srgbDecode) as Vec3)
  if (xyz[1] === 0) return undefined
  return [xyz[0] / xyz[1], 1, xyz[2] / xyz[1]]
}

export function fitWhite([x, y, z]: Vec3): { temperature: number; tint: number } | undefined {
  const sum = x + y + z
  const [u, v] = toUv(x / sum, y / sum)
  const distance = (temperature: number) => {
    const [ut, vt] = locus(temperature)
    return (ut - u) ** 2 + (vt - v) ** 2
  }
  let low = MIN_KELVIN
  let high = MAX_KELVIN
  while (high - low > 0.5) {
    const third = (high - low) / 3
    if (distance(low + third) < distance(high - third)) high -= third
    else low += third
  }
  const temperature = Math.round((low + high) / 2)
  const [ut, vt] = locus(temperature)
  const [du, dv] = normal(temperature)
  const tint = Math.min(MAX_TINT, Math.max(-MAX_TINT, Math.round(((u - ut) * du + (v - vt) * dv) / tintStep)))
  // Allow for rounding to the controls' precision, including the 1 K step.
  const residual = Math.hypot(u - (ut + tint * tintStep * du), v - (vt + tint * tintStep * dv))
  if (residual <= 0.6 * tintStep) return { temperature, tint }
}

/** Adapt in linear light. Leave display encoding and clipping to the caller. */
export function balanceMap(white: Vec3): PixelMap {
  const matrix = mulMat(XYZ_TO_SRGB, mulMat(bradford(white, WHITE_D65), SRGB_TO_XYZ))
  return (r, g, b, out) => {
    const red = srgbDecode(r)
    const green = srgbDecode(g)
    const blue = srgbDecode(b)
    out[0] = matrix[0] * red + matrix[1] * green + matrix[2] * blue
    out[1] = matrix[3] * red + matrix[4] * green + matrix[5] * blue
    out[2] = matrix[6] * red + matrix[7] * green + matrix[8] * blue
  }
}
