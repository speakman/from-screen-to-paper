import type { PaperParams } from '../../print/model'
import { neutralPatch } from '../../print/patches'

export function densityReading(stock: PaperParams, amount: number) {
  const xyz = neutralPatch(stock, amount)
  const reflectance = xyz[1]
  return { xyz, reflectance, density: -Math.log10(reflectance) }
}
