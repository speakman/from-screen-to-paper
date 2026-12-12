// A native range input between a "−" and a "+" button, with optional stops
// (buttons under it that jump to a value). Dragging reports through `onInput`;
// the release, a button step and a stop also report through `onCommit`. The
// input carries `--fill`, the share of the range up to the value, which the
// styles use to fill the track up to the thumb.
import type { Text } from './text'

export interface SliderOptions {
  min: number
  max: number
  step: number
  value: number
  label: Text
  /** Show the name above the track when the task needs the controls distinguished. */
  visibleLabel?: boolean
  /** Names of the "−" and "+" buttons, such as "Darker" and "Lighter". */
  decrease: Text
  increase: Text
  /** The value in words, for assistive technology. */
  format?: (v: number) => string
  stops?: { value: number; label: Text }[]
  onInput(v: number): void
  onCommit?(v: number): void
}

export function createSlider(o: SliderOptions): { el: HTMLElement; value: number; refresh(): void } {
  // Rounding to 12 decimals removes the binary noise of decimal steps (0.1 + 0.2).
  const snap = (v: number): number => {
    const stepped = o.min + Math.round((v - o.min) / o.step) * o.step
    return Math.min(o.max, Math.max(o.min, Number(stepped.toFixed(12))))
  }

  const el = document.createElement('div')
  el.className = 'slider'
  const name = o.visibleLabel ? document.createElement('span') : undefined
  if (name) {
    name.className = 'slider-name'
    name.setAttribute('aria-hidden', 'true')
    el.append(name)
  }
  const row = document.createElement('div')
  row.className = 'slider-row'

  const stepButton = (direction: 'down' | 'up', glyph: string): HTMLButtonElement => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'slider-step'
    button.dataset.step = direction
    const mark = document.createElement('span')
    mark.setAttribute('aria-hidden', 'true')
    mark.textContent = glyph
    button.append(mark)
    return button
  }
  const down = stepButton('down', '−')
  const up = stepButton('up', '+')

  const input = document.createElement('input')
  input.type = 'range'
  input.min = String(o.min)
  input.max = String(o.max)
  input.step = String(o.step)
  row.append(down, input, up)
  el.append(row)

  const stops = (o.stops ?? []).map((stop) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.stop = String(stop.value)
    return { button, stop }
  })
  if (stops.length > 0) {
    const list = document.createElement('div')
    list.className = 'slider-stops'
    list.append(...stops.map(({ button }) => button))
    el.append(list)
  }

  let value = snap(o.value)
  let pendingCommit = false
  let pointer: PointerEvent | undefined
  let touching = false
  let commitTimer: ReturnType<typeof setTimeout> | undefined

  const show = (): void => {
    input.value = String(value)
    input.style.setProperty('--fill', `${Number((((value - o.min) / (o.max - o.min)) * 100).toFixed(4))}%`)
    if (o.format) input.setAttribute('aria-valuetext', o.format(value))
    for (const { button, stop } of stops) button.setAttribute('aria-pressed', String(snap(stop.value) === value))
  }

  /** Takes `next`; reports it when it differs from the current value. */
  const change = (next: number, commit: boolean): void => {
    const snapped = snap(next)
    if (snapped === value) return
    value = snapped
    show()
    pendingCommit = true
    o.onInput(value)
    if (commit) finish()
  }

  const finish = (): void => {
    if (!pendingCommit) return
    pendingCommit = false
    o.onCommit?.(value)
  }

  const held = (): boolean => touching || pointer !== undefined
  const clearCommitTimer = (): void => {
    clearTimeout(commitTimer)
    commitTimer = undefined
  }
  const finishWhenReleased = (): void => {
    if (!held()) finish()
  }
  const scheduleCommit = (): void => {
    if (held() || commitTimer !== undefined) return
    commitTimer = setTimeout(() => {
      commitTimer = undefined
      if (held()) return
      // The native value can settle after release on a touch device.
      change(Number(input.value), false)
      finish()
    }, 0)
  }
  const discardCommit = (): void => {
    clearCommitTimer()
    pendingCommit = false
  }
  const clearPointer = (): void => {
    pointer = undefined
    window.removeEventListener('pointerup', endPointer, true)
    window.removeEventListener('pointercancel', endPointer, true)
  }
  const endPointer = (event: PointerEvent): void => {
    if (event.pointerId !== pointer?.pointerId) return
    clearPointer()
    if (touching) return
    if (event.type === 'pointercancel') discardCommit()
    else scheduleCommit()
  }

  down.addEventListener('click', () => change(value - o.step, true))
  up.addEventListener('click', () => change(value + o.step, true))
  for (const { button, stop } of stops) button.addEventListener('click', () => change(stop.value, true))
  input.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointer !== undefined) return
    pointer = event
    window.addEventListener('pointerup', endPointer, true)
    window.addEventListener('pointercancel', endPointer, true)
  })
  // Some WebKit touch interactions omit change and click. Keep tracking the
  // touch even if the browser cancels its corresponding pointer sequence.
  input.addEventListener('touchstart', () => { touching = true }, { passive: true })
  input.addEventListener('touchend', (event) => {
    touching = event.targetTouches.length > 0
    if (!touching && pointer?.pointerType === 'touch') clearPointer()
    scheduleCommit()
  })
  input.addEventListener('touchcancel', (event) => {
    touching = event.targetTouches.length > 0
    if (!touching && pointer?.pointerType === 'touch') clearPointer()
    discardCommit()
  })
  input.addEventListener('input', (event) => {
    change(Number(input.value), false)
    if (event.isTrusted && pendingCommit) scheduleCommit()
  })
  input.addEventListener('change', finishWhenReleased)
  input.addEventListener('click', finishWhenReleased)

  const refresh = (): void => {
    const label = o.label()
    if (name) name.textContent = label
    input.setAttribute('aria-label', label)
    down.setAttribute('aria-label', o.decrease())
    up.setAttribute('aria-label', o.increase())
    for (const { button, stop } of stops) button.textContent = stop.label()
    show()
  }
  refresh()

  return {
    el,
    get value() {
      return value
    },
    /** Sets the value without reporting it, for example on reset. */
    set value(next: number) {
      discardCommit()
      value = snap(next)
      show()
    },
    refresh,
  }
}
