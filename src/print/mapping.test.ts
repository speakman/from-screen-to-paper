import { describe, expect, it } from 'vitest'
import { labToXyz, xyzToLab } from '../colour/lab'
import type { Vec3 } from '../colour/spaces'
import { referenceLight } from '../colour/spectral'
import { srgbDecode } from '../colour/transfer'
import { axisPoint, maxChroma } from './gamut'
import { compressChroma, printColour, toneScaled } from './mapping'
import { paper, paperBlack, paperWhite, PAPER_IDS } from './model'
import { seeded } from './seeded'
import { REFERENCE_WHITE } from './tone'

const random = seeded(5)
const colours: Vec3[] = Array.from({ length: 500 }, () => [random(), random(), random()])
const intents = ['relative', 'perceptual'] as const

/** Hue difference in degrees, across the 0/360 seam. */
const hueDifference = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
const distance = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])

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
  const lab = (xyz: Vec3) => xyzToLab(xyz, REFERENCE_WHITE)
  /** Lightness, chroma and hue about the paper's neutral axis. */
  const aboutAxis = ([l, a, b]: Vec3): Vec3 => {
    const [a0, b0] = axisPoint(id, l)
    const h = (Math.atan2(b - b0, a - a0) * 180) / Math.PI
    return [l, Math.hypot(a - a0, b - b0), h < 0 ? h + 360 : h]
  }

  it('takes screen white to paper white and screen black to paper black, after tone scaling', () => {
    expectVec(toneScaled(id, 1, 1, 1), lab(white), 1e-6)
    expectVec(toneScaled(id, 0, 0, 0), lab(black), 1e-6)
  })

  it.each(intents)("puts screen white and black exactly on the paper's with '%s'", (intent) => {
    expect(distance(lab(printColour(id, intent, 1, 1, 1)), lab(white))).toBeLessThan(0.01)
    expect(distance(lab(printColour(id, intent, 0, 0, 0)), lab(black))).toBeLessThan(0.01)
  })

  it.each(intents)("leaves every grey of the ramp unchanged with '%s'", (intent) => {
    for (let v = 0; v <= 1; v += 1 / 32) {
      expectVec(lab(printColour(id, intent, v, v, v)), toneScaled(id, v, v, v), 1e-6)
    }
  })

  it('scales neutrals linearly in light from paper black to paper white', () => {
    for (let v = 0.1; v < 0.95; v += 0.1) {
      const xyz = labToXyz(toneScaled(id, v, v, v), REFERENCE_WHITE)
      const expected = [0, 1, 2].map((i) => black[i] + (white[i] - black[i]) * srgbDecode(v)) as Vec3
      expectVec(xyz, expected, 1e-9)
    }
  })

  it("'relative' keeps lightness and hue and clips chroma to the paper's reach", () => {
    for (const [r, g, b] of colours) {
      const [l0, c0, h0] = aboutAxis(toneScaled(id, r, g, b))
      const [l, c, h] = aboutAxis(lab(printColour(id, 'relative', r, g, b)))
      expect(Math.abs(l - l0)).toBeLessThanOrEqual(1e-6)
      if (c > 1e-6) expect(hueDifference(h, h0)).toBeLessThanOrEqual(1e-6)
      expect(Math.abs(c - Math.min(c0, maxChroma(id, l0, h0)))).toBeLessThanOrEqual(1e-6)
    }
  })

  it("'perceptual' keeps lightness and hue, never raises chroma and never leaves the paper's reach", () => {
    for (const [r, g, b] of colours) {
      const [l0, c0, h0] = aboutAxis(toneScaled(id, r, g, b))
      const [l, c, h] = aboutAxis(lab(printColour(id, 'perceptual', r, g, b)))
      expect(Math.abs(l - l0)).toBeLessThanOrEqual(1e-6)
      if (c > 1e-6) expect(hueDifference(h, h0)).toBeLessThanOrEqual(1e-6)
      expect(c).toBeLessThanOrEqual(c0 + 1e-9)
      expect(c).toBeLessThanOrEqual(maxChroma(id, l0, h0) + 1e-9)
    }
  })

  it("'perceptual' leaves colours below the knee unchanged", () => {
    let below = 0
    for (const [r, g, b] of colours) {
      const [l0, c0, h0] = aboutAxis(toneScaled(id, r, g, b))
      if (c0 > 0.6 * maxChroma(id, l0, h0)) continue
      below++
      expect(Math.abs(aboutAxis(lab(printColour(id, 'perceptual', r, g, b)))[1] - c0)).toBeLessThanOrEqual(1e-6)
    }
    expect(below).toBeGreaterThan(50)
  })
})
