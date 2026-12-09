import { describe, expect, it } from 'vitest'
import { ASSUMED_LEVEL, printToDisplay } from '../../colour/display'
import { luminance, type Vec3 } from '../../colour/spaces'
import { lightWhite, referenceLight } from '../../colour/spectral'
import { paper, paperWhite } from '../../print/model'
import { printTable, sampleTable } from '../../print/table'
import { printMap, viewLevel } from './demo'

describe('viewLevel', () => {
  it('takes the assumed level without a paper test and scales a stored one by two to the power of the stops', () => {
    expect(viewLevel(undefined, 0)).toEqual({ level: ASSUMED_LEVEL, assumed: true, lowerBound: false })
    expect(viewLevel({ level: 0.25, brighterThanScreen: false, takenAt: '' }, 1)).toEqual({ level: 0.5, assumed: false, lowerBound: false })
    expect(viewLevel({ level: 0.25, brighterThanScreen: false, takenAt: '' }, -2).level).toBeCloseTo(0.0625, 10)
    expect(viewLevel({ level: 1, brighterThanScreen: true, takenAt: '' }, 0)).toEqual({ level: 1, assumed: false, lowerBound: true })
  })

  it('scales the assumed level too, and keeps its marks', () => {
    expect(viewLevel(undefined, 3)).toEqual({ level: ASSUMED_LEVEL * 8, assumed: true, lowerBound: false })
    expect(viewLevel({ level: 1, brighterThanScreen: true, takenAt: '' }, -1)).toEqual({ level: 0.5, assumed: false, lowerBound: true })
  })
})

describe('printMap', () => {
  const light = referenceLight()

  it('gives what printToDisplay gives for the table colour, under the lamp, at the level', () => {
    const map = printMap('glossy', 0.3)
    const xyz: Vec3 = [0, 0, 0]
    for (const rgb of [
      [1, 1, 1],
      [0.5, 0.5, 0.5],
      [0.8, 0.2, 0.4],
      [0, 0, 0],
    ] as Vec3[]) {
      sampleTable(printTable('glossy', 'relative'), ...rgb, xyz)
      const expected = printToDisplay(xyz, lightWhite(light), paperWhite(paper('glossy'), light), { adaptation: 'lamp', level: 0.3 })
      const out: Vec3 = [0, 0, 0]
      map(...rgb, out)
      for (let c = 0; c < 3; c++) expect(out[c], `${rgb} channel ${c}`).toBeCloseTo(expected[c]!, 12)
    }
  })

  it("puts the photograph's white on the paper's level and scales every colour with the level", () => {
    const white: Vec3 = [0, 0, 0]
    printMap('matte', 0.4)(1, 1, 1, white)
    expect(luminance(white)).toBeCloseTo(0.4, 6)

    const low: Vec3 = [0, 0, 0]
    const high: Vec3 = [0, 0, 0]
    printMap('lustre', 0.1)(0.5, 0.3, 0.7, low)
    printMap('lustre', 0.4)(0.5, 0.3, 0.7, high)
    for (let c = 0; c < 3; c++) expect(high[c]).toBeCloseTo(low[c]! * 4, 12)
  })
})
