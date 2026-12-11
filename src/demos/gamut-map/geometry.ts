import { bradford, WHITE_D65 } from '../../colour/adapt'
import { labToXyz, xyzToLab } from '../../colour/lab'
import { mul, mulMat, XYZ_TO_SRGB, type Vec3 } from '../../colour/spaces'
import { srgbEncode } from '../../colour/transfer'
import { axisPoint, inside, maxChroma, type GamutId } from '../../print/gamut'
import { printColour, toneScaled } from '../../print/mapping'
import type { PaperId } from '../../print/model'
import { REFERENCE_WHITE } from '../../print/tone'

export type Ab = [number, number]
export interface PickedColour {
  source: Vec3
  destination?: Vec3
}

const TO_SCREEN = mulMat(XYZ_TO_SRGB, bradford(REFERENCE_WHITE, WHITE_D65))

export function gamutOutline(gamut: GamutId, lightness: number): Ab[] {
  const [a0, b0] = axisPoint(gamut, lightness)
  return Array.from({ length: 360 }, (_, hue) => {
    const chroma = maxChroma(gamut, lightness, hue)
    const rad = hue * Math.PI / 180
    return [a0 + chroma * Math.cos(rad), b0 + chroma * Math.sin(rad)]
  })
}

export function locateColour(paper: PaperId, encoded: Vec3): PickedColour {
  const source = toneScaled(paper, ...encoded)
  const destination = inside(paper, source)
    ? undefined
    : xyzToLab(printColour(paper, 'relative', ...encoded), REFERENCE_WHITE)
  return { source, destination }
}

export function mapPixel(lightness: number, a: number, b: number, withinPaper: boolean, stripe: boolean): { colour: Vec3; hatched: boolean } {
  const linear = mul(TO_SCREEN, labToXyz([lightness, a, b], REFERENCE_WHITE))
  if (linear.every((v) => v >= -1e-9 && v <= 1 + 1e-9)) {
    const colour = linear.map((v) => Math.round(255 * srgbEncode(Math.min(1, Math.max(0, v))))) as Vec3
    return { colour, hatched: false }
  }
  const grey = withinPaper ? (stripe ? 156 : 195) : 222
  return { colour: [grey, grey, grey], hatched: withinPaper }
}
