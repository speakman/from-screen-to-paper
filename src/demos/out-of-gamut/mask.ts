import { labToLch } from '../../colour/lab'
import { axisPoint, maxChroma } from '../../print/gamut'
import { toneScaled } from '../../print/mapping'
import type { PaperId } from '../../print/model'
import type { Photo } from '../../ui/photo'

export function hatchGamutWarning({ width, height, encoded }: Photo, paper: PaperId) {
  const pixels = encoded.slice()
  const byColour = new Map<number, boolean>()
  let marked = 0
  const period = Math.max(3, width / 60)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const r = encoded[i]!, g = encoded[i + 1]!, b = encoded[i + 2]!
      const key = (r << 16) | (g << 8) | b
      let outside = byColour.get(key)
      if (outside === undefined) {
        const [l, a, yellow] = toneScaled(paper, r / 255, g / 255, b / 255)
        const [a0, b0] = axisPoint(paper, l)
        const [, chroma, hue] = labToLch([l, a - a0, yellow - b0])
        outside = chroma - maxChroma(paper, l, hue) > 2
        byColour.set(key, outside)
      }
      if (!outside) continue
      marked++
      if ((x + y) % period < period / 3) pixels[i] = pixels[i + 1] = pixels[i + 2] = 26
    }
  }
  return { pixels, marked }
}
