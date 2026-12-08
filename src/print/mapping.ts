// How a photograph's colour is mapped onto a paper. No dye amounts are solved
// for: the sRGB colour is adapted to the reference light's white, its tone
// range is scaled onto the paper's (black point compensation), and its chroma
// is then fitted to the paper's boundary at unchanged lightness and hue.
import { labToLch, labToXyz, lchToLab, xyzToLab } from '../colour/lab'
import type { Vec3 } from '../colour/spaces'
import { maxChroma } from './gamut'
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
  const [l, c, h] = labToLch(toneScaled(paperId, r, g, b))
  const paperMax = maxChroma(paperId, l, h)
  const fitted = intent === 'relative' ? c : compressChroma(c, paperMax, maxChroma(`screen-on-${paperId}`, l, h))
  // The boundaries are sampled, so a colour can sit a hair beyond the
  // interpolated screen boundary; the paper's boundary is the hard limit.
  return labToXyz(lchToLab([l, Math.min(fitted, paperMax), h]), REFERENCE_WHITE)
}
