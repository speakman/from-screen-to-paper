import { describe, expect, it } from 'vitest'
import { WHITE_D65 } from './adapt'
import { ASSUMED_LEVEL, levelFromPaperTest, overRange, printToDisplay, SCREEN_MAX, whiteFitLevel, type Adaptation } from './display'
import { luminance, type Vec3 } from './spaces'
import { lightWhite, planck } from './spectral'

const lw = lightWhite(planck(5000))
const paperW: Vec3 = [lw[0] * 0.86, 0.88, lw[2] * 0.93] // a slightly bluish paper
const warm = lightWhite(planck(2700))
const paperWarm: Vec3 = [warm[0] * 0.88, 0.88, warm[2] * 0.88]

describe('printToDisplay', () => {
  it("'paper': bare paper is exactly screen white", () => {
    printToDisplay(paperW, lw, paperW, { adaptation: 'paper', level: 1 }).forEach((v) => expect(v).toBeCloseTo(1, 6))
  })

  it("'lamp': the paper's luminance is the level, and its tint shows", () => {
    const p = printToDisplay(paperW, lw, paperW, { adaptation: 'lamp', level: 0.4 })
    expect(luminance(p)).toBeCloseTo(0.4, 6)
    expect(p[2]).toBeGreaterThan(p[0])
  })

  it("'lamp': a perfect white is neutral under any lamp, and lighter than the paper", () => {
    const w = printToDisplay(warm, warm, paperWarm, { adaptation: 'lamp', level: 0.4 })
    expect(w[0]).toBeCloseTo(w[1], 6)
    expect(w[1]).toBeCloseTo(w[2], 6)
    expect(luminance(w)).toBeGreaterThan(0.4)
  })

  it("'screen': the lamp's colour shows", () => {
    const [r, g, b] = printToDisplay(paperWarm, warm, paperWarm, { adaptation: 'screen', level: 0.4 })
    expect(r).toBeGreaterThan(g)
    expect(g).toBeGreaterThan(b)
  })

  it("under a lamp with the screen's own white, 'lamp' and 'screen' agree", () => {
    const paper65: Vec3 = [WHITE_D65[0] * 0.9, 0.9, WHITE_D65[2] * 0.9]
    const a = printToDisplay([0.2, 0.2, 0.2], WHITE_D65, paper65, { adaptation: 'lamp', level: 1 })
    const c = printToDisplay([0.2, 0.2, 0.2], WHITE_D65, paper65, { adaptation: 'screen', level: 1 })
    a.forEach((v, i) => expect(v).toBeCloseTo(c[i], 6))
  })

  it('can go beyond what the screen shows', () => {
    expect(overRange(printToDisplay(paperW, lw, paperW, { adaptation: 'lamp', level: 1.3 }))).toBe(true)
  })

  it("counts a channel as beyond the screen only above the screen's white and a millionth for rounding", () => {
    expect(SCREEN_MAX).toBe(1 + 1e-6)
    expect(overRange([1, 1, 1])).toBe(false)
    expect(overRange([1, 1, 1 + 1e-7])).toBe(false)
    expect(overRange([1, 1, SCREEN_MAX])).toBe(false)
    expect(overRange([1, 1, 1 + 2e-6])).toBe(true)
    expect(overRange([1.001, 0, 0])).toBe(true)
  })

  it('rejects a level that is not above zero', () => {
    expect(() => printToDisplay(paperW, lw, paperW, { adaptation: 'lamp', level: 0 })).toThrow()
  })

  it('rejects a level that is not a finite number', () => {
    expect(() => printToDisplay(paperW, lw, paperW, { adaptation: 'lamp', level: NaN })).toThrow(/level/)
    expect(() => printToDisplay(paperW, lw, paperW, { adaptation: 'lamp', level: Infinity })).toThrow(/level/)
  })

  it('rejects a paper white with zero luminance', () => {
    expect(() => printToDisplay(paperW, lw, [0, 0, 0], { adaptation: 'lamp', level: 0.4 })).toThrow(/paper/)
  })

  it('names the argument that is not finite', () => {
    expect(() => printToDisplay([NaN, 0.5, 0.5], lw, paperW, { adaptation: 'lamp', level: 0.4 })).toThrow(/xyz/)
    expect(() => printToDisplay(paperW, [lw[0], Infinity, lw[2]], paperW, { adaptation: 'lamp', level: 0.4 })).toThrow(
      /lampWhite/,
    )
    expect(() => printToDisplay(paperW, lw, [NaN, 0.88, 0.8], { adaptation: 'screen', level: 0.4 })).toThrow(/paperWhite/)
  })

  it('blames a lamp white that cannot be adapted, not the paper', () => {
    expect(() => printToDisplay(paperW, [0, 0, 0], paperW, { adaptation: 'lamp', level: 0.4 })).toThrow(/^lampWhite/)
  })

  it('rejects an unknown adaptation', () => {
    const view = { adaptation: 'daylight' as Adaptation, level: 0.4 }
    expect(() => printToDisplay(paperW, lw, paperW, view)).toThrow(/daylight/)
  })
})

describe('whiteFitLevel', () => {
  it("is the level at which the paper's largest channel is exactly the screen's white", () => {
    for (const adaptation of ['lamp', 'screen', 'paper'] as const) {
      const level = whiteFitLevel(lw, paperW, adaptation)
      const white = printToDisplay(paperW, lw, paperW, { adaptation, level })
      expect(Math.max(...white), adaptation).toBeCloseTo(1, 12)
      expect(level, adaptation).toBeLessThanOrEqual(1)
    }
  })

  it("is 1 when the paper's white is neutral on the screen, and below 1 for a tinted paper", () => {
    expect(whiteFitLevel(lw, paperW, 'paper')).toBeCloseTo(1, 12)
    expect(whiteFitLevel(lw, paperW, 'lamp')).toBeLessThan(0.99)
  })
})

describe('levelFromPaperTest', () => {
  const white = { lampWhite: lw, paperWhite: paperW, adaptation: 'lamp' as const }

  it('uses the assumed level when no test is stored', () => {
    expect(levelFromPaperTest(undefined, white)).toEqual({ level: ASSUMED_LEVEL, assumed: true, lowerBound: false })
  })

  it('uses the stored level as measured', () => {
    expect(levelFromPaperTest({ level: 0.3, brighterThanScreen: false, takenAt: '' }, white)).toEqual({
      level: 0.3,
      assumed: false,
      lowerBound: false,
    })
  })

  it("shows paper brighter than the screen at the brightest level its white fits the screen, as a lower bound", () => {
    expect(levelFromPaperTest({ level: 1, brighterThanScreen: true, takenAt: '' }, white)).toEqual({
      level: whiteFitLevel(lw, paperW, 'lamp'),
      assumed: false,
      lowerBound: true,
    })
  })
})
