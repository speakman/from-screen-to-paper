import { expect, test } from 'vitest'
import { xyzToLab } from '../../colour/lab'
import { axisPoint, maxChroma } from '../../print/gamut'
import { printColour, toneScaled } from '../../print/mapping'
import { REFERENCE_WHITE } from '../../print/tone'
import { stripSources } from './strip'

test('relative clipping flattens the loudest colours and perceptual mapping compresses continuously', () => {
  const paper = 'glossy'
  const lightness = 45
  const hue = 300
  const limit = maxChroma(paper, lightness, hue)
  const [a0, b0] = axisPoint(paper, lightness)
  const chroma = ([, a, b]: number[]) => Math.hypot(a! - a0, b! - b0)
  const source = stripSources(paper, lightness, hue)
  expect(source.every((rgb) => Math.abs(toneScaled(paper, ...rgb)[0] - lightness) < 1e-6)).toBe(true)
  const relative = source.map((rgb) => chroma(xyzToLab(printColour(paper, 'relative', ...rgb), REFERENCE_WHITE)))
  const perceptual = source.map((rgb) => chroma(xyzToLab(printColour(paper, 'perceptual', ...rgb), REFERENCE_WHITE)))
  const beyond = source.map((rgb) => chroma(toneScaled(paper, ...rgb))).filter((c) => c > limit)
  expect(beyond.length).toBeGreaterThan(1)
  for (const c of relative.slice(-beyond.length)) expect(c).toBeCloseTo(limit, 5)
  for (let i = 1; i < perceptual.length; i++) {
    expect(perceptual[i]).toBeGreaterThan(perceptual[i - 1]!)
    expect(perceptual[i]).toBeLessThanOrEqual(limit + 1e-6)
    if (relative[i]! > limit * 0.6 && i < perceptual.length - 1) expect(perceptual[i]).toBeLessThan(relative[i]!)
  }
})
