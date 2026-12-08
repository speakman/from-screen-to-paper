import { describe, expect, it } from 'vitest'
import { WHITE_D50, WHITE_D65 } from './adapt'
import {
  A98_TO_XYZ,
  invert,
  luminance,
  mul,
  mulMat,
  P3_TO_XYZ,
  SRGB_TO_XYZ,
  XYZ_TO_A98,
  XYZ_TO_P3,
  XYZ_TO_SRGB,
  type Mat3,
} from './spaces'

const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1]

function expectMatClose(a: Mat3, b: Mat3, digits: number) {
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i], digits))
}

describe('matrix helpers', () => {
  it('multiplies a matrix by a vector, row-major', () => {
    expect(mul([1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 0, -1])).toEqual([-2, -2, -2])
  })

  it('multiplies matrices', () => {
    const a: Mat3 = [1, 2, 3, 0, 1, 4, 5, 6, 0]
    expect(mulMat(a, IDENTITY)).toEqual(a)
    expect(mulMat([0, 1, 0, 1, 0, 0, 0, 0, 1], a)).toEqual([0, 1, 4, 1, 2, 3, 5, 6, 0])
  })

  it('inverts a matrix', () => {
    const a: Mat3 = [1, 2, 3, 0, 1, 4, 5, 6, 0]
    expectMatClose(mulMat(a, invert(a)), IDENTITY, 12)
  })
})

describe('RGB to XYZ', () => {
  it('maps sRGB white to D65', () => {
    const w = mul(SRGB_TO_XYZ, [1, 1, 1])
    expect(w[0]).toBeCloseTo(0.9505, 4)
    expect(w[1]).toBeCloseTo(1, 6)
    expect(w[2]).toBeCloseTo(1.0891, 4)
  })

  it('maps sRGB white exactly onto the exported D65 white', () => {
    mul(SRGB_TO_XYZ, [1, 1, 1]).forEach((v, i) => expect(v).toBeCloseTo(WHITE_D65[i], 12))
  })

  it('maps Display P3 and Adobe RGB white to the same D65', () => {
    const s = mul(SRGB_TO_XYZ, [1, 1, 1])
    for (const m of [P3_TO_XYZ, A98_TO_XYZ]) {
      mul(m, [1, 1, 1]).forEach((v, i) => expect(v).toBeCloseTo(s[i], 12))
    }
  })

  it('gives sRGB the Rec. 709 luminance weights in its middle row', () => {
    expect(SRGB_TO_XYZ[3]).toBeCloseTo(0.2126, 4)
    expect(SRGB_TO_XYZ[4]).toBeCloseTo(0.7152, 4)
    expect(SRGB_TO_XYZ[5]).toBeCloseTo(0.0722, 4)
  })

  it('pairs each matrix with its inverse', () => {
    expectMatClose(mulMat(XYZ_TO_SRGB, SRGB_TO_XYZ), IDENTITY, 12)
    expectMatClose(mulMat(XYZ_TO_P3, P3_TO_XYZ), IDENTITY, 12)
    expectMatClose(mulMat(XYZ_TO_A98, A98_TO_XYZ), IDENTITY, 12)
  })
})

describe('luminance', () => {
  it('weights linear sRGB', () => {
    expect(luminance([1, 1, 1])).toBeCloseTo(1, 6)
    expect(luminance([0, 1, 0])).toBeCloseTo(0.7152, 6)
  })
})

describe('exported constants', () => {
  it('are frozen, so an in-place write throws', () => {
    for (const m of [SRGB_TO_XYZ, XYZ_TO_SRGB, P3_TO_XYZ, XYZ_TO_P3, A98_TO_XYZ, XYZ_TO_A98]) {
      expect(() => {
        m[0] = 0
      }).toThrow(TypeError)
    }
    for (const w of [WHITE_D65, WHITE_D50]) {
      expect(() => {
        w[1] = 0
      }).toThrow(TypeError)
    }
  })
})
