import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import type { Vec3 } from '../../colour/spaces'
import { createStore } from '../../lib/store'
import { createNote } from '../../ui/note'
import type { PixelMap } from '../../ui/photo'
import { createSlider } from '../../ui/slider'
import type { DemoEnv } from '../types'
import roomLight from './demo'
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
/** ui.yaml's `demo.<key>` in Swedish, as `env.shared` gives it; throws on a missing key. */
const uiTexts = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Messages
function shared(key: string, vars?: Record<string, string | number>): string {
  const text = uiTexts[`demo.${key}`]?.sv
  if (text === undefined) throw new Error(`no shared text demo.${key}`)
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name]))
}

/** Mounts the step's demonstration with a stored match at `level`, in Swedish, with the real slider and notes. */
function mounted(level?: number, brighterThanScreen = false) {
  views.length = 0
  const store = createStore(null)
  if (level !== undefined) store.update({ paperTest: { level, brighterThanScreen, takenAt: '' } })
  const announce = vi.fn()
  const env = {
    slider: (options) => createSlider(options),
    note: (text, link) => createNote(text, link),
    keep: (part) => part,
    stepHref: (id) => `/step/${id}/`,
    t: (key, vars) => messages[key]!.sv.replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name])),
    shared,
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
    controls,
    input,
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

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

describe('the over-range announcement', () => {
  const tooBright = shared('print.too-bright')

  it('announces each settled result once and adds the clipping warning on entry', () => {
    const demo = mounted(0.4)
    demo.print.load()
    expect(demo.announce).not.toHaveBeenCalled()

    demo.stop(3)
    expect(demo.announce).toHaveBeenCalledTimes(1)
    expect(demo.announce).toHaveBeenLastCalledWith(expect.stringContaining(tooBright))

    demo.stop(2)
    expect(demo.announce).toHaveBeenCalledTimes(2)
    expect(demo.announce).toHaveBeenLastCalledWith(expect.not.stringContaining(tooBright))

    demo.stop(0)
    expect(demo.announce).toHaveBeenCalledTimes(3)
    expect(demo.announce).toHaveBeenLastCalledWith(messages['result.base']!.sv)
    demo.stop(0)
    expect(demo.announce).toHaveBeenCalledTimes(3)

    demo.stop(3)
    expect(demo.announce).toHaveBeenCalledTimes(4)
    expect(demo.announce).toHaveBeenLastCalledWith(expect.stringContaining(tooBright))
  })

  it('says nothing during a drag and reports the darker print on release', async () => {
    const demo = mounted(0.4)
    demo.print.load()
    demo.drag(-0.5)
    demo.drag(-1)
    await nextFrame()
    expect(demo.announce).not.toHaveBeenCalled()
    demo.release()
    expect(demo.announce).toHaveBeenCalledTimes(1)
    expect(demo.announce).toHaveBeenCalledWith(messages['result.dimmer']!.sv.replace('{factor}', '0.50'))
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


describe('the reference light', () => {
  it('identifies an assumed level and a saved match in the controls', () => {
    const assumed = mounted()
    expect(assumed.input.getAttribute('aria-valuetext')).toBe(messages['value.base']!.sv)
    expect(assumed.controls.querySelector('[data-stop="0"]')!.textContent).toBe(messages['stop.base']!.sv)
    const note = (demo: ReturnType<typeof mounted>, text: string) =>
      [...demo.controls.querySelectorAll<HTMLElement>('.note')].find((el) => !el.hidden && el.textContent?.includes(text))
    expect(note(assumed, shared('print.assumed'))).toBeDefined()
    const saved = mounted(0.4)
    expect(note(saved, messages['baseline.saved']!.sv)).toBeDefined()
    expect(note(saved, shared('print.assumed'))).toBeUndefined()
    const lowerBound = mounted(1, true)
    expect(note(lowerBound, shared('print.lower-bound'))).toBeDefined()
    lowerBound.stop(-1)
    expect(note(lowerBound, shared('print.lower-bound'))).toBeDefined()
  })
})
