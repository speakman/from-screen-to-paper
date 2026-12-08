import { describe, expect, it } from 'vitest'
import { labToLch, labToXyz, xyzToLab } from '../colour/lab'
import type { Vec3 } from '../colour/spaces'
import { referenceLight } from '../colour/spectral'
import { srgbDecode } from '../colour/transfer'
import { maxChroma } from './gamut'
import { compressChroma, printColour, toneScaled } from './mapping'
import { paper, paperBlack, paperWhite, PAPER_IDS } from './model'
import { REFERENCE_WHITE } from './tone'

function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = seeded(5)
const colours: Vec3[] = Array.from({ length: 500 }, () => [random(), random(), random()])

/** Hue difference in degrees, across the 0/360 seam. */
const hueDifference = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

function expectVec(actual: Vec3, expected: Vec3, tolerance: number) {
  actual.forEach((v, i) => expect(Math.abs(v - expected[i])).toBeLessThanOrEqual(tolerance))
}

describe('compressChroma', () => {
  it('never expands, keeps chroma below the knee and maps the screen boundary onto the paper boundary', () => {
    for (const c of [0, 10, 39, 45, 60, 120]) expect(compressChroma(c, 50, 40)).toBe(c)
    expect(compressChroma(20, 50, 80)).toBe(20)
    expect(compressChroma(80, 50, 80)).toBe(50)
  })

  it('is strictly increasing on [30, 80]', () => {
    let previous = compressChroma(30, 50, 80)
    for (let c = 30.5; c <= 80; c += 0.5) {
      const next = compressChroma(c, 50, 80)
      expect(next).toBeGreaterThan(previous)
      previous = next
    }
  })
})

describe.each(PAPER_IDS)('the mapping onto the %s paper', (id) => {
  const p = paper(id)
  const light = referenceLight()
  const white = paperWhite(p, light)
  const black = paperBlack(p, light)

  it('takes screen white to paper white and screen black to paper black', () => {
    expectVec(toneScaled(id, 1, 1, 1), xyzToLab(white, REFERENCE_WHITE), 1e-6)
    expectVec(toneScaled(id, 0, 0, 0), xyzToLab(black, REFERENCE_WHITE), 1e-6)
  })

  it('scales neutrals linearly in light from paper black to paper white', () => {
    for (let v = 0.1; v < 0.95; v += 0.1) {
      const xyz = labToXyz(toneScaled(id, v, v, v), REFERENCE_WHITE)
      const expected = [0, 1, 2].map((i) => black[i] + (white[i] - black[i]) * srgbDecode(v)) as Vec3
      expectVec(xyz, expected, 1e-9)
    }
  })

  it("'relative' keeps lightness and hue and clips chroma to the paper's boundary", () => {
    for (const [r, g, b] of colours) {
      const [l0, c0, h0] = labToLch(toneScaled(id, r, g, b))
      const [l, c, h] = labToLch(xyzToLab(printColour(id, 'relative', r, g, b), REFERENCE_WHITE))
      expect(Math.abs(l - l0)).toBeLessThanOrEqual(1e-6)
      if (c > 1e-6) expect(hueDifference(h, h0)).toBeLessThanOrEqual(1e-6)
      expect(Math.abs(c - Math.min(c0, maxChroma(id, l0, h0)))).toBeLessThanOrEqual(1e-6)
    }
  })

  it("'perceptual' never raises chroma and never leaves the paper's boundary", () => {
    for (const [r, g, b] of colours) {
      const [l0, c0, h0] = labToLch(toneScaled(id, r, g, b))
      const c = labToLch(xyzToLab(printColour(id, 'perceptual', r, g, b), REFERENCE_WHITE))[1]
      expect(c).toBeLessThanOrEqual(c0 + 1e-9)
      expect(c).toBeLessThanOrEqual(maxChroma(id, l0, h0) + 1e-9)
    }
  })
})
