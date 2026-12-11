import { afterEach, expect, it, vi } from 'vitest'
import { createReadout } from '../../ui/readout'
import { createSegmented } from '../../ui/segmented'
import type { DemoEnv } from '../types'
import demo from './demo'

afterEach(() => vi.restoreAllMocks())

it('draws and selects the photographic dye layers in surface-to-base order', () => {
  const rows: string[] = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    return {
      canvas: this,
      fillRect(this: CanvasRenderingContext2D) { if (this.canvas.height === 192) rows.push(String(this.fillStyle)) },
      strokeRect() {},
      beginPath() {},
      arc() {},
      fill() {},
    } as unknown as CanvasRenderingContext2D
  } as unknown as typeof HTMLCanvasElement.prototype.getContext)

  const stage = document.createElement('div')
  const controls = document.createElement('div')
  const caption = document.createElement('div')
  const env = {
    readout: createReadout,
    segmented: createSegmented,
    t: (key) => key,
    interacted() {},
    signal: new AbortController().signal,
  } satisfies Partial<DemoEnv> as DemoEnv
  demo.mount({ stage, controls, caption }, {}, env)

  const layerButtons = [...controls.querySelectorAll('button')].slice(0, 4)
  expect(layerButtons.map((button) => button.dataset.option)).toEqual(['cyan', 'magenta', 'yellow', 'photo-base'])
  expect(rows).toEqual(['#2a94a9', '#a93275', '#edc253', '#eee'])
  expect(controls.querySelector('output')!.textContent).toBe('cyan.detail')

  const diagram = stage.querySelector('canvas')!
  diagram.getBoundingClientRect = () => ({ top: 0, height: 192 }) as DOMRect
  diagram.dispatchEvent(new MouseEvent('click', { clientY: 120 }))
  expect(layerButtons[2]!.getAttribute('aria-checked')).toBe('true')
  expect(controls.querySelector('output')!.textContent).toBe('yellow.detail')
})
