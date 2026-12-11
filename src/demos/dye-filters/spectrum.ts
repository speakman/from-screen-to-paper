import { reflectedXyz } from '../../colour/spectral'
import type { Vec3 } from '../../colour/spaces'
import { reflectance, type PaperParams } from '../../print/model'
import { illuminant } from '../paper-does-not-glow/light'

export function filteredLight(stock: PaperParams, amounts: Vec3) {
  const fractions = reflectance(stock, amounts)
  const remaining = illuminant.map((value, i) => value * fractions[i]!)
  return { incoming: illuminant, remaining, fractions, xyz: reflectedXyz(fractions, illuminant) }
}
