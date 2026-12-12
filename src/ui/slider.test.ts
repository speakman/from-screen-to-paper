import { describe, expect, it } from 'vitest'
import { createSlider } from './slider'

const click = (element: Element) => (element as HTMLElement).click()
const names = { decrease: () => 'Less', increase: () => 'More' }

describe('createSlider', () => {
  it('steps up and down with the buttons, clamps at the ends and reports each change once', () => {
    const seen: number[] = []
    const s = createSlider({ min: 0, max: 1, step: 0.25, value: 0.5, label: () => 'L', ...names, onInput: (v) => seen.push(v) })
    click(s.el.querySelector('[data-step="up"]')!)
    expect(s.value).toBe(0.75)
    click(s.el.querySelector('[data-step="up"]')!)
    click(s.el.querySelector('[data-step="up"]')!)
    expect(s.value).toBe(1) // clamps
    click(s.el.querySelector('[data-step="down"]')!)
    expect(s.value).toBe(0.75)
    expect(seen).toEqual([0.75, 1, 0.75])
  })

  it('re-reads its label on refresh', () => {
    let name = 'A'
    const r = createSlider({ min: 0, max: 1, step: 1, value: 0, label: () => name, visibleLabel: true, ...names, onInput() {} })
    expect(r.el.querySelector('input')!.getAttribute('aria-label')).toBe('A')
    expect(r.el.querySelector('.slider-name')!.textContent).toBe('A')
    name = 'B'
    r.refresh()
    expect(r.el.querySelector('input')!.getAttribute('aria-label')).toBe('B')
    expect(r.el.querySelector('.slider-name')!.textContent).toBe('B')
  })

  it('is a native range input between a minus and a plus button', () => {
    const s = createSlider({ min: 0, max: 10, step: 2, value: 4, label: () => 'L', ...names, onInput() {} })
    const input = s.el.querySelector('input')!
    expect(input.type).toBe('range')
    expect([input.min, input.max, input.step, input.value]).toEqual(['0', '10', '2', '4'])
    const parts = [...s.el.querySelectorAll('[data-step], input')].map((e) => e.getAttribute('data-step') ?? 'input')
    expect(parts).toEqual(['down', 'input', 'up'])
  })

  it('reports dragging through onInput and the release through onCommit', () => {
    const inputs: number[] = []
    const commits: number[] = []
    const s = createSlider({
      min: 0,
      max: 1,
      step: 0.1,
      value: 0,
      label: () => 'L', ...names,
      onInput: (v) => inputs.push(v),
      onCommit: (v) => commits.push(v),
    })
    const input = s.el.querySelector('input')!
    input.value = '0.3'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(inputs).toEqual([0.3])
    expect(commits).toEqual([])
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(commits).toEqual([0.3])
    expect(s.value).toBe(0.3)
  })

  it('commits a button step at once, and keeps decimal steps exact', () => {
    const commits: number[] = []
    const s = createSlider({ min: 0, max: 1, step: 0.1, value: 0.2, label: () => 'L', ...names, onInput() {}, onCommit: (v) => commits.push(v) })
    click(s.el.querySelector('[data-step="up"]')!)
    expect(s.value).toBe(0.3)
    expect(commits).toEqual([0.3])
  })

  it('commits a tap even without change, and does not commit twice when change also fires', () => {
    const commits: number[] = []
    const slider = createSlider({
      min: 0, max: 10, step: 1, value: 0, label: () => 'L', ...names,
      onInput() {}, onCommit: (v) => commits.push(v),
    })
    const input = slider.el.querySelector('input')!
    input.value = '5'
    input.dispatchEvent(new Event('input'))
    input.click()
    expect(commits).toEqual([5])
    input.dispatchEvent(new Event('change'))
    expect(commits).toEqual([5])
  })

  const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
  const rangeWithCommits = () => {
    const commits: number[] = []
    const slider = createSlider({
      min: 0, max: 10, step: 1, value: 0, label: () => 'L', ...names,
      onInput() {}, onCommit: (v) => commits.push(v),
    })
    return { slider, input: slider.el.querySelector('input')!, commits }
  }
  const nativeInput = (input: HTMLInputElement, value: string) => {
    input.value = value
    input.dispatchEvent(Object.defineProperty(new Event('input'), 'isTrusted', { value: true }))
  }

  it('commits a touch release with no change or click, including a late final input', async () => {
    const { input, commits } = rangeWithCommits()
    input.dispatchEvent(new TouchEvent('touchstart'))
    nativeInput(input, '3')
    input.dispatchEvent(new Event('change'))
    await settle()
    expect(commits).toEqual([])

    input.dispatchEvent(new TouchEvent('touchend'))
    nativeInput(input, '5')
    await settle()
    input.dispatchEvent(new Event('change'))
    input.click()
    expect(commits).toEqual([5])
  })

  it('commits an input-only native tap even if the release fallback already ran', async () => {
    const { input, commits } = rangeWithCommits()
    input.dispatchEvent(new TouchEvent('touchstart'))
    input.dispatchEvent(new TouchEvent('touchend'))
    await settle()
    expect(commits).toEqual([])

    nativeInput(input, '5')
    await settle()
    expect(commits).toEqual([5])
  })

  it('commits a pointer drag on release outside the range', async () => {
    const { input, commits } = rangeWithCommits()
    input.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 }))
    nativeInput(input, '5')
    await settle()
    expect(commits).toEqual([])

    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }))
    await settle()
    expect(commits).toEqual([5])
  })

  it('discards pending commits on cancellation and reset', async () => {
    const { slider, input, commits } = rangeWithCommits()
    input.dispatchEvent(new TouchEvent('touchstart'))
    nativeInput(input, '3')
    input.dispatchEvent(new TouchEvent('touchcancel'))
    input.dispatchEvent(new Event('change'))
    nativeInput(input, '5')
    slider.value = 0
    await settle()
    input.dispatchEvent(new Event('change'))
    expect(commits).toEqual([])
  })

  it('formats the value for assistive technology and follows the language on refresh', () => {
    let unit = 'procent'
    const s = createSlider({
      min: 0,
      max: 1,
      step: 0.5,
      value: 0.5,
      label: () => 'L', ...names,
      format: (v) => `${v * 100} ${unit}`,
      onInput() {},
    })
    const input = s.el.querySelector('input')!
    expect(input.getAttribute('aria-valuetext')).toBe('50 procent')
    click(s.el.querySelector('[data-step="up"]')!)
    expect(input.getAttribute('aria-valuetext')).toBe('100 procent')
    unit = 'percent'
    s.refresh()
    expect(input.getAttribute('aria-valuetext')).toBe('100 percent')
  })

  it('jumps to a stop, marks the stop it is on and relabels the stops on refresh', () => {
    const seen: number[] = []
    let lang = 'sv'
    const s = createSlider({
      min: 0,
      max: 1,
      step: 0.25,
      value: 0,
      label: () => 'L', ...names,
      stops: [
        { value: 0, label: () => (lang === 'sv' ? 'Av' : 'Off') },
        { value: 1, label: () => (lang === 'sv' ? 'Full' : 'Full on') },
      ],
      onInput: (v) => seen.push(v),
    })
    const stops = [...s.el.querySelectorAll<HTMLButtonElement>('button[data-stop]')]
    expect(stops.map((b) => b.textContent)).toEqual(['Av', 'Full'])
    expect(stops.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false'])
    click(stops[1]!)
    expect(s.value).toBe(1)
    expect(seen).toEqual([1])
    expect(stops.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
    lang = 'en'
    s.refresh()
    expect(stops.map((b) => b.textContent)).toEqual(['Off', 'Full on'])
  })

  it('names its step buttons, follows the language on refresh and hides the glyphs', () => {
    let lang = 'sv'
    const s = createSlider({
      min: 0,
      max: 1,
      step: 0.5,
      value: 0,
      label: () => 'L',
      decrease: () => (lang === 'sv' ? 'Mörkare' : 'Darker'),
      increase: () => (lang === 'sv' ? 'Ljusare' : 'Lighter'),
      onInput() {},
    })
    const down = s.el.querySelector('[data-step="down"]')!
    const up = s.el.querySelector('[data-step="up"]')!
    expect([down.getAttribute('aria-label'), up.getAttribute('aria-label')]).toEqual(['Mörkare', 'Ljusare'])
    lang = 'en'
    s.refresh()
    expect([down.getAttribute('aria-label'), up.getAttribute('aria-label')]).toEqual(['Darker', 'Lighter'])
    for (const [button, glyph] of [
      [down, '−'],
      [up, '+'],
    ] as const) {
      const mark = button.querySelector('[aria-hidden="true"]')!
      expect(mark.textContent).toBe(glyph)
      expect(button.textContent).toBe(glyph)
    }
  })

  it('takes a value set from outside without reporting it', () => {
    const seen: number[] = []
    const s = createSlider({ min: 0, max: 1, step: 0.25, value: 0.5, label: () => 'L', ...names, onInput: (v) => seen.push(v) })
    s.value = 2
    expect(s.value).toBe(1)
    expect(s.el.querySelector('input')!.value).toBe('1')
    expect(seen).toEqual([])
  })
  it('sets --fill on its range input to the share of the range up to the value, and follows every change', () => {
    const s = createSlider({ min: 0, max: 1, step: 0.25, value: 0.5, label: () => 'L', ...names, onInput() {} })
    const input = s.el.querySelector('input')!
    const fill = () => input.style.getPropertyValue('--fill')
    expect(fill()).toBe('50%')
    click(s.el.querySelector('[data-step="up"]')!)
    expect(fill()).toBe('75%')
    // An arrow key moves a range input and fires `input`, as here.
    input.value = '1'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(fill()).toBe('100%')
    s.value = 0
    expect(fill()).toBe('0%')
  })

  it('gives --fill as a plain percentage for a range that does not start at zero', () => {
    const s = createSlider({ min: 0.2, max: 1, step: 0.01, value: 0.66, label: () => 'L', ...names, onInput() {} })
    expect(s.el.querySelector('input')!.style.getPropertyValue('--fill')).toBe('57.5%')
  })
})
