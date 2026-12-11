import { describe, expect, it } from 'vitest'
import { rangeEnds, type RangeValues } from './ranges'

const values: RangeValues = { baseDark: 0.01, baseLight: 0.6, screenFactor: 1.5, roomFactor: 0.5, matteDark: 0.03 }
const allOff = { bright: false, dim: false, matte: false }

describe('brightness ranges', () => {
  it('starts with the same low and high endpoints', () => {
    expect(rangeEnds(values, allOff)).toEqual({ screen: [0.01, 0.6], print: [0.01, 0.6] })
  })

  it('changes only the high end of a bright screen', () => {
    const { screen, print } = rangeEnds(values, { ...allOff, bright: true })
    expect(screen[0]).toBe(0.01)
    expect(screen[1]).toBeCloseTo(0.9)
    expect(print).toEqual([0.01, 0.6])
  })

  it('scales both ends in a dim room, including the raised matte floor', () => {
    expect(rangeEnds(values, { ...allOff, dim: true }).print).toEqual([0.005, 0.3])
    expect(rangeEnds(values, { ...allOff, dim: true, matte: true }).print).toEqual([0.015, 0.3])
  })

  it('raises only the low end for matte paper', () => {
    expect(rangeEnds(values, { ...allOff, matte: true })).toEqual({ screen: [0.01, 0.6], print: [0.03, 0.6] })
  })
})
