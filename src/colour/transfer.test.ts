import { describe, expect, it } from 'vitest'
import { a98Decode, a98Encode, srgbDecode, srgbEncode } from './transfer'

describe('sRGB transfer', () => {
  it('decodes and encodes reference values', () => {
    expect(srgbDecode(0.5)).toBeCloseTo(0.21404114, 8)
    expect(srgbEncode(0.5)).toBeCloseTo(0.73535698, 8)
    expect(srgbDecode(128 / 255)).toBeCloseTo(0.2158605, 8)
  })

  it('is linear at and below the breakpoint', () => {
    expect(srgbDecode(0.04045)).toBeCloseTo(0.04045 / 12.92, 12)
    expect(srgbEncode(0.04045 / 12.92)).toBeCloseTo(0.04045, 12)
  })

  it('round-trips', () => {
    expect(srgbEncode(srgbDecode(0.3))).toBeCloseTo(0.3, 12)
    expect(srgbDecode(srgbEncode(0.02))).toBeCloseTo(0.02, 12)
  })

  it('mirrors negative input through zero', () => {
    expect(srgbDecode(-0.5)).toBeCloseTo(-0.21404114, 8)
    expect(srgbEncode(-0.5)).toBeCloseTo(-0.73535698, 8)
  })
})

describe('Adobe RGB transfer', () => {
  it('uses the exponent 563/256', () => {
    expect(a98Decode(0.5)).toBeCloseTo(0.5 ** (563 / 256), 12)
    expect(a98Encode(0.5)).toBeCloseTo(0.5 ** (256 / 563), 12)
  })

  it('round-trips and mirrors negative input', () => {
    expect(a98Encode(a98Decode(0.3))).toBeCloseTo(0.3, 12)
    expect(a98Decode(-0.5)).toBeCloseTo(-(0.5 ** (563 / 256)), 12)
    expect(a98Encode(-0.5)).toBeCloseTo(-(0.5 ** (256 / 563)), 12)
  })
})
