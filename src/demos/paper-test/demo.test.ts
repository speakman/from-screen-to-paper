import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import type { Lang } from '../../i18n/lang'
import { createStore, type LearnerStore } from '../../lib/store'
import { createButton } from '../../ui/button'
import { createNote } from '../../ui/note'
import { createReadout } from '../../ui/readout'
import { createReset } from '../../ui/reset'
import { createSegmented } from '../../ui/segmented'
import { createSlider } from '../../ui/slider'
import { createSwitch } from '../../ui/switch'
import type { DemoEnv } from '../types'
import paperTest, { describeMatch, matchLevel } from './demo'
import meta from './meta'

type Messages = Record<string, { sv: string; en: string }>
const step = parse(readFileSync('src/content/steps/paper-test.yaml', 'utf8')) as { demo: { params: unknown; messages: Messages } }
const brightnessStep = parse(readFileSync('src/content/steps/brightness-for-print.yaml', 'utf8')) as typeof step

const PLACEHOLDER = /\{([^{}\s]+)\}/g

/** The text of `key` in `lang`, filled as the host fills it. */
function text(lang: Lang, key: string, vars: Record<string, string | number> = {}, messages = step.demo.messages): string {
  const message = messages[key]
  if (!message) throw new Error(`no message "${key}"`)
  return message[lang].replace(PLACEHOLDER, (_, name: string) => {
    if (!Object.hasOwn(vars, name)) throw new Error(`no value for "{${name}}" in "${key}"`)
    return String(vars[name])
  })
}

/**
 * An environment like the host's: the real controls, a store in memory, the
 * step's messages, and a language switch that refreshes the controls and then redraws.
 */
function harness(store: LearnerStore = createStore(null), lesson = step) {
  let lang: Lang = 'sv'
  const refreshable: { refresh(): void }[] = []
  // Every call of the readout's `set`, with its text and its figure.
  const readoutCalls: { text: string; figure: string | undefined }[] = []
  // As the host does, readouts announce their changes once the demonstration has mounted.
  const readouts: ReturnType<DemoEnv['readout']>[] = []
  const keep = <C extends { refresh(): void }>(part: C): C => {
    refreshable.push(part)
    return part
  }
  const env: DemoEnv = {
    slider: (options) => keep(createSlider(options)),
    segmented: (options) => keep(createSegmented(options)),
    readout: (label) => {
      const readout = keep(createReadout(label))
      readouts.push(readout)
      const set = readout.set
      readout.set = (text, figure) => {
        readoutCalls.push({ text, figure })
        set(text, figure)
      }
      return readout
    },
    reset: (label, onReset) => keep(createReset(label, onReset)),
    toggle: (options) => keep(createSwitch(options)),
    button: (label, onClick) => keep(createButton(label, onClick)),
    note: (label) => keep(createNote(label)),
    keep,
    fail: vi.fn(),
    stepHref: (id) => `/step/${id}/`,
    get lang() {
      return lang
    },
    t: (key, vars) => text(lang, key, vars, lesson.demo.messages),
    shared: (key) => {
      throw new Error(`the paper test uses no shared text, asked for demo.${key}`)
    },
    format: (n, digits) => n.toFixed(digits ?? 3),
    reducedMotion: false,
    store,
    asset: (path) => path,
    interacted: vi.fn(),
    setSimulation: vi.fn(),
    announce: vi.fn(),
    signal: new AbortController().signal,
  }
  const stage = document.createElement('div')
  const controls = document.createElement('div')
  const caption = document.createElement('div')
  document.body.append(stage, controls, caption)
  const { redraw } = paperTest.mount({ stage, controls, caption }, meta.params.parse(lesson.demo.params), env)
  for (const readout of readouts) readout.announceChanges()
  return {
    env,
    store,
    stage,
    controls,
    input: controls.querySelector<HTMLInputElement>('input[type="range"]')!,
    save: () => [...controls.querySelectorAll('button')].find((b) => b.textContent === text(lang, 'save', {}, lesson.demo.messages))!.click(),
    brighter: () => [...controls.querySelectorAll('button')].find((b) => b.textContent === text(lang, 'brighter', {}, lesson.demo.messages))!,
    result: () => controls.querySelector('output')!.textContent,
    readout: () => controls.querySelector<HTMLElement>('.readout')!,
    lastReadoutCall: () => readoutCalls.at(-1),
    switchTo(next: Lang) {
      lang = next
      for (const part of refreshable) part.refresh()
      redraw()
    },
  }
}

/** Moves the range input to `v` as a drag does, then releases it. */
function dragTo(input: HTMLInputElement, v: number): void {
  input.value = String(v)
  input.dispatchEvent(new Event('input'))
  input.dispatchEvent(new Event('change'))
}

