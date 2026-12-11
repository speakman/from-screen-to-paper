import { expect, test } from 'vitest'
import type { Xy } from '../../colour/spaces'
import { presets, visibleOutline, clampToOutline, coverage } from './demo'

test('sRGB covers between 30 and 40 per cent of the diagram', () => {
  expect(coverage(presets.srgb)).toBeGreaterThan(30)
  expect(coverage(presets.srgb)).toBeLessThan(40)
  expect(coverage(presets.p3)).toBeGreaterThan(coverage(presets.srgb))
})

test('none of 200 seeded triangles inside the diagram reaches full coverage', () => {
  let seed = 12
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (let i = 0; i < 200; i++) {
    const triangle = Array.from({ length: 3 }, (): Xy => clampToOutline([next() * 0.8, next() * 0.85]))
    expect(coverage(triangle)).toBeLessThan(100)
  }
  expect(visibleOutline.length).toBeGreaterThan(3)
})
