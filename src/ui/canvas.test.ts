import { describe, expect, it, vi } from 'vitest'
import { fitCanvas } from './canvas'

function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.getBoundingClientRect = () => ({ width, height }) as DOMRect
  const setTransform = vi.fn()
  const context = { setTransform } as unknown as CanvasRenderingContext2D
  const getContext = vi.fn(() => context)
  canvas.getContext = getContext as unknown as HTMLCanvasElement['getContext']
  return { canvas, context, setTransform, getContext }
}

describe('fitCanvas', () => {
  it('sizes the backing store to the shown size times the pixel ratio, at most 2 by default', () => {
    vi.stubGlobal('devicePixelRatio', 3)
    const { canvas, context, setTransform, getContext } = canvasOf(150.4, 100)
    expect(fitCanvas(canvas)).toBe(context)
    expect([canvas.width, canvas.height]).toEqual([301, 200])
    expect(setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0)
    // The default colour space, sRGB: no options are passed.
    expect(getContext).toHaveBeenCalledWith('2d')
    vi.unstubAllGlobals()
  })

  it('honours a lower cap and a ratio below it', () => {
    vi.stubGlobal('devicePixelRatio', 3)
    const a = canvasOf(100, 50)
    fitCanvas(a.canvas, 1)
    expect([a.canvas.width, a.canvas.height]).toEqual([100, 50])
    vi.stubGlobal('devicePixelRatio', 1.5)
    const b = canvasOf(100, 50)
    fitCanvas(b.canvas)
    expect([b.canvas.width, b.canvas.height]).toEqual([150, 75])
    expect(b.setTransform).toHaveBeenCalledWith(1.5, 0, 0, 1.5, 0, 0)
    vi.unstubAllGlobals()
  })

  it('fails loudly when the browser gives no 2D context', () => {
    const { canvas, getContext } = canvasOf(10, 10)
    getContext.mockReturnValue(null as unknown as CanvasRenderingContext2D)
    expect(() => fitCanvas(canvas)).toThrow(/2D/)
  })
})
