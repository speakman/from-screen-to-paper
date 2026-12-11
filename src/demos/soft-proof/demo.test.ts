import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { ASSUMED_LEVEL, whiteFitLevel } from '../../colour/display'
import type { Vec3 } from '../../colour/spaces'
import { lightWhite, referenceLight } from '../../colour/spectral'
import { createStore, type PaperTest } from '../../lib/store'
import { paper, paperWhite } from '../../print/model'
import { createNote } from '../../ui/note'
import type { PixelMap } from '../../ui/photo'
import { createSegmented } from '../../ui/segmented'
import { createSwitch } from '../../ui/switch'
import { printMap } from '../print-view'
import type { DemoEnv } from '../types'
import softProof, { proofView } from './demo'
import meta from './meta'

// The photo view, replaced by a stand-in that draws on demand: `load()` is the
// first draw after the file has loaded; a draw reports whether the map takes
// the photograph's white beyond the screen.
interface FakeView {
  options: { map?: PixelMap; alt(): string; onDraw?(result: { overRange: boolean }): void }
  maps: (PixelMap | undefined)[]
  alt: string
  load(): void
}
const views: FakeView[] = []
vi.mock('../../ui/photo', () => ({
  loadViewPhotos: () => new Promise(() => {}),
  createPhotoView(options: FakeView['options']) {
    let map = options.map
    const draw = () => {
      const out: Vec3 = [0, 0, 0]
      map?.(1, 1, 1, out)
      options.onDraw?.({ overRange: out.some((v) => v > 1 + 1e-6) })
    }
    const view: FakeView = { options, maps: [], alt: options.alt(), load: draw }
    views.push(view)
    return {
      el: document.createElement('div'),
      setMap(next: PixelMap | undefined, settled: boolean) {
        expect(settled).toBe(true)
        map = next
        view.maps.push(next)
        draw()
      },
      refresh() {
        view.alt = options.alt()
      },
    }
  },
}))

type Messages = Record<string, { sv: string; en: string }>
const messages = (parse(readFileSync('src/content/steps/soft-proof.yaml', 'utf8')) as { demo: { messages: Messages } }).demo.messages
const sv = (key: string) => messages[key]!.sv
/** ui.yaml's `demo.<key>` in Swedish, as `env.shared` gives it; throws on a missing key. */
const uiTexts = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Messages
function shared(key: string, vars?: Record<string, string | number>): string {
  const text = uiTexts[`demo.${key}`]?.sv
  if (text === undefined) throw new Error(`no shared text demo.${key}`)
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name]))
}

afterEach(() => {
  vi.restoreAllMocks()
})

const light = referenceLight()
const lustreFit = whiteFitLevel(lightWhite(light), paperWhite(paper('lustre'), light), 'lamp')

describe('proofView', () => {
  it('with paper-white simulation off shows the paper at the screen white, adapted to the paper, and marks nothing', () => {
    expect(proofView(false, undefined, 'lustre')).toEqual({ adaptation: 'paper', level: 1, assumed: false, lowerBound: false })
    expect(proofView(false, { level: 0.3, brighterThanScreen: false, takenAt: '' }, 'lustre')).toEqual({
      adaptation: 'paper',
      level: 1,
      assumed: false,
      lowerBound: false,
    })
    expect(proofView(false, { level: 1, brighterThanScreen: true, takenAt: '' }, 'lustre')).toEqual({
      adaptation: 'paper',
      level: 1,
      assumed: false,
      lowerBound: false,
    })
  })

  it('with it on, adapted to the lamp at the level of the paper test', () => {
    expect(proofView(true, undefined, 'lustre')).toEqual({ adaptation: 'lamp', level: ASSUMED_LEVEL, assumed: true, lowerBound: false })
    expect(proofView(true, { level: 0.3, brighterThanScreen: false, takenAt: '' }, 'lustre')).toEqual({
      adaptation: 'lamp',
      level: 0.3,
      assumed: false,
      lowerBound: false,
    })
    // Paper brighter than the screen: the brightest level at which the paper's white fits the screen, as a lower bound.
    expect(proofView(true, { level: 1, brighterThanScreen: true, takenAt: '' }, 'lustre')).toEqual({
      adaptation: 'lamp',
      level: lustreFit,
      assumed: false,
      lowerBound: true,
    })
    expect(lustreFit).toBeLessThan(1)
  })
})

