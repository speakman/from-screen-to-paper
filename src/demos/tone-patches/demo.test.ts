import { expect, it, vi } from 'vitest'
import { createReadout } from '../../ui/readout'
import { createReset } from '../../ui/reset'
import { createSegmented } from '../../ui/segmented'
import { createSlider } from '../../ui/slider'
import type { DemoEnv } from '../types'
import demo, { patchValue } from './demo'

it('uses exact four-level steps outward from black or white', () => {
  const indices = Array.from({ length: 9 }, (_, i) => i)
  expect(indices.map(i => patchValue(false, i))).toEqual([0, 4, 8, 12, 16, 20, 24, 28, 32])
  expect(indices.map(i => patchValue(true, i))).toEqual([255, 251, 247, 243, 239, 235, 231, 227, 223])
})

it('marks a patch when the range changes and clears it when the field changes', () => {
  const fillRect = vi.fn()
  const mock = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue({ fillRect } as unknown as CanvasRenderingContext2D)
  try {
    const stage = document.createElement('div')
    const controls = document.createElement('div')
    const env: Partial<DemoEnv> = {
      slider: createSlider,
      segmented: createSegmented,
      readout: createReadout,
      reset: createReset,
      keep: (part) => part,
      t: (key, vars) => vars ? `${key} ${vars.n}` : key,
      shared: (key) => key,
      signal: new AbortController().signal,
      interacted: vi.fn(),
      fail: vi.fn(),
    }
    demo.mount({ stage, controls, caption: document.createElement('div') }, {}, env as DemoEnv)
    const readout = controls.querySelector('output')!
    const slider = controls.querySelector('input')!
    expect(readout.textContent).toBe('unselected')

    slider.value = '8'
    slider.dispatchEvent(new Event('input'))
    expect(fillRect).toHaveBeenCalledWith(306, 306, 4, 4)
    slider.dispatchEvent(new Event('change'))
    expect(readout.textContent).toBe('far 32')

    fillRect.mockClear()
    controls.querySelector<HTMLButtonElement>('[data-option="light"]')!.click()
    expect(fillRect).not.toHaveBeenCalledWith(306, 306, 4, 4)
    expect(readout.textContent).toBe('unselected')
    expect(slider.value).toBe('0')
  } finally {
    mock.mockRestore()
  }
})
