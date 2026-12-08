// Transfer functions between encoded and linear values on 0..1.
// Negative input mirrors through zero, so out-of-gamut values keep their sign.

const A98_GAMMA = 563 / 256

/** sRGB (IEC 61966-2-1): encoded value to linear light. */
export function srgbDecode(v: number): number {
  const a = Math.abs(v)
  const linear = a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4
  return Math.sign(v) * linear
}

/** sRGB: linear light to encoded value. */
export function srgbEncode(v: number): number {
  const a = Math.abs(v)
  const encoded = a <= 0.04045 / 12.92 ? a * 12.92 : 1.055 * a ** (1 / 2.4) - 0.055
  return Math.sign(v) * encoded
}

/** Adobe RGB (1998): encoded value to linear light, a pure power of 563/256. */
export function a98Decode(v: number): number {
  return Math.sign(v) * Math.abs(v) ** A98_GAMMA
}

/** Adobe RGB (1998): linear light to encoded value. */
export function a98Encode(v: number): number {
  return Math.sign(v) * Math.abs(v) ** (1 / A98_GAMMA)
}