/** Mounts the demonstration in Swedish with the real choice, switch and notes, and a stored paper test if given. */
function mounted(paperTest?: PaperTest) {
  views.length = 0
  const store = createStore(null)
  if (paperTest) store.update({ paperTest })
  const announce = vi.fn()
  const setSimulation = vi.fn()
  const interacted = vi.fn()
  const env = {
    segmented: (options) => createSegmented(options),
    toggle: (options) => createSwitch(options),
    note: (text, link) => createNote(text, link),
    keep: (part) => part,
    stepHref: (id) => `/step/${id}/`,
    t: (key, vars) => {
      const text = messages[key]?.sv
      if (text === undefined) throw new Error(`no message ${key}`)
      return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name]))
    },
    shared,
    format: (n, digits) => n.toFixed(digits ?? 3),
    store,
    asset: (path) => path,
    interacted,
    setSimulation,
    announce,
    signal: new AbortController().signal,
  } as Partial<DemoEnv> as DemoEnv
  const stage = document.createElement('div')
  const controls = document.createElement('div')
  const caption = document.createElement('div')
  softProof.mount({ stage, controls, caption }, meta.params.parse({ photo: 'test-blocks', paper: 'lustre', intent: 'relative' }), env)
  const note = (key: string) => [...controls.querySelectorAll<HTMLElement>('p.note')].find((p) => p.textContent!.startsWith(sv(key)))!
  const toggle = controls.querySelector<HTMLButtonElement>('[role="switch"]')!
  return {
    stage,
    controls,
    caption,
    announce,
    setSimulation,
    interacted,
    toggle,
    photo: views[0]!,
    choose: (id: string) => controls.querySelector<HTMLButtonElement>(`[data-option="${id}"]`)!.click(),
    shown: (key: string) => !note(key).hidden,
  }
}

/** What `map` gives for `rgb`. */
function through(map: PixelMap | undefined, rgb: Vec3): Vec3 {
  const out: Vec3 = [0, 0, 0]
  map!(...rgb, out)
  return out
}

const SAMPLES: Vec3[] = [
  [1, 1, 1],
  [0.5, 0.5, 0.5],
  [0.8, 0.2, 0.4],
  [0, 0, 0],
]

function expectSameMap(actual: PixelMap | undefined, expected: PixelMap): void {
  expect(actual).toBeTypeOf('function')
  for (const rgb of SAMPLES) {
    const a = through(actual, rgb)
    const e = through(expected, rgb)
    for (let c = 0; c < 3; c++) expect(a[c], `${rgb} channel ${c}`).toBeCloseTo(e[c]!, 12)
  }
}

describe('the panel', () => {
  it('holds the choice first, then the switch, then the notes, and nothing under the stage', () => {
    const demo = mounted()
    const options = [...demo.controls.querySelectorAll<HTMLButtonElement>('[data-option]')]
    expect(options.map((b) => b.dataset.option)).toEqual(['screen', 'print'])
    expect(options.map((b) => b.textContent)).toEqual([sv('view.screen'), sv('view.print')])
    expect(demo.controls.firstElementChild!.getAttribute('aria-label')).toBe(sv('view'))
    expect(demo.controls.children[1]).toBe(demo.toggle)
    expect(demo.toggle.textContent).toBe(sv('paper-white'))
    for (const child of [...demo.controls.children].slice(2)) expect(child.matches('p.note')).toBe(true)
    expect(demo.caption.childElementCount).toBe(0)
  })

  it('puts one picture on the stage', () => {
    const demo = mounted()
    expect(views).toHaveLength(1)
    expect(demo.stage.childElementCount).toBe(1)
  })
})

describe('the views', () => {
  it('starts on the screen: the file unchanged, no simulation label, no notes, the switch on but disabled', () => {
    const demo = mounted()
    demo.photo.load()
    expect(demo.photo.options.map).toBeUndefined()
    expect(demo.photo.maps.at(-1)).toBeUndefined()
    expect(demo.setSimulation).toHaveBeenLastCalledWith(false)
    expect(demo.setSimulation).not.toHaveBeenCalledWith(true)
    expect(demo.stage.dataset.overRange).toBe('false')
    for (const key of ['assumed', 'lower-bound', 'too-bright']) expect(demo.shown(key), key).toBe(false)
    expect(demo.photo.alt).toBe(sv('photo.screen.alt'))
    expect(demo.toggle.getAttribute('aria-checked')).toBe('true')
    expect(demo.toggle.disabled).toBe(true)
  })

  it('shows the print with paper white simulated, adapted to the lamp at the level of the paper test, with the simulation label', () => {
    const demo = mounted({ level: 0.3, brighterThanScreen: false, takenAt: '' })
    demo.choose('print')
    expectSameMap(demo.photo.maps.at(-1), printMap('lustre', 0.3, 'relative', 'lamp'))
    expect(demo.setSimulation).toHaveBeenLastCalledWith(true)
    expect(demo.toggle.disabled).toBe(false)
    expect(demo.photo.alt).toBe(sv('photo.print.alt'))
    expect(demo.interacted).toHaveBeenCalled()
  })

  it("without paper white shows the paper's white as the screen's white, adapted to the paper, still with the simulation label", () => {
    const demo = mounted({ level: 0.3, brighterThanScreen: false, takenAt: '' })
    demo.choose('print')
    demo.toggle.click()
    expect(demo.toggle.getAttribute('aria-checked')).toBe('false')
    const map = demo.photo.maps.at(-1)
    expectSameMap(map, printMap('lustre', 1, 'relative', 'paper'))
    for (const v of through(map, [1, 1, 1])) expect(v).toBeCloseTo(1, 5)
    expect(demo.setSimulation).toHaveBeenLastCalledWith(true)
    expect(demo.photo.alt).toBe(sv('photo.print-screen-white.alt'))

    demo.toggle.click()
    expectSameMap(demo.photo.maps.at(-1), printMap('lustre', 0.3, 'relative', 'lamp'))
    expect(demo.photo.alt).toBe(sv('photo.print.alt'))
  })

  it('back on the screen disables the switch and keeps its state, which applies again when the print is chosen', () => {
    const demo = mounted()
    demo.choose('print')
    demo.toggle.click()
    demo.choose('screen')
    expect(demo.photo.maps.at(-1)).toBeUndefined()
    expect(demo.setSimulation).toHaveBeenLastCalledWith(false)
    expect(demo.toggle.disabled).toBe(true)
    expect(demo.toggle.getAttribute('aria-checked')).toBe('false')
    expect(demo.photo.alt).toBe(sv('photo.screen.alt'))
    demo.choose('print')
    expectSameMap(demo.photo.maps.at(-1), printMap('lustre', 1, 'relative', 'paper'))
    expect(demo.toggle.disabled).toBe(false)
  })
})

