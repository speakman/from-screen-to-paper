/**
 * Sizes the canvas's backing store to its shown size times the device pixel
 * ratio (at most `maxDpr`) and scales the context so that drawing is in CSS
 * pixels. The context uses the default colour space, sRGB, for everyone.
 */
export function fitCanvas(canvas: HTMLCanvasElement, maxDpr = 2): CanvasRenderingContext2D {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
  const { width, height } = canvas.getBoundingClientRect()
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('fitCanvas: the browser gave no 2D context')
  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  return context
}
