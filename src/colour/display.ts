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
 * An assumption, not a measurement: white paper on an office desk
 * (fact `office-desk-illuminance`, 471 lux) with an assumed reflectance of
 * 0.88 has about 471 × 0.88 / π ≈ 132 cd/m², which is 0.4 of a screen white
 * of about 330 cd/m² (illustrative bright laptop, fact `typical-screen-white`).
 * The learner sees it labelled as an assumption, and their own paper test
 * replaces it as soon as one is stored.
 */
export const ASSUMED_LEVEL = 0.4

function requireFinite(name: string, v: Vec3): void {
  if (!v.every(Number.isFinite)) throw new RangeError(`${name} must have finite components, got [${v.join(', ')}]`)
}

function toScreen(xyz: Vec3, lampWhite: Vec3, paperWhite: Vec3, adaptation: Adaptation): Vec3 {
  switch (adaptation) {
    case 'screen':
      return mul(XYZ_TO_SRGB, xyz)
    case 'lamp':
      return mul(XYZ_TO_SRGB, mul(bradford(lampWhite, WHITE_D65), xyz))
    case 'paper':
      return mul(XYZ_TO_SRGB, mul(bradford(paperWhite, WHITE_D65), xyz))
    default: {
      const unknown: never = adaptation
      throw new RangeError(`unknown adaptation: ${String(unknown)}`)
    }
  }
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
  requireFinite('xyz', xyz)
  requireFinite('lampWhite', lampWhite)
  requireFinite('paperWhite', paperWhite)
  const paperOnScreen = toScreen(paperWhite, lampWhite, paperWhite, view.adaptation)
  if (!paperOnScreen.every(Number.isFinite)) {
    // 'screen' applies no adaptation, so with finite inputs only these two can get here.
    const [name, white] = view.adaptation === 'lamp' ? ['lampWhite', lampWhite] : ['paperWhite', paperWhite]
    throw new RangeError(`${name} cannot be adapted to the screen's white: [${white.join(', ')}]`)
  }
  const paperLuminance = luminance(paperOnScreen)
  if (!(paperLuminance > 0)) {
    throw new RangeError(`the bare paper must have a luminance above 0, got ${paperLuminance}`)
  }
  const scale = view.level / paperLuminance
  const [r, g, b] = toScreen(xyz, lampWhite, paperWhite, view.adaptation)
  return [r * scale, g * scale, b * scale]
}

/**
 * The largest channel value the screen shows: its white, 1, and a millionth
 * over it, which is rounding in the colour maths (the print tables are single
 * precision) and encodes as full white anyway. A channel counts as beyond the
 * screen only above this.
 */
export const SCREEN_MAX = 1 + 1e-6

/** Whether any channel is beyond what the screen can show. */
export function overRange(rgb: Vec3): boolean {
  return rgb.some((v) => v > SCREEN_MAX)
}

/**
 * The largest level at which the bare paper still fits the screen: the level at
 * which its largest channel is exactly the screen's white. A tinted paper, or
 * one seen under another adaptation, reaches that channel before its luminance
 * reaches 1, so the level is at most 1.
 */
export function whiteFitLevel(lampWhite: Vec3, paperWhite: Vec3, adaptation: Adaptation): number {
  const white = printToDisplay(paperWhite, lampWhite, paperWhite, { adaptation, level: 1 })
  return 1 / Math.max(...white)
}

/**
 * The level to show prints at. With no paper test the assumed level is used.
 * Paper reported brighter than the screen is shown at screen white — the
 * brightest the screen can show the paper's white, `whiteFitLevel` under the
 * view's lamp, paper and adaptation — which is then only a lower bound.
 */
export function levelFromPaperTest(
  stored: PaperTest | undefined,
  white: { lampWhite: Vec3; paperWhite: Vec3; adaptation: Adaptation },
): {
  level: number
  assumed: boolean
  lowerBound: boolean
} {
  if (!stored) return { level: ASSUMED_LEVEL, assumed: true, lowerBound: false }
  if (stored.brighterThanScreen) {
    return { level: whiteFitLevel(white.lampWhite, white.paperWhite, white.adaptation), assumed: false, lowerBound: true }
  }
  return { level: stored.level, assumed: false, lowerBound: false }
}
