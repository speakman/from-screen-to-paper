import { describe, expect, it } from 'vitest'
import { bradford, WHITE_D50, WHITE_D65 } from './adapt'
import { labToLch, labToXyz, lchToLab, xyzToLab } from './lab'
import { mul, SRGB_TO_XYZ, type Vec3 } from './spaces'

function expectVecClose(a: Vec3, b: Vec3, digits: number) {
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i], digits))
}

describe('Lab', () => {
  it('gives sRGB red, adapted to D50, its reference Lab', () => {
    const red = xyzToLab(mul(bradford(WHITE_D65, WHITE_D50), mul(SRGB_TO_XYZ, [1, 0, 0])), WHITE_D50)
    expect(red[0]).toBeCloseTo(54.29, 1)
    expect(red[1]).toBeCloseTo(80.8, 1)
    expect(red[2]).toBeCloseTo(69.89, 1)
  })

  it('puts the white at L 100 and black at L 0, both neutral', () => {
    expectVecClose(xyzToLab(WHITE_D50, WHITE_D50), [100, 0, 0], 12)
    expectVecClose(xyzToLab([0, 0, 0], WHITE_D50), [0, 0, 0], 12)
  })

  it('round-trips through XYZ on both sides of the linear segment', () => {
    for (const xyz of [[0.4, 0.3, 0.2], [0.001, 0.002, 0.0015]] as Vec3[]) {
      expectVecClose(labToXyz(xyzToLab(xyz, WHITE_D65), WHITE_D65), xyz, 12)
    }
  })
})

describe('LCh', () => {
  it('converts to chroma and hue in degrees', () => {
    expectVecClose(labToLch([50, 0, 10]), [50, 10, 90], 12)
    expectVecClose(labToLch([50, 3, -4]), [50, 5, 360 + (Math.atan2(-4, 3) * 180) / Math.PI], 12)
  })

  it('keeps the hue within 0..360', () => {
    for (const lab of [[50, 1, -1e-9], [50, -1, -1], [50, 0, 0]] as Vec3[]) {
      const h = labToLch(lab)[2]
      expect(h).toBeGreaterThanOrEqual(0)
      expect(h).toBeLessThan(360)
    }
  })

  it('wraps a hue a hair below zero into 0..360 rather than onto 360', () => {
    const h = labToLch([50, 1, -1e-17])[2]
    expect(h).toBeGreaterThanOrEqual(0)
    expect(h).toBeLessThan(360)
  })

  it('round-trips', () => {
    expectVecClose(lchToLab(labToLch([60, -20, 35])), [60, -20, 35], 12)
  })
})
