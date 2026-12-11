import type { Demo } from '../types'
import type { PrintSizeParams } from './meta'

const target = 300
const sizes = [4000, 6000, 8000] as const
const initialPixels = '6000'
const initialLength = 30
const maxLength = 100

export function pixelsPerInch(pixels: number, lengthCm: number): number {
  return pixels * 2.54 / lengthCm
}

export function meetsTarget(ppi: number): boolean {
  return ppi >= target
}

const demo: Demo<PrintSizeParams> = {
  mount({ stage, controls, caption }, _params, env) {
    const canvas = document.createElement('canvas')
    canvas.width = 352
    canvas.height = 232
    canvas.style.cssText = 'display:block;width:100%;height:auto'
    canvas.setAttribute('role', 'img')
    stage.append(canvas)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Missing 2D context')
    const ctx = context
    const label = document.createElement('span')
    caption.append(label)
    let shown = initialLength
    let committed = shown
    const lengthText = (value: number) => env.t('length.value', { cm: env.format(value, 0) })
    const result = env.readout(() => env.t('resolution'))

    const pixels = env.segmented({
      options: sizes.map(value => ({
        id: String(value),
        label: () => env.t('pixels.value', { pixels: env.format(value, 0) }),
      })),
      value: initialPixels,
      label: () => env.t('pixels'),
      onChange() {
        env.interacted()
        redraw()
      },
    })
    const length = env.slider({
      min: 10, max: maxLength, step: 1, value: initialLength,
      label: () => env.t('length'),
      decrease: () => env.t('length.decrease'),
      increase: () => env.t('length.increase'),
      format: lengthText,
      onInput(value) {
        shown = value
        env.interacted()
        draw()
      },
      onCommit(value) {
        committed = value
        report()
      },
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      pixels.value = initialPixels
      length.value = shown = committed = initialLength
      env.interacted()
      redraw()
    })
    controls.append(pixels.el, length.el, result.el, reset.el)

    function draw(): void {
      const width = 307 * shown / maxLength
      const height = width * 2 / 3
      const x = (canvas.width - width) / 2
      const y = (canvas.height - height) / 2
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#e6e6e6'
      ctx.fillRect(x, y, width, height)
      ctx.strokeStyle = '#4d4d4d'
      ctx.lineWidth = 2
      ctx.strokeRect(x, y, width, height)
      ctx.beginPath()
      ctx.moveTo(x, y + height + 8)
      ctx.lineTo(x + width, y + height + 8)
      ctx.moveTo(x, y + height + 5)
      ctx.lineTo(x, y + height + 11)
      ctx.moveTo(x + width, y + height + 5)
      ctx.lineTo(x + width, y + height + 11)
      ctx.stroke()
    }
    function report(): void {
      const ppi = pixelsPerInch(Number(pixels.value), committed)
      const verdict = env.t(meetsTarget(ppi) ? 'verdict.pass' : 'verdict.below')
      label.textContent = lengthText(committed)
      result.set(env.t('resolution.value', { ppi: env.format(ppi, 0), verdict }))
    }
    function redraw(): void {
      canvas.setAttribute('aria-label', env.t('diagram'))
      draw()
      report()
    }
    redraw()
    return { redraw }
  },
}
export default demo
