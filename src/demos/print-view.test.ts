import { describe, expect, it } from 'vitest'
import { ASSUMED_LEVEL, overRange, printToDisplay, whiteFitLevel } from '../colour/display'
import { luminance, type Vec3 } from '../colour/spaces'
import { lightWhite, referenceLight } from '../colour/spectral'
import { createStore } from '../lib/store'
import { paper, paperWhite } from '../print/model'
import { illuminant, litPrint } from '../print/patches'
import { printTable, sampleTable } from '../print/table'
import { createNote } from '../ui/note'
import { patchView, printMap, viewLevel } from './print-view'
import type { DemoEnv } from './types'

it('draws bare paper at the saved level or at the labelled fallback', () => {
  const white = paperWhite(paper('glossy'), illuminant)
  const store = createStore(null)
  const env: Partial<DemoEnv> = {
    store,
    note: createNote,
    shared: (key) => key,
    stepHref: (step) => `/step/${step}/`,
  }
  const controls = document.createElement('div')
  const level = patchView(env as DemoEnv, controls)(white)
  expect(luminance(litPrint(white, white, level))).toBeCloseTo(ASSUMED_LEVEL, 6)
  expect(controls.querySelector('a')?.getAttribute('href')).toBe('/step/paper-test/')
  expect(controls.firstElementChild?.hasAttribute('hidden')).toBe(false)
  expect(controls.lastElementChild?.hasAttribute('hidden')).toBe(true)

  store.update({ paperTest: { level: 0.25, brighterThanScreen: false, takenAt: '' } })
  controls.replaceChildren()
  const saved = patchView(env as DemoEnv, controls)(white)
  expect(luminance(litPrint(white, white, saved))).toBeCloseTo(0.25, 6)
  expect(controls.querySelectorAll('[hidden]')).toHaveLength(2)
})

describe('viewLevel', () => {
  it('takes the assumed level without a paper test and scales a stored one by two to the power of the stops', () => {
    expect(viewLevel(undefined, 0, 'glossy')).toEqual({ level: ASSUMED_LEVEL, assumed: true, lowerBound: false })
    expect(viewLevel({ level: 0.25, brighterThanScreen: false, takenAt: '' }, 1, 'glossy')).toEqual({ level: 0.5, assumed: false, lowerBound: false })
    expect(viewLevel({ level: 0.25, brighterThanScreen: false, takenAt: '' }, -2, 'glossy').level).toBeCloseTo(0.0625, 10)
  })

  it("shows paper brighter than the screen at the brightest level the paper's white fits the screen, as a lower bound", () => {
    const light = referenceLight()
    for (const id of ['glossy', 'lustre', 'matte'] as const) {
      const fit = whiteFitLevel(lightWhite(light), paperWhite(paper(id), light), 'lamp')
      expect(viewLevel({ level: 1, brighterThanScreen: true, takenAt: '' }, 0, id), id).toEqual({ level: fit, assumed: false, lowerBound: true })
      expect(fit, id).toBeLessThan(1)
      // The paper's white at "Now" reaches the screen's white in its largest channel, and goes beyond it one stop up.
      const white: Vec3 = [0, 0, 0]
      printMap(id, fit)(1, 1, 1, white)
      expect(Math.max(...white), id).toBeCloseTo(1, 4)
      // Within the rounding the photo view does not count as beyond the screen.
      expect(Math.max(...white), id).toBeLessThanOrEqual(1 + 1e-6)
      printMap(id, viewLevel({ level: 1, brighterThanScreen: true, takenAt: '' }, 0.25, id).level)(1, 1, 1, white)
      expect(Math.max(...white), id).toBeGreaterThan(1)
    }
  })

  it('scales the assumed level too, and keeps its marks', () => {
    expect(viewLevel(undefined, 3, 'glossy')).toEqual({ level: ASSUMED_LEVEL * 8, assumed: true, lowerBound: false })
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

  it('takes the intent and the adaptation when given, and defaults to the relative intent under the lamp', () => {
    const xyz: Vec3 = [0, 0, 0]
    for (const [intent, adaptation] of [
      ['perceptual', 'lamp'],
      ['relative', 'paper'],
      ['perceptual', 'paper'],
    ] as const) {
      const map = printMap('lustre', 0.6, intent, adaptation)
      for (const rgb of [
        [1, 1, 1],
        [0.8, 0.2, 0.4],
        [0.1, 0.6, 0.9],
      ] as Vec3[]) {
        sampleTable(printTable('lustre', intent), ...rgb, xyz)
        const expected = printToDisplay(xyz, lightWhite(light), paperWhite(paper('lustre'), light), { adaptation, level: 0.6 })
        const out: Vec3 = [0, 0, 0]
        map(...rgb, out)
        for (let c = 0; c < 3; c++) expect(out[c], `${intent} ${adaptation} ${rgb} channel ${c}`).toBeCloseTo(expected[c]!, 12)
      }
    }
    const byDefault: Vec3 = [0, 0, 0]
    const named: Vec3 = [0, 0, 0]
    printMap('lustre', 0.6)(0.8, 0.2, 0.4, byDefault)
    printMap('lustre', 0.6, 'relative', 'lamp')(0.8, 0.2, 0.4, named)
    expect(byDefault).toEqual(named)
  })

  it("with the eye adapted to the paper at level 1, puts the photograph's white on the screen's white, within the screen", () => {
    for (const id of ['glossy', 'lustre', 'matte'] as const) {
      const white: Vec3 = [0, 0, 0]
      printMap(id, 1, 'relative', 'paper')(1, 1, 1, white)
      for (let c = 0; c < 3; c++) expect(white[c], `${id} channel ${c}`).toBeCloseTo(1, 5)
      expect(overRange(white), id).toBe(false)
    }
  })
})
