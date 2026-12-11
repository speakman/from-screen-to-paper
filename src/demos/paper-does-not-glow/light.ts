import { printToDisplay } from '../../colour/display'
import type { Vec3 } from '../../colour/spaces'
import { lightWhite, referenceLight } from '../../colour/spectral'
import { paper, paperWhite, type PaperParams } from '../../print/model'

export const illuminant = referenceLight()
const lampWhite = lightWhite(illuminant)
const referenceWhite = paperWhite(paper('glossy'), illuminant)

/** A shared scale for the paper patches, with room for alternate paper tints. */
export function printRgb(xyz: Vec3, white = referenceWhite): Vec3 {
  return printToDisplay(xyz, lampWhite, white, { adaptation: 'lamp', level: 0.72 })
}

/** Brightening a lamp of the same colour scales a print in linear light. */
export function litPrint(stock: PaperParams, xyz: Vec3, level: number): Vec3 {
  const [r, g, b] = printRgb(xyz, paperWhite(stock, illuminant))
  return [r * level, g * level, b * level]
}