describe('the notes of a print view', () => {
  it('without a paper test notes the assumed level only while the print is on view with paper white simulated', () => {
    const demo = mounted()
    expect(demo.shown('assumed')).toBe(false)
    demo.choose('print')
    expect(demo.shown('assumed')).toBe(true)
    expect(demo.shown('lower-bound')).toBe(false)
    demo.toggle.click()
    expect(demo.shown('assumed')).toBe(false)
    demo.toggle.click()
    expect(demo.shown('assumed')).toBe(true)
    demo.choose('screen')
    expect(demo.shown('assumed')).toBe(false)
  })

  it('with paper brighter than the screen notes the lower bound only while the print is on view with paper white simulated', () => {
    const demo = mounted({ level: 1, brighterThanScreen: true, takenAt: '' })
    demo.photo.load()
    expect(demo.shown('lower-bound')).toBe(false)
    demo.choose('print')
    expect(demo.shown('lower-bound')).toBe(true)
    expect(demo.shown('assumed')).toBe(false)
    expect(demo.stage.dataset.overRange).toBe('false')
    demo.toggle.click()
    expect(demo.shown('lower-bound')).toBe(false)
    demo.toggle.click()
    demo.choose('screen')
    expect(demo.shown('lower-bound')).toBe(false)
  })

  it('with a match near the screen white says once that the print goes beyond the screen; without paper white nothing is beyond it', () => {
    const tooBright = sv('too-bright')
    const demo = mounted({ level: 0.99, brighterThanScreen: false, takenAt: '' })
    demo.photo.load()
    expect(demo.announce).not.toHaveBeenCalled()
    demo.choose('print')
    expect(demo.stage.dataset.overRange).toBe('true')
    expect(demo.shown('too-bright')).toBe(true)
    expect(demo.announce).toHaveBeenCalledTimes(1)
    expect(demo.announce).toHaveBeenCalledWith(`${sv('result.saved')} ${tooBright}`)

    demo.toggle.click()
    expect(demo.stage.dataset.overRange).toBe('false')
    expect(demo.shown('too-bright')).toBe(false)
    expect(demo.announce).toHaveBeenCalledTimes(2)
    expect(demo.announce).toHaveBeenLastCalledWith(sv('result.screen-white'))

    demo.toggle.click()
    expect(demo.stage.dataset.overRange).toBe('true')
    expect(demo.announce).toHaveBeenCalledTimes(3)
    expect(demo.announce).toHaveBeenLastCalledWith(`${sv('result.saved')} ${tooBright}`)

    demo.choose('screen')
    expect(demo.stage.dataset.overRange).toBe('false')
    expect(demo.shown('too-bright')).toBe(false)
  })

  it('with an ordinary match the print stays within the screen and no note shows', () => {
    const demo = mounted({ level: 0.4, brighterThanScreen: false, takenAt: '' })
    demo.photo.load()
    demo.choose('print')
    expect(demo.stage.dataset.overRange).toBe('false')
    for (const key of ['assumed', 'lower-bound', 'too-bright']) expect(demo.shown(key), key).toBe(false)
  })
})


describe('spoken feedback', () => {
  it.each([
    { stored: undefined, key: 'result.assumed' },
    { stored: { level: 0.4, brighterThanScreen: false, takenAt: '' }, key: 'result.saved' },
    { stored: { level: 1, brighterThanScreen: true, takenAt: '' }, key: 'result.lower-bound' },
  ])('announces the result once using $key when paper white is simulated', ({ stored, key }) => {
    const demo = mounted(stored)
    demo.photo.load()
    expect(demo.announce).not.toHaveBeenCalled()
    demo.choose('print')
    demo.toggle.click()
    demo.choose('screen')
    expect(demo.announce.mock.calls).toEqual([[sv(key)], [sv('result.screen-white')], [sv('result.screen')]])
  })
})
