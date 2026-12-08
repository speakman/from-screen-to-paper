import { describe, expect, it } from 'vitest'
import { bradford, WHITE_D65 } from '../colour/adapt'
import { labToXyz, xyzToLab } from '../colour/lab'
import { mul, mulMat, XYZ_TO_SRGB, type Vec3 } from '../colour/spaces'
import { referenceLight } from '../colour/spectral'
import { srgbDecode, srgbEncode } from '../colour/transfer'
import { axisPoint, maxChroma } from './gamut'
import { compressChroma, printColour, toneScaled } from './mapping'
import { paper, paperBlack, paperWhite, PAPER_IDS } from './model'
import { buildMesh, MESH_SAMPLES, meshReach } from './reach'
import { seeded } from './seeded'
import { paperEnds, REFERENCE_WHITE } from './tone'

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

  // A mesh twice as dense stands in for the paper's exact surface.
  const fine = buildMesh(p, 2 * (MESH_SAMPLES - 1) + 1)
  const exactReach = (l: number, h: number) => meshReach(fine, axisPoint(id, l), l, h)

  it.each(intents)("never puts a colour more than 0.5 outside the paper with '%s'", (intent) => {
    for (const [r, g, b] of colours) {
      const [l, c, h] = aboutAxis(lab(printColour(id, intent, r, g, b)))
      expect(c - exactReach(l, h), `${r}, ${g}, ${b}`).toBeLessThanOrEqual(0.5)
    }
  })

  /** Encoded sRGB whose tone-scaled colour on this paper is the given Lab, or null outside the screen. */
  const { white: pw, black: pb } = paperEnds(p)
  const toScreen = mulMat(XYZ_TO_SRGB, bradford(REFERENCE_WHITE, WHITE_D65))
  const screenFor = (target: Vec3): Vec3 | null => {
    const xyz = labToXyz(target, REFERENCE_WHITE)
    const screen = [0, 1, 2].map((i) => ((xyz[i] - pb[i]) * REFERENCE_WHITE[i]) / (pw[i] - pb[i])) as Vec3
    const linear = mul(toScreen, screen)
    return linear.every((v) => v >= 0 && v <= 1) ? (linear.map(srgbEncode) as Vec3) : null
  }

  it("'relative' rises without jumps along ramps of chroma at fixed lightness and hue", () => {
    // Matte paper has no colour at lightness 20: its black is lighter.
    for (const l of [20, 50, 80].filter((l) => l > lab(black)[0])) {
      for (let h = 0; h < 360; h += 15) {
        const [a0, b0] = axisPoint(id, l)
        const rad = (h * Math.PI) / 180
        let previous: number | null = null
        let steps = 0
        for (let c = 0; ; c += 1) {
          const rgb = screenFor([l, a0 + c * Math.cos(rad), b0 + c * Math.sin(rad)])
          if (!rgb) break
          const out = aboutAxis(lab(printColour(id, 'relative', ...rgb)))[1]
          if (previous !== null) {
            expect(out - previous, `L ${l}, hue ${h}, chroma ${c}`).toBeGreaterThanOrEqual(-1e-9)
            expect(out - previous, `L ${l}, hue ${h}, chroma ${c}`).toBeLessThanOrEqual(1.5)
          }
          previous = out
          steps++
        }
        expect(steps, `L ${l}, hue ${h}`).toBeGreaterThan(1)
      }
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

describe('a colour inside the glossy paper', () => {
  const fine = buildMesh(paper('glossy'), 2 * (MESH_SAMPLES - 1) + 1)
  const check = (r: number, g: number, b: number) => {
    const before = toneScaled('glossy', r, g, b)
    const after = xyzToLab(printColour('glossy', 'relative', r, g, b), REFERENCE_WHITE)
    const [a0, b0] = axisPoint('glossy', before[0])
    const c0 = Math.hypot(before[1] - a0, before[2] - b0)
    const h = (Math.atan2(before[2] - b0, before[1] - a0) * 180) / Math.PI
    const reach = meshReach(fine, [a0, b0], before[0], h)
    const c = Math.hypot(after[1] - a0, after[2] - b0)
    return { c0, c, reach }
  }

  it('is unchanged by relative: a sunflower yellow', () => {
    const { c0, c, reach } = check(1, 204 / 255, 0)
    expect(c0).toBeLessThan(reach)
    expect(Math.abs(c - c0)).toBeLessThanOrEqual(0.5)
  })

  it('keeps its chroma along the ramp rgb(255, G, 0) where inside, and lands on the boundary where outside', () => {
    for (let g = 150; g <= 255; g += 5) {
      const { c0, c, reach } = check(1, g / 255, 0)
      expect(Math.abs(c - Math.min(c0, reach)), `G ${g}`).toBeLessThanOrEqual(0.5)
    }
  })
})
