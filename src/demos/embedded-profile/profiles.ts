import { A98_TO_XYZ, mul, SRGB_TO_XYZ, XYZ_TO_A98, XYZ_TO_SRGB, type Vec3 } from '../../colour/spaces'
import { a98Decode, a98Encode, srgbDecode } from '../../colour/transfer'
import type { PixelMap } from '../../ui/photo'

export const modes = ['correct', 'missing', 'wrong'] as const
export type ProfileMode = typeof modes[number]

export function fileChannels(rgb: Vec3, mode: ProfileMode): Vec3 {
  if (mode === 'wrong') return rgb
  const linear = rgb.map(srgbDecode) as Vec3
  return mul(XYZ_TO_A98, mul(SRGB_TO_XYZ, linear)).map(a98Encode) as Vec3
}

export function interpretPixel(rgb: Vec3, mode: ProfileMode): Vec3 {
  const encoded = fileChannels(rgb, mode)
  if (mode === 'missing') return encoded.map(srgbDecode) as Vec3
  return mul(XYZ_TO_SRGB, mul(A98_TO_XYZ, encoded.map(a98Decode) as Vec3))
}

export function profileMap(mode: ProfileMode): PixelMap | undefined {
  // Correct interpretation reconstructs the sRGB source mathematically. Using
  // its bytes directly also preserves exact boundary colours.
  if (mode === 'correct') return undefined
  return (r, g, b, out) => {
    const result = interpretPixel([r, g, b], mode)
    result.forEach((value, i) => { out[i] = Math.min(1, Math.max(0, value)) })
  }
}
