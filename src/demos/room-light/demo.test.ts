import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { ASSUMED_LEVEL, printToDisplay, whiteFitLevel } from '../../colour/display'
import { luminance, type Vec3 } from '../../colour/spaces'
import { lightWhite, referenceLight } from '../../colour/spectral'
import { paper, paperWhite } from '../../print/model'
import { printTable, sampleTable } from '../../print/table'
import { createStore } from '../../lib/store'
import { createNote } from '../../ui/note'
import type { PixelMap } from '../../ui/photo'
import { createSlider } from '../../ui/slider'
import type { DemoEnv } from '../types'
import roomLight, { printMap, viewLevel } from './demo'
import meta from './meta'

// The photo views, replaced by stand-ins that draw on demand: `load()` is the
// first draw after the file has loaded; a draw reports whether the map takes
// the photograph's white beyond the screen.
interface FakeView {
  options: { map?: PixelMap; onDraw?(result: { overRange: boolean }): void }
  draws: boolean[]
  load(): void
}
const views: FakeView[] = []
vi.mock('../../ui/photo', () => ({
  loadViewPhotos: () => new Promise(() => {}),
  createPhotoView(options: FakeView['options']) {
    let map = options.map
    const draw = (settled: boolean) => {
      const out: Vec3 = [0, 0, 0]
      map?.(1, 1, 1, out)
      view.draws.push(settled)
      options.onDraw?.({ overRange: out.some((v) => v > 1 + 1e-6) })
    }
    const view: FakeView = { options, draws: [], load: () => draw(true) }
    views.push(view)
    return {
      el: document.createElement('div'),
      setMap(next: PixelMap | undefined, settled: boolean) {
        map = next
        draw(settled)
      },
      refresh() {},
    }
  },
}))

type Messages = Record<string, { sv: string; en: string }>
const messages = (parse(readFileSync('src/content/steps/room-light.yaml', 'utf8')) as { demo: { messages: Messages } }).demo.messages

/** Mounts the step's demonstration with a stored match at `level`, in Swedish, with the real slider and notes. */
function mounted(level: number) {
  views.length = 0
  const store = createStore(null)
  store.update({ paperTest: { level, brighterThanScreen: false, takenAt: '' } })
  const announce = vi.fn()
  const env = {
    slider: (options) => createSlider(options),
    note: (text, link) => createNote(text, link),
    keep: (part) => part,
    stepHref: (id) => `/step/${id}/`,
    t: (key, vars) => messages[key]!.sv.replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name])),
    format: (n, digits) => n.toFixed(digits ?? 3),
    store,
    asset: (path) => path,
    interacted: vi.fn(),
    setSimulation: vi.fn(),
    announce,
    signal: new AbortController().signal,
  } as Partial<DemoEnv> as DemoEnv
  const stage = document.createElement('div')
  const controls = document.createElement('div')
  const caption = document.createElement('div')
  roomLight.mount({ stage, controls, caption }, meta.params.parse({ photo: 'test-blocks', paper: 'glossy' }), env)
  const input = controls.querySelector<HTMLInputElement>('input[type="range"]')!
  return {
    announce,
    print: views[1]!,
    stop: (value: number) => controls.querySelector<HTMLButtonElement>(`[data-stop="${value}"]`)!.click(),
    drag(value: number) {
      input.value = String(value)
      input.dispatchEvent(new Event('input'))
    },
    release() {
      input.dispatchEvent(new Event('change'))
    },
  }
}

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
})

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

describe('the over-range announcement', () => {
  const tooBright = messages['too-bright']!.sv

  it('says once, on a settled draw, that the print has gone beyond the screen', () => {
    const demo = mounted(0.4)
    demo.print.load()
    expect(demo.announce).not.toHaveBeenCalled()
    demo.stop(3)
    expect(demo.announce).toHaveBeenCalledTimes(1)
    expect(demo.announce).toHaveBeenCalledWith(tooBright)
    // Staying beyond the screen says nothing more.
    demo.stop(2)
    expect(demo.announce).toHaveBeenCalledTimes(1)
    // Coming back says nothing; going beyond again says it again.
    demo.stop(0)
    expect(demo.announce).toHaveBeenCalledTimes(1)
    demo.stop(3)
    expect(demo.announce).toHaveBeenCalledTimes(2)
  })

  it('says nothing during a drag, and says it on release', async () => {
    const demo = mounted(0.4)
    demo.print.load()
    demo.drag(2.5)
    demo.drag(3)
    await nextFrame()
    expect(demo.announce).not.toHaveBeenCalled()
    demo.release()
    expect(demo.announce).toHaveBeenCalledTimes(1)
    expect(demo.announce).toHaveBeenCalledWith(tooBright)
  })
})

describe('drawing the print', () => {
  it('draws the full file once for a change committed at once: a stop, a step button, a key', () => {
    const demo = mounted(0.4)
    demo.print.load()
    demo.stop(1)
    expect(demo.print.draws).toEqual([true, true])
  })

  it('draws the small copy once a frame during a drag, and the full file on release', async () => {
    const demo = mounted(0.4)
    demo.print.load()
    demo.drag(0.25)
    demo.drag(0.5)
    demo.drag(0.75)
    expect(demo.print.draws).toEqual([true])
    await nextFrame()
    expect(demo.print.draws).toEqual([true, false])
    demo.drag(1)
    demo.release()
    await nextFrame()
    expect(demo.print.draws).toEqual([true, false, true])
  })
})
