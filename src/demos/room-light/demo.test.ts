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