// happy-dom draws nothing: each canvas gets a context that records its fills.
let fills: string[]
beforeEach(() => {
  fills = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function () {
    const context = {
      fillStyle: '',
      setTransform() {},
      fillRect() {
        fills.push(context.fillStyle)
      },
    }
    return context as unknown as CanvasRenderingContext2D
  } as unknown as HTMLCanvasElement['getContext'])
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('matchLevel', () => {
  it('is the linear light of the encoded grey', () => {
    expect(matchLevel(0.5)).toBeCloseTo(0.21404114, 8)
    expect(matchLevel(1)).toBe(1)
  })
})

describe('describeMatch', () => {
  it('rounds the ratio of screen white to paper to a whole number', () => {
    expect(describeMatch(0.3931, false)).toEqual({ key: 'result.times', times: 3 })
    expect(describeMatch(0.5, false)).toEqual({ key: 'result.times', times: 2 })
  })

  it('calls a ratio under 1.5 close and one of 8 or more many times', () => {
    expect(describeMatch(0.7, false)).toEqual({ key: 'result.close' })
    expect(describeMatch(0.1, false)).toEqual({ key: 'result.many-times' })
    expect(describeMatch(1 / 8, false)).toEqual({ key: 'result.many-times' })
    expect(describeMatch(1 / 1.5, false)).toEqual({ key: 'result.times', times: 2 })
  })

  it('says only that the paper is at least as bright when it is brighter than the screen', () => {
    expect(describeMatch(1, true)).toEqual({ key: 'result.screen-dimmer' })
  })
})

describe('the paper test', () => {
  it('draws one grey patch at the start value and shows the conditions before any use', () => {
    const { stage, controls, env, readout } = harness()
    expect(stage.querySelectorAll('canvas')).toHaveLength(1)
    expect(readout().hidden).toBe(true)
    expect(fills.at(-1)).toBe('rgb(255 255 255)')
    expect(controls.textContent).toContain(text('sv', 'conditions'))
    expect(env.interacted).not.toHaveBeenCalled()
  })

  it('updates the patch on drag and saves only when the learner confirms the match', () => {
    const { input, store, env, result, readout, save } = harness()
    input.value = '0.66'
    input.dispatchEvent(new Event('input'))
    expect(fills.at(-1)).toBe(`rgb(${Math.round(0.66 * 255)} ${Math.round(0.66 * 255)} ${Math.round(0.66 * 255)})`)
    expect(env.interacted).toHaveBeenCalled()
    expect(store.get().paperTest).toBeUndefined()

    input.dispatchEvent(new Event('change'))
    expect(store.get().paperTest).toBeUndefined()
    save()
    const stored = store.get().paperTest!
    expect(stored.level).toBeCloseTo(0.3931, 4)
    expect(stored.brighterThanScreen).toBe(false)
    expect(Number.isNaN(Date.parse(stored.takenAt))).toBe(false)
    expect(result()).toBe(text('sv', 'result.times', { times: 3 }))
    expect(readout().hidden).toBe(false)
    expect(env.announce).not.toHaveBeenCalled()
  })

  it('can confirm a match at the initial white patch without moving the slider', () => {
    const { store, save, result } = harness()
    save()
    expect(store.get().paperTest).toMatchObject({ level: 1, brighterThanScreen: false })
    expect(result()).toBe(text('sv', 'result.close'))
  })

  it('opens the brightness adjustment at screen white and leaves an earlier match intact until saving', () => {
    const store = createStore(null)
    const previous = { level: 0.3931, brighterThanScreen: false, takenAt: '2026-12-09T00:00:00.000Z' }
    store.update({ paperTest: previous })
    const { input, save, switchTo } = harness(store, brightnessStep)
    expect(input.value).toBe('1')
    expect(fills.at(-1)).toBe('rgb(255 255 255)')
    dragTo(input, 0.9)
    switchTo('en')
    expect(input.value).toBe('0.9')
    expect(store.get().paperTest).toEqual(previous)
    save()
    expect(store.get().paperTest).toMatchObject({ brighterThanScreen: false })
    expect(store.get().paperTest!.level).toBeCloseTo(0.787412, 6)
  })

  it('never shows a decimal for a match at the bottom of the slider', () => {
    const { input, result, save } = harness()
    dragTo(input, 0.2)
    save()
    expect(result()).toBe(text('sv', 'result.many-times'))
    expect(result()).not.toMatch(/\d/)
  })

  it('stores full screen white and says so when the paper is brighter even at full brightness', () => {
    const { input, store, brighter, result, env } = harness()
    dragTo(input, 0.5)
    brighter().click()
    expect(store.get().paperTest).toMatchObject({ level: 1, brighterThanScreen: true })
    expect(result()).toBe(text('sv', 'result.screen-dimmer'))
    expect(input.value).toBe('1')
    expect(fills.at(-1)).toBe('rgb(255 255 255)')
    expect(env.interacted).toHaveBeenCalled()
  })

  it('shows the stored result again, at the stored match, when it is mounted again', () => {
    const store = createStore(null)
    const first = harness(store)
    dragTo(first.input, 0.66)
    first.save()
    document.body.innerHTML = ''

    const again = harness(store)
    expect(again.readout().hidden).toBe(false)
    expect(again.input.value).toBe('0.66')
    expect(again.result()).toBe(text('sv', 'result.times', { times: 3 }))
    expect(fills.at(-1)).toBe(`rgb(${Math.round(0.66 * 255)} ${Math.round(0.66 * 255)} ${Math.round(0.66 * 255)})`)
  })

  it('without a stored result, sets no text while mounting, so that the first result taken is the readout\'s first and announced', () => {
    const { controls, input, result, lastReadoutCall, save } = harness()
    expect(lastReadoutCall()).toBeUndefined()
    expect(controls.querySelector('output')!.getAttribute('aria-live')).toBe('polite')
    expect(result()).toBe('')
    dragTo(input, 0.66)
    save()
    expect(result()).toBe(text('sv', 'result.times', { times: 3 }))
  })

  it('keeps the lower bound while adjusting the patch and can explicitly replace it with an ordinary match', () => {
    const { input, store, brighter, result, save } = harness()
    brighter().click()
    expect(store.get().paperTest!.brighterThanScreen).toBe(true)
    dragTo(input, 0.66)
    expect(store.get().paperTest).toMatchObject({ level: 1, brighterThanScreen: true })
    save()
    expect(store.get().paperTest).toMatchObject({ brighterThanScreen: false })
    expect(store.get().paperTest!.level).toBeCloseTo(0.3931, 4)
    expect(result()).toBe(text('sv', 'result.times', { times: 3 }))
  })

  it('a new match replaces the stored one', () => {
    const { input, store, save } = harness()
    dragTo(input, 0.66)
    save()
    dragTo(input, 0.9)
    save()
    expect(store.get().paperTest!.level).toBeCloseTo(matchLevel(0.9), 8)
  })

  it('keeps the slider value after a language change and shows its texts in the new language', () => {
    const { input, switchTo, result, controls, brighter, save } = harness()
    dragTo(input, 0.66)
    save()
    switchTo('en')
    expect(input.value).toBe('0.66')
    expect(result()).toBe(text('en', 'result.times', { times: 3 }))
    expect(controls.textContent).toContain(text('en', 'conditions'))
    expect(controls.textContent).not.toContain(text('sv', 'conditions'))
    expect(brighter()).toBeDefined()
  })
  it('shows a match as a rounded number with the same number as a large figure', () => {
    const { input, lastReadoutCall, controls, save } = harness()
    dragTo(input, 0.66)
    save()
    expect(lastReadoutCall()).toEqual({ text: text('sv', 'result.times', { times: 3 }), figure: text('sv', 'result.figure', { times: 3 }) })
    expect(controls.querySelector('.readout-figure')!.textContent).toBe('≈3×')
  })

  it('passes no figure for a result that is not a number', () => {
    const { input, lastReadoutCall, brighter, save } = harness()
    dragTo(input, 0.2)
    save()
    expect(lastReadoutCall()).toEqual({ text: text('sv', 'result.many-times'), figure: undefined })
    dragTo(input, 1)
    save()
    expect(lastReadoutCall()).toEqual({ text: text('sv', 'result.close'), figure: undefined })
    dragTo(input, 0.66)
    brighter().click()
    expect(lastReadoutCall()).toEqual({ text: text('sv', 'result.screen-dimmer'), figure: undefined })
  })

  it('puts the slider first in the panel, directly under the stage, then the button, the result and the conditions', () => {
    const { controls, input, brighter, readout } = harness()
    const parts = [...controls.children]
    expect(parts).toHaveLength(5)
    expect(parts[0]!.contains(input)).toBe(true)
    expect(parts[1]!.textContent).toBe(text('sv', 'save'))
    expect(parts[2]).toBe(brighter())
    expect(parts[3]).toBe(readout())
    expect(parts[4]!.matches('p.note')).toBe(true)
  })

  it('states the conditions in a note, which follows the language', () => {
    const { controls, switchTo } = harness()
    const note = controls.querySelector('p.note')!
    expect(note.textContent).toBe(text('sv', 'conditions'))
    switchTo('en')
    expect(note.textContent).toBe(text('en', 'conditions'))
  })
})
