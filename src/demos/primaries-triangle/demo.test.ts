import { expect, test } from 'vitest'
import type { Xy } from '../../colour/spaces'
import { presets, visibleOutline, clampToOutline, coverage } from './demo'
import { spectralChromaticity } from '../../ui/chromaticity'

test('the 380–700 nm outline gives the same sRGB area share as the CIE reference', () => {
  // Convex hull of the CIE 1931 2° xy coordinates, DOI 10.25039/CIE.DS.mifmy4x4.
  expect(coverage(presets.srgb)).toBeCloseTo(33.52, 1)
  expect(coverage(presets.p3)).toBeGreaterThan(coverage(presets.srgb))
})

test('both the spectral approximation and the outline agree with CIE at violet, green and deep red', () => {
  for (const [nm, x, y] of [[380, 0.174, 0.005], [520, 0.074, 0.834], [700, 0.735, 0.265]] as const) {
    const [u, v] = spectralChromaticity(nm)
    expect(Math.hypot(u - x, v - y), `${nm} nm`).toBeLessThan(0.006)
    expect(Math.min(...visibleOutline.map(([a, b]) => Math.hypot(a - x, b - y))), `${nm} nm`).toBeLessThan(0.006)
  }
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
