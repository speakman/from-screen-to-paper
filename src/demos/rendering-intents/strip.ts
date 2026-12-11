import { bradford, WHITE_D65 } from '../../colour/adapt'
import { labToXyz } from '../../colour/lab'
import { mul, mulMat, XYZ_TO_SRGB, type Vec3 } from '../../colour/spaces'
import { srgbEncode } from '../../colour/transfer'
import { axisPoint, maxChroma } from '../../print/gamut'
import { paper, type PaperId } from '../../print/model'
import { paperEnds, REFERENCE_WHITE } from '../../print/tone'

const TO_SCREEN = mulMat(XYZ_TO_SRGB, bradford(REFERENCE_WHITE, WHITE_D65))
const SAMPLES = 26

/** Make a ray in tone-scaled Lab, then invert the tone scale to obtain its source sRGB colours. */
export function stripSources(id: PaperId, lightness: number, hue: number): Vec3[] {
  const [a0, b0] = axisPoint(id, lightness)
  const { black, white } = paperEnds(paper(id))
  const radius = maxChroma(`screen-on-${id}`, lightness, hue)
  const rad = hue * Math.PI / 180
  return Array.from({ length: SAMPLES }, (_, i) => {
    const chroma = radius * i / (SAMPLES - 1)
    const xyz = labToXyz([lightness, a0 + chroma * Math.cos(rad), b0 + chroma * Math.sin(rad)], REFERENCE_WHITE)
    const unscaled: Vec3 = [
      (xyz[0] - black[0]) * REFERENCE_WHITE[0] / (white[0] - black[0]),
      (xyz[1] - black[1]) * REFERENCE_WHITE[1] / (white[1] - black[1]),
      (xyz[2] - black[2]) * REFERENCE_WHITE[2] / (white[2] - black[2]),
    ]
    return mul(TO_SCREEN, unscaled).map((v) => srgbEncode(Math.min(1, Math.max(0, v)))) as Vec3
  })
}
