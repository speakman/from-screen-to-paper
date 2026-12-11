import { toneScaled } from '../../print/mapping'
import type { PaperId } from '../../print/model'

export function shadowLimit(stock: PaperId, limit: number): number {
  const black = toneScaled(stock, 0, 0, 0)[0]
  for (let value = 1; value <= 255; value++) {
    const grey = value / 255
    if (toneScaled(stock, grey, grey, grey)[0] - black >= limit) return value - 1
  }
  return 255
}

/** Raise low tones gradually while keeping either encoding endpoint fixed. */
export function liftTable(amount: number): Uint8Array {
  return Uint8Array.from({ length: 256 }, (_, value) => {
    const grey = value / 255
    const lift = 0.58 * amount * Math.sqrt(grey) * (1 - grey) ** 4
    return Math.round(255 * Math.min(1, grey + lift))
  })
}
