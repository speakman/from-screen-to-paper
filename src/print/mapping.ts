// How a photograph's colour is mapped onto a paper. No dye amounts are solved
// for: the sRGB colour is adapted to the reference light's white, its tone
// range is scaled onto the paper's (black point compensation), and its chroma
// is then fitted to the paper's boundary at unchanged lightness and hue.
// Chroma and hue are measured from the paper's neutral axis, so neutrals are
// never changed and screen white and black land exactly on paper white and
// black.
import { labToXyz, xyzToLab } from '../colour/lab'
import type { Vec3 } from '../colour/spaces'
import { axisPoint, maxChroma } from './gamut'
import { paper, type IntentId, type PaperId } from './model'
import { REFERENCE_WHITE, screenXyz, toneScaleXyz } from './tone'

/** Chroma below this share of the paper's boundary is left unchanged by 'perceptual'. */
const KNEE = 0.6

/** Encoded sRGB to Lab on the paper after tone scaling only, relative to the reference light's white. */
export function toneScaled(paperId: PaperId, r: number, g: number, b: number): Vec3 {
  return xyzToLab(toneScaleXyz(paper(paperId), screenXyz(r, g, b)), REFERENCE_WHITE)
}

/**
 * The 'perceptual' rule. Chroma is unchanged where the screen reaches no
 * further than the paper, or below the knee; above the knee, the range from
 * the knee to the screen's boundary is mapped linearly onto the range from the
 * knee to the paper's boundary. It never raises chroma.
 */
export function compressChroma(c: number, paperMax: number, screenMax: number): number {
  const knee = KNEE * paperMax
  if (screenMax <= paperMax || c <= knee) return c
  return knee + ((c - knee) * (paperMax - knee)) / (screenMax - knee)
}

/** Encoded sRGB to XYZ of the print under the reference light, relative to that light's white. */
export function printColour(paperId: PaperId, intent: IntentId, r: number, g: number, b: number): Vec3 {
  const lab = toneScaled(paperId, r, g, b)
  const [l, a, b2] = lab
  const [a0, b0] = axisPoint(paperId, l)
  const c = Math.hypot(a - a0, b2 - b0)
  if (c === 0) return labToXyz(lab, REFERENCE_WHITE)
  const h = (Math.atan2(b2 - b0, a - a0) * 180) / Math.PI
  const paperMax = maxChroma(paperId, l, h)
  const fitted = intent === 'relative' ? c : compressChroma(c, paperMax, maxChroma(`screen-on-${paperId}`, l, h))
  // For 'relative' this is the clip. For 'perceptual' it holds the result on
  // the paper where the screen's reach, found by bisection, falls a hair short
  // of the colour's own chroma and compression would leave it a hair beyond.
  const scale = Math.min(fitted, paperMax) / c
  if (scale >= 1) return labToXyz(lab, REFERENCE_WHITE)
  return labToXyz([l, a0 + (a - a0) * scale, b0 + (b2 - b0) * scale], REFERENCE_WHITE)
}
