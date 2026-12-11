import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import type { Vec3 } from '../../colour/spaces'
import { createStore, type PaperTest } from '../../lib/store'
import { createNote } from '../../ui/note'
import type { PixelMap } from '../../ui/photo'
import { createReadout } from '../../ui/readout'
import { createSegmented } from '../../ui/segmented'
import type { DemoEnv } from '../types'
import contrastRange, { distinctSteps, wedgeLightness } from './demo'
import meta from './meta'

// The photo view, replaced by a stand-in that draws on demand: `load()` is the
// first draw after the file has loaded; a draw reports whether the map takes
// the photograph's white beyond the screen. The wedge is drawn with
// `drawPhoto`, recorded here with the map it was given.
interface FakeView {
  options: { map?: PixelMap; alt(): string; onDraw?(result: { overRange: boolean }): void }
  maps: (PixelMap | undefined)[]
  alt: string
  load(): void
}
const views: FakeView[] = []
const wedgeMaps: (PixelMap | undefined)[] = []
vi.mock('../../ui/photo', () => ({
  loadViewPhotos: () => new Promise(() => {}),
  drawPhoto(_ctx: unknown, _photo: unknown, map?: PixelMap) {
    wedgeMaps.push(map)
    return { overRange: false }
  },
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
const messages = (parse(readFileSync('src/content/steps/contrast-range.yaml', 'utf8')) as { demo: { messages: Messages } }).demo.messages
/** ui.yaml's `demo.<key>` in Swedish, as `env.shared` gives it; throws on a missing key. */
const uiTexts = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Messages
function shared(key: string, vars?: Record<string, string | number>): string {
  const text = uiTexts[`demo.${key}`]?.sv
  if (text === undefined) throw new Error(`no shared text demo.${key}`)
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name]))
}
/** The Swedish text the step shows under `key`: its own message, or for a note of a print view the shared text. */
const sv = (key: string) => messages[key]?.sv ?? shared(`print.${key}`)

// happy-dom has no 2D context; the wedge's drawing is recorded by the stand-in above.
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as CanvasRenderingContext2D)
})
afterEach(() => {
  vi.restoreAllMocks()
})

/** Mounts the demonstration in Swedish with the real choice, readout and notes, and a stored paper test if given. */
function mounted(paperTest?: PaperTest) {
  views.length = 0
  wedgeMaps.length = 0
  const store = createStore(null)
  if (paperTest) store.update({ paperTest })
  const announce = vi.fn()
  const setSimulation = vi.fn()
  const env = {
    segmented: (options) => createSegmented(options),
    readout: (label) => createReadout(label),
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
    interacted: vi.fn(),
    setSimulation,
    announce,
    signal: new AbortController().signal,
  } as Partial<DemoEnv> as DemoEnv
  const stage = document.createElement('div')
  const controls = document.createElement('div')
  const caption = document.createElement('div')
  contrastRange.mount({ stage, controls, caption }, meta.params.parse({ photo: 'test-blocks' }), env)
  const note = (key: string) => [...controls.querySelectorAll<HTMLElement>('p.note')].find((p) => p.textContent!.startsWith(sv(key)))!
  return {
    stage,
    controls,
    caption,
    announce,
    setSimulation,
    photo: views[0]!,
    choose: (id: string) => controls.querySelector<HTMLButtonElement>(`[data-option="${id}"]`)!.click(),
    readout: () => controls.querySelector('output')!.textContent,
    shown: (key: string) => !note(key).hidden,
  }
}

describe('the wedge', () => {
  it('has ten distinct steps on the screen, no more on glossy, fewer on matte, and a lighter black on matte', () => {
    const s = distinctSteps(wedgeLightness('screen')),
      g = distinctSteps(wedgeLightness('glossy')),
      m = distinctSteps(wedgeLightness('matte'))
    expect(s).toBe(10)
    expect(g).toBeLessThanOrEqual(s)
    expect(m).toBeLessThan(g)
    expect(wedgeLightness('matte')[0]).toBeGreaterThan(wedgeLightness('glossy')[0]!) // matte black is lighter
  })

  it('counts the neighbours whose lightness differs by at least one', () => {
    expect(distinctSteps([0, 0.5, 2, 2.2, 5])).toBe(2)
    expect(distinctSteps([3, 2, 0.5])).toBe(2)
    expect(distinctSteps([])).toBe(0)
  })

  it('has eleven greys, darkest first, and on the screen the lightness of black is zero', () => {
    for (const view of ['screen', 'glossy', 'matte'] as const) {
      const lightness = wedgeLightness(view)
      expect(lightness, view).toHaveLength(11)
      for (let i = 1; i < 11; i++) expect(lightness[i]!, `${view} ${i}`).toBeGreaterThan(lightness[i - 1]!)
    }
    expect(wedgeLightness('screen')[0]).toBe(0)
  })
})

