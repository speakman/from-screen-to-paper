import { describe, expect, it } from 'vitest'
import { daylightXy, planckianXy, whiteXy, xyToXyz } from './cct'

describe('Planckian locus', () => {
  it('gives the chromaticity of a Planck radiator', () => {
    const [x65, y65] = planckianXy(6500)
    expect(x65).toBeCloseTo(0.3135, 2)
    expect(y65).toBeCloseTo(0.3237, 2)
    const [xa, ya] = planckianXy(2856)
    expect(xa).toBeCloseTo(0.4476, 2)
    expect(ya).toBeCloseTo(0.4074, 2)
  })

  it('joins its two closed forms without a visible step at 15000 K', () => {
    const below = planckianXy(15000 - 1e-9)
    const at = planckianXy(15000)
    expect(Math.abs(below[0] - at[0])).toBeLessThan(5e-4)
    expect(Math.abs(below[1] - at[1])).toBeLessThan(5e-4)
  })

  it('rejects temperatures outside 1000..25000 K', () => {
    expect(() => planckianXy(999)).toThrow(RangeError)
    expect(() => planckianXy(25001)).toThrow(RangeError)
    expect(() => planckianXy(Number.NaN)).toThrow(RangeError)
  })
})

describe('daylight locus', () => {
  it('gives D65 and D50', () => {
    const [xd, yd] = daylightXy(6504)
    expect(xd).toBeCloseTo(0.3127, 3)
    expect(yd).toBeCloseTo(0.329, 3)
    const [x5, y5] = daylightXy(5003)
    expect(x5).toBeCloseTo(0.3457, 3)
    expect(y5).toBeCloseTo(0.3585, 3)
  })

  it('gives D55 and D75, pinning both branches of the formula', () => {
    const [x55, y55] = daylightXy(5503)
    expect(x55).toBeCloseTo(0.3324, 3)
    expect(y55).toBeCloseTo(0.3474, 3)
    const [x75, y75] = daylightXy(7504)
    expect(x75).toBeCloseTo(0.299, 3)
    expect(y75).toBeCloseTo(0.3149, 3)
  })

  it('joins its two branches at 7000 K', () => {
    const below = daylightXy(7000)
    const above = daylightXy(7000 + 1e-9)
    expect(Math.abs(below[0] - above[0])).toBeLessThan(5e-4)
    expect(Math.abs(below[1] - above[1])).toBeLessThan(5e-4)
  })

  it('rejects temperatures outside 4000..25000 K', () => {
    expect(() => daylightXy(3000)).toThrow()
    expect(() => daylightXy(25001)).toThrow(RangeError)
  })
})

describe('kelvin control white', () => {
  it('follows Planck when warm and daylight when cool, blending in between', () => {
    expect(whiteXy(3000)).toEqual(planckianXy(3000))
    expect(whiteXy(6504)).toEqual(daylightXy(6504))
    const mid = whiteXy(4500)
    const p = planckianXy(4500)
    const d = daylightXy(4500)
    expect(mid[0]).toBeCloseTo((p[0] + d[0]) / 2, 9)
    expect(mid[1]).toBeCloseTo((p[1] + d[1]) / 2, 9)
  })

  it('is continuous at both ends of the blend', () => {
    const p = planckianXy(4000)
    const d = daylightXy(5000)
    whiteXy(4000 + 1e-6).forEach((v, i) => expect(Math.abs(v - p[i])).toBeLessThan(1e-8))
    whiteXy(5000 - 1e-6).forEach((v, i) => expect(Math.abs(v - d[i])).toBeLessThan(1e-8))
  })
})

describe('xyToXyz', () => {
  it('gives XYZ with Y = 1', () => {
    const [x, y, z] = xyToXyz([0.3127, 0.329])
    expect(y).toBe(1)
    expect(x / (x + y + z)).toBeCloseTo(0.3127, 12)
    expect(y / (x + y + z)).toBeCloseTo(0.329, 12)
  })
})
