import type { PaperParams } from '../../print/model'
import { highlight } from '../paper-white/highlight'

export function densityReading(stock: PaperParams, amount: number) {
  const xyz = highlight(stock, amount)
  const reflectance = xyz[1]
  return { xyz, reflectance, density: -Math.log10(reflectance) }
}