describe('the choice', () => {
  it('starts on the screen: the file unchanged, no simulation label, no notes, not beyond the screen', () => {
    const demo = mounted()
    demo.photo.load()
    expect(demo.photo.options.map).toBeUndefined()
    expect(wedgeMaps.at(-1)).toBeUndefined()
    expect(demo.setSimulation).toHaveBeenLastCalledWith(false)
    expect(demo.setSimulation).not.toHaveBeenCalledWith(true)
    expect(demo.stage.dataset.overRange).toBe('false')
    for (const key of ['assumed', 'lower-bound', 'too-bright']) expect(demo.shown(key), key).toBe(false)
    expect(demo.photo.alt).toBe(sv('photo.screen.alt'))
    expect(demo.caption.childElementCount).toBe(0)
  })

  it('offers screen, glossy and matte in that order, the choice first in the panel, then the readout', () => {
    const demo = mounted()
    const options = [...demo.controls.querySelectorAll<HTMLButtonElement>('[data-option]')]
    expect(options.map((b) => b.dataset.option)).toEqual(['screen', 'glossy', 'matte'])
    expect(options.map((b) => b.textContent)).toEqual([sv('choice.screen'), sv('choice.glossy'), sv('choice.matte')])
    expect(demo.controls.firstElementChild!.getAttribute('aria-label')).toBe(sv('choice'))
    expect(demo.controls.children[1]!.classList.contains('readout')).toBe(true)
  })

  it('switches the photograph and the wedge to one and the same print map, with the simulation label', () => {
    const demo = mounted()
    demo.photo.load()
    demo.choose('glossy')
    const glossy = demo.photo.maps.at(-1)
    expect(glossy).toBeTypeOf('function')
    expect(wedgeMaps.at(-1)).toBe(glossy)
    expect(demo.setSimulation).toHaveBeenLastCalledWith(true)
    expect(demo.photo.alt).toBe(sv('photo.glossy.alt'))

    demo.choose('matte')
    const matte = demo.photo.maps.at(-1)
    expect(matte).not.toBe(glossy)
    expect(wedgeMaps.at(-1)).toBe(matte)
    expect(demo.setSimulation).toHaveBeenLastCalledWith(true)
    expect(demo.photo.alt).toBe(sv('photo.matte.alt'))

    demo.choose('screen')
    expect(demo.photo.maps.at(-1)).toBeUndefined()
    expect(wedgeMaps.at(-1)).toBeUndefined()
    expect(demo.setSimulation).toHaveBeenLastCalledWith(false)
    expect(demo.photo.alt).toBe(sv('photo.screen.alt'))
  })

  it('reads out the count of distinct steps for the view chosen, a different sentence for every view', () => {
    const demo = mounted()
    const texts: string[] = []
    for (const view of ['screen', 'glossy', 'matte'] as const) {
      if (view !== 'screen') demo.choose(view)
      const count = distinctSteps(wedgeLightness(view))
      const text = demo.readout()!
      expect(text, view).toContain(String(count))
      expect(text, view).toContain(sv(`choice.${view}`))
      texts.push(text)
    }
    expect(new Set(texts).size).toBe(3)
  })
})

describe('the notes of a print view', () => {
  it('without a paper test notes the assumed level only while a paper is chosen', () => {
    const demo = mounted()
    expect(demo.shown('assumed')).toBe(false)
    demo.choose('matte')
    expect(demo.shown('assumed')).toBe(true)
    expect(demo.shown('lower-bound')).toBe(false)
    demo.choose('screen')
    expect(demo.shown('assumed')).toBe(false)
  })

  it('with paper brighter than the screen notes the lower bound only while a paper is chosen', () => {
    const demo = mounted({ level: 1, brighterThanScreen: true, takenAt: '' })
    expect(demo.shown('lower-bound')).toBe(false)
    demo.choose('glossy')
    expect(demo.shown('lower-bound')).toBe(true)
    expect(demo.shown('assumed')).toBe(false)
    demo.choose('screen')
    expect(demo.shown('lower-bound')).toBe(false)
  })

  it('with a match near the screen white says once that the print goes beyond the screen, and clears it on the screen', () => {
    const tooBright = sv('too-bright')
    const demo = mounted({ level: 0.99, brighterThanScreen: false, takenAt: '' })
    demo.photo.load()
    expect(demo.announce).not.toHaveBeenCalled()
    demo.choose('glossy')
    expect(demo.stage.dataset.overRange).toBe('true')
    expect(demo.shown('too-bright')).toBe(true)
    expect(demo.announce).toHaveBeenCalledTimes(1)
    expect(demo.announce).toHaveBeenCalledWith(tooBright)
    // Still beyond on the other paper: nothing more is said.
    demo.choose('matte')
    expect(demo.shown('too-bright')).toBe(true)
    expect(demo.announce).toHaveBeenCalledTimes(1)
    demo.choose('screen')
    expect(demo.stage.dataset.overRange).toBe('false')
    expect(demo.shown('too-bright')).toBe(false)
    // Beyond again after the screen: said again.
    demo.choose('glossy')
    expect(demo.announce).toHaveBeenCalledTimes(2)
  })

  it('with an ordinary match the print stays within the screen', () => {
    const demo = mounted({ level: 0.4, brighterThanScreen: false, takenAt: '' })
    demo.photo.load()
    demo.choose('glossy')
    expect(demo.stage.dataset.overRange).toBe('false')
    for (const key of ['assumed', 'lower-bound', 'too-bright']) expect(demo.shown(key), key).toBe(false)
  })
})

describe('the wedge on the stage', () => {
  it('is one picture under the photograph, named by the message "wedge"', () => {
    const demo = mounted()
    const wedge = demo.stage.querySelector('canvas')!
    expect(wedge.getAttribute('role')).toBe('img')
    expect(wedge.getAttribute('aria-label')).toBe(sv('wedge'))
  })
})
