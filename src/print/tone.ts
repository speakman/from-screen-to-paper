// Tone scaling of a screen colour onto a paper, in linear light, under the
// reference light, and the paper's neutral axis that it defines. Kept apart
// from the mapping because the gamut, which the mapping uses, needs it too.
import { bradford, WHITE_D65 } from '../colour/adapt'
import { labToXyz, xyzToLab } from '../colour/lab'
import { mul, SRGB_TO_XYZ, type Vec3 } from '../colour/spaces'
import { lightWhite, referenceLight } from '../colour/spectral'
import { srgbDecode } from '../colour/transfer'
import { paperBlack, paperWhite, type PaperParams } from './model'

/** XYZ of a perfect white under the reference light, Y = 1. */
export const REFERENCE_WHITE: Vec3 = lightWhite(referenceLight())

const D65_TO_REFERENCE = bradford(WHITE_D65, REFERENCE_WHITE)

/** Encoded sRGB to XYZ, adapted from D65 to the reference light's white. */
export function screenXyz(r: number, g: number, b: number): Vec3 {
  const linear: Vec3 = [srgbDecode(r), srgbDecode(g), srgbDecode(b)]
  return mul(D65_TO_REFERENCE, mul(SRGB_TO_XYZ, linear))
}

const ends = new Map<PaperParams, { white: Vec3; black: Vec3 }>()

/** The paper's white and black under the reference light, computed once per paper. */
export function paperEnds(p: PaperParams): { white: Vec3; black: Vec3 } {
  let found = ends.get(p)
  if (!found) {
    const light = referenceLight()
    found = { white: paperWhite(p, light), black: paperBlack(p, light) }
    ends.set(p, found)
  }
  return found
}

/**
 * The paper's neutral axis at a lightness: the tone-scaled screen grey with
 * that lightness, as a* and b*. Neutrals land on this axis, tint included, so
 * a paper's reach is measured from it. Outside the paper's range of lightness
 * it is the paper's black or white.
 */
export function paperAxis(p: PaperParams, lightness: number): [number, number] {
  const { white, black } = paperEnds(p)
  const y = labToXyz([lightness, 0, 0], REFERENCE_WHITE)[1]
  const t = Math.min(1, Math.max(0, (y - black[1]) / (white[1] - black[1])))
  const [, a, b] = xyzToLab([0, 1, 2].map((i) => black[i] + (white[i] - black[i]) * t) as Vec3, REFERENCE_WHITE)
  return [a, b]
}

/**
 * Scales XYZ relative to the reference white onto the paper's range,
 * component by component: the reference white lands on the paper's white and
 * zero on the paper's black. This is black point compensation.
 */
export function toneScaleXyz(p: PaperParams, xyz: Vec3): Vec3 {
  const { white, black } = paperEnds(p)
  return [0, 1, 2].map((i) => black[i] + ((white[i] - black[i]) * xyz[i]) / REFERENCE_WHITE[i]) as Vec3
}
