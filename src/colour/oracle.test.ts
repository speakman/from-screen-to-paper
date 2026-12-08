// Checks the colour arithmetic against colorjs.io, an independent implementation
// used here only as a test oracle.
import Color from 'colorjs.io'
import { describe, expect, it } from 'vitest'
import { bradford, WHITE_D50, WHITE_D65 } from './adapt'
import { deltaE2000 } from './deltaE'
import { xyzToLab } from './lab'
import { A98_TO_XYZ, mul, P3_TO_XYZ, SRGB_TO_XYZ, type Mat3, type Vec3 } from './spaces'
import { a98Decode, srgbDecode } from './transfer'

const SAMPLES = 1000

// mulberry32: a small seeded generator, so every run draws the same samples.
function seeded(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function triples(seed: number, make: (r: () => number) => Vec3): Vec3[] {
  const random = seeded(seed)
  return Array.from({ length: SAMPLES }, () => make(random))
}

const unitTriple = (r: () => number): Vec3 => [r(), r(), r()]
const labTriple = (r: () => number): Vec3 => [r() * 100, r() * 256 - 128, r() * 256 - 128]

function expectVecWithin(actual: Vec3, expected: number[], tolerance: number) {
  actual.forEach((v, i) => expect(Math.abs(v - expected[i])).toBeLessThanOrEqual(tolerance))
}

function rgbToXyz(encoded: Vec3, decode: (v: number) => number, toXyz: Mat3): Vec3 {
  return mul(toXyz, encoded.map(decode) as Vec3)
}

describe('agreement with colorjs.io', () => {
  it('sRGB to Lab (D50) within 1e-3', () => {
    const toD50 = bradford(WHITE_D65, WHITE_D50)
    for (const rgb of triples(1, unitTriple)) {
      const ours = xyzToLab(mul(toD50, rgbToXyz(rgb, srgbDecode, SRGB_TO_XYZ)), WHITE_D50)
      expectVecWithin(ours, new Color('srgb', rgb).to('lab').coords as number[], 1e-3)
    }
  })

  it('Display P3 to XYZ (D65) within 1e-5', () => {
    for (const rgb of triples(2, unitTriple)) {
      const ours = rgbToXyz(rgb, srgbDecode, P3_TO_XYZ)
      expectVecWithin(ours, new Color('p3', rgb).to('xyz-d65').coords as number[], 1e-5)
    }
  })

  it('Adobe RGB to XYZ (D65) within 1e-5', () => {
    for (const rgb of triples(3, unitTriple)) {
      const ours = rgbToXyz(rgb, a98Decode, A98_TO_XYZ)
      expectVecWithin(ours, new Color('a98rgb', rgb).to('xyz-d65').coords as number[], 1e-5)
    }
  })

  it('deltaE2000 within 1e-4', () => {
    const a = triples(4, labTriple)
    const b = triples(5, labTriple)
    a.forEach((lab, i) => {
      const theirs = new Color('lab', lab).deltaE(new Color('lab', b[i]), '2000')
      expect(Math.abs(deltaE2000(lab, b[i]) - theirs)).toBeLessThanOrEqual(1e-4)
    })
  })
})
