import { describe, expect, it } from 'vitest'
import { planckianXy } from './cct'
import {
  cmf,
  GRID_SIZE,
  GRID_START,
  GRID_STEP,
  lightWhite,
  planck,
  referenceLight,
  reflectedXyz,
  schematicLamp,
  xyzToLms,
} from './spectral'

function chromaticity([x, y, z]: [number, number, number]): [number, number] {
  return [x / (x + y + z), y / (x + y + z)]
}

describe('wavelength grid', () => {
  it('runs from 380 to 730 nm in 10 nm steps', () => {
    expect(GRID_START + (GRID_SIZE - 1) * GRID_STEP).toBe(730)
    expect(planck(5000)).toHaveLength(GRID_SIZE)
  })
})

describe('colour-matching functions', () => {
  it('peak where the CIE 1931 functions peak', () => {
    expect(cmf(555)[1]).toBeCloseTo(1, 2)
    expect(cmf(600)[0]).toBeCloseTo(1.06, 1)
    expect(cmf(445)[2]).toBeCloseTo(1.78, 1)
  })

  it('give cone responses that match the narrow band', () => {
    const lms450 = xyzToLms(cmf(450))
    expect(lms450[2]).toBeGreaterThan(lms450[0])
    expect(lms450[2]).toBeGreaterThan(lms450[1])
    const lms620 = xyzToLms(cmf(620))
    expect(lms620[0]).toBeGreaterThan(lms620[1])
    expect(lms620[1]).toBeGreaterThan(lms620[2])
  })
})

describe('Hunt–Pointer–Estevez cone space', () => {
  it('gives equal cone responses for the equal-energy white', () => {
    xyzToLms([1, 1, 1]).forEach((v) => expect(v).toBeCloseTo(1, 4))
  })
})

describe('Planck radiator', () => {
  it('is relative power, 1 at 560 nm', () => {
    expect(planck(2856)[(560 - GRID_START) / GRID_STEP]).toBeCloseTo(1, 12)
  })

  it('rejects a temperature that is not positive', () => {
    expect(() => planck(0)).toThrow(RangeError)
  })

  it('agrees with the closed-form chromaticity', () => {
    for (const k of [2700, 5000, 6500]) {
      const wp = lightWhite(planck(k))
      const s = wp[0] + wp[1] + wp[2]
      const [px, py] = planckianXy(k)
      expect(Math.abs(wp[0] / s - px)).toBeLessThan(0.003)
      expect(Math.abs(wp[1] / s - py)).toBeLessThan(0.003)
    }
  })

  it('agrees with the closed-form chromaticity across its whole range', () => {
    for (const k of [2000, 3000, 4000, 8000, 10000, 14000, 16000, 20000, 25000]) {
      const [sx, sy] = chromaticity(lightWhite(planck(k)))
      const [px, py] = planckianXy(k)
      expect(Math.abs(sx - px), `x at ${k} K`).toBeLessThan(0.004)
      expect(Math.abs(sy - py), `y at ${k} K`).toBeLessThan(0.004)
    }
  })

  it('is the reference light at 5000 K', () => {
    expect(Array.from(referenceLight())).toEqual(Array.from(planck(5000)))
  })
})

describe('light and reflectance', () => {
  it('scales the white of a light to Y = 1', () => {
    expect(lightWhite(planck(5000))[1]).toBeCloseTo(1, 9)
  })

  it('gives half the white for a flat reflectance of 0.5, in every light', () => {
    expect(reflectedXyz(new Float64Array(36).fill(0.5), planck(3000))[1]).toBeCloseTo(0.5, 9)
    const light = schematicLamp('tri-band')
    const white = lightWhite(light)
    reflectedXyz(new Float64Array(GRID_SIZE).fill(0.5), light).forEach((v, i) =>
      expect(v).toBeCloseTo(white[i] / 2, 12),
    )
  })

  it('rejects a spectrum that is not on the grid', () => {
    expect(() => lightWhite(new Float64Array(10).fill(1))).toThrow(RangeError)
    expect(() => reflectedXyz(new Float64Array(10), planck(5000))).toThrow(RangeError)
  })
})

describe('schematic lamps', () => {
  it('are relative power with a peak of 1', () => {
    for (const id of ['led-blue-pump', 'tri-band'] as const) {
      const lamp = schematicLamp(id)
      expect(lamp).toHaveLength(GRID_SIZE)
      expect(Math.max(...lamp)).toBeCloseTo(1, 12)
      expect(Math.min(...lamp)).toBeGreaterThanOrEqual(0)
    }
  })

  it('look white, close to the Planckian locus', () => {
    const led = chromaticity(lightWhite(schematicLamp('led-blue-pump')))
    const p5000 = planckianXy(5000)
    expect(Math.hypot(led[0] - p5000[0], led[1] - p5000[1])).toBeLessThan(0.005)
    const tri = chromaticity(lightWhite(schematicLamp('tri-band')))
    const p4000 = planckianXy(4000)
    expect(Math.hypot(tri[0] - p4000[0], tri[1] - p4000[1])).toBeLessThan(0.005)
  })

  it('put the tri-band power into three narrow bands', () => {
    const tri = schematicLamp('tri-band')
    const at = (nm: number) => tri[(nm - GRID_START) / GRID_STEP]
    for (const gap of [500, 580, 680]) expect(at(gap)).toBeLessThan(0.05)
  })
})
