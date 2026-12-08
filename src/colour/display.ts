// From the colour of a print under a lamp to what is drawn on the screen.
// The eye's adaptation and the viewing level are always stated explicitly.
import type { PaperTest } from '../lib/store'
import { bradford, WHITE_D65 } from './adapt'
import { luminance, mul, XYZ_TO_SRGB, type Vec3 } from './spaces'

/**
 * What the eye is adapted to:
 * - `lamp`: the light the print is in, so a perfect white is neutral and the paper shows its tint;
 * - `screen`: the screen's white, so the lamp's colour shows as a cast over the whole print;
 * - `paper`: the paper's white, so bare paper is exactly neutral.
 */
export type Adaptation = 'lamp' | 'screen' | 'paper'

export interface View {
  adaptation: Adaptation
  /** Luminance of the bare paper as a share of the screen's white; above 0. */
  level: number
}

/**
 * Typical luminance of white paper in ordinary indoor light as a share of a
 * typical screen's white. Used, and labelled as assumed, when no paper test is stored.
 */
export const ASSUMED_LEVEL = 0.4

function toScreen(xyz: Vec3, lampWhite: Vec3, paperWhite: Vec3, adaptation: Adaptation): Vec3 {
  if (adaptation === 'screen') return mul(XYZ_TO_SRGB, xyz)
  const adaptedWhite = adaptation === 'lamp' ? lampWhite : paperWhite
  return mul(XYZ_TO_SRGB, mul(bradford(adaptedWhite, WHITE_D65), xyz))
}

/**
 * Linear sRGB for a print colour, scaled so that the bare paper's luminance on
 * the screen equals `view.level`. Channels may exceed 1; see `overRange`.
 *
 * @param xyz the colour, relative to a perfect white under the lamp (Y = 1)
 * @param lampWhite XYZ of that perfect white
 * @param paperWhite the bare paper, relative to the same perfect white
 */
export function printToDisplay(xyz: Vec3, lampWhite: Vec3, paperWhite: Vec3, view: View): Vec3 {
  if (!(view.level > 0) || !Number.isFinite(view.level)) {
    throw new RangeError(`level must be a finite number above 0, got ${view.level}`)
  }
  const paperLuminance = luminance(toScreen(paperWhite, lampWhite, paperWhite, view.adaptation))
  if (!(paperLuminance > 0)) {
    throw new RangeError(`the bare paper must have a luminance above 0, got ${paperLuminance}`)
  }
  const scale = view.level / paperLuminance
  const [r, g, b] = toScreen(xyz, lampWhite, paperWhite, view.adaptation)
  return [r * scale, g * scale, b * scale]
}

/** Whether any channel is beyond what the screen can show. */
export function overRange(rgb: Vec3): boolean {
  return rgb.some((v) => v > 1)
}

/**
 * The level to show prints at. With no paper test the assumed level is used.
 * Paper reported brighter than the screen is shown at screen white, which is
 * then only a lower bound.
 */
export function levelFromPaperTest(stored: PaperTest | undefined): {
  level: number
  assumed: boolean
  lowerBound: boolean
} {
  if (!stored) return { level: ASSUMED_LEVEL, assumed: true, lowerBound: false }
  if (stored.brighterThanScreen) return { level: 1, assumed: false, lowerBound: true }
  return { level: stored.level, assumed: false, lowerBound: false }
}
