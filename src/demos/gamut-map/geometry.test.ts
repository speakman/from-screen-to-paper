import { expect, test } from 'vitest'
import { reachBeyond } from '../../print/gamut'
import { gamutOutline, locateColour, mapPixel } from '../../print/gamut-slice'

test('the reference chart contracts near white and glossy paper falls inside sRGB in blue-violet', () => {
  for (const gamut of ['srgb', 'glossy'] as const) {
    const span = (l: number) => Math.max(...gamutOutline(gamut, l).map(([a, b]) => Math.hypot(a, b)))
    expect(span(95)).toBeLessThan(span(60))
  }
  expect(reachBeyond('glossy', 'srgb', 40, 300)).toBeLessThan(0)
})

test('places a print destination for picked blue but not for middle grey', () => {
  const blue = locateColour('glossy', [0, 0, 1])
  expect(blue.destination).toBeDefined()
  expect(blue.destination?.[0]).toBeCloseTo(blue.source[0], 8)
  expect(locateColour('glossy', [0.5, 0.5, 0.5]).destination).toBeUndefined()
})

test('out-of-screen paper areas use neutral hatching and never appear in the unmarked map', () => {
  const l = 60
  const candidates = gamutOutline('glossy', l)
  const hatched = candidates.map(([a, b]) => mapPixel(l, a, b, true, true)).filter(({ hatched }) => hatched)
  expect(hatched.length).toBeGreaterThan(0)
  expect(hatched.every(({ colour }) => colour.every((value) => value === 156))).toBe(true)
  expect(candidates.every(([a, b]) => !mapPixel(l, a, b, false, true).hatched)).toBe(true)
  for (let h = 275; h <= 405; h += 5) expect(reachBeyond('glossy', 'srgb', l, h % 360)).toBeLessThanOrEqual(0)
})
