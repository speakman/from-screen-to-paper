import { printToDisplay } from '../colour/display'
import type { Vec3 } from '../colour/spaces'
import { lightWhite, referenceLight } from '../colour/spectral'
import { printXyz, type PaperParams } from './model'

export const illuminant = referenceLight()
export const lampWhite = lightWhite(illuminant)

/** Brightness changes of a lamp of the same colour scale the print in linear light. */
export function litPrint(xyz: Vec3, white: Vec3, level: number, lamp = 1): Vec3 {
  const [r, g, b] = printToDisplay(xyz, lampWhite, white, { adaptation: 'lamp', level })
  return [r * lamp, g * lamp, b * lamp]
}

export function neutralPatch(stock: PaperParams, amount: number): Vec3 {
  return printXyz(stock, [amount, amount, amount], illuminant)
}
