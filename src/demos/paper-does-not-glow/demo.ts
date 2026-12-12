import type { Vec3 } from '../../colour/spaces'
import { paper, paperWhite, printXyz } from '../../print/model'
import { illuminant, litPrint } from '../../print/patches'
import { patchView } from '../print-view'
import type { Demo } from '../types'
import type { PaperNeedsLightParams } from './meta'
import { paintColour, paintSurface } from '../../ui/illustration'

// A neutral four-tone landscape, drawn in both frames.
const tones = [0.04, 0.14, 0.35, 0.72]
const screenLevels = [0.7, 0.36, 0.15, 0.04]

function landscape(ctx: CanvasRenderingContext2D, colours: Vec3[]): void {
  ctx.fillStyle = paintColour(colours[0]!)
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  const shapes = [
    [[0, 92], [57, 48], [95, 78], [149, 30], [240, 98]],
    [[0, 113], [72, 78], [111, 92], [190, 70], [240, 95]],
    [[0, 136], [58, 110], [94, 123], [171, 106], [240, 116]],
  ] as const
  shapes.forEach(([first, ...points], i) => {
    ctx.fillStyle = paintColour(colours[i + 1]!)
    ctx.beginPath()
    ctx.moveTo(first[0], first[1])
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.lineTo(240, 160)
    ctx.lineTo(0, 160)
    ctx.fill()
  })
}

const lamp: Demo<PaperNeedsLightParams> = {
  mount({ stage, controls, caption }, params, env) {
    const stock = paper(params.paper)
    const white = paperWhite(stock, illuminant)
    let level: number
    const colours = tones.map((amount) => printXyz(stock, [amount, amount, amount], illuminant))
    const screen = paintSurface(240, 160, () => env.t('screen.alt'))
    const print = paintSurface(240, 160, () => env.t('print.alt'))
    const frames = document.createElement('div')
    frames.className = 'frames'
    frames.append(screen.el, print.el)
    stage.append(frames)
    landscape(screen.ctx, screenLevels.map((value) => [value, value, value]))
    const screenLabel = document.createElement('p')
    const printLabel = document.createElement('p')
    caption.append(screenLabel, printLabel)

    const result = env.readout(() => env.t('result'))
    const reading = (value: number) => env.t('level', { percent: env.format(value * 100) })
    const draw = (value: number): void => landscape(print.ctx, colours.map((xyz) => litPrint(xyz, white, level, value)))
    const slider = env.slider({
      min: 0, max: 1, step: 0.05, value: 1,
      label: () => env.t('lamp'),
      decrease: () => env.t('less'),
      increase: () => env.t('more'),
      format: reading,
      stops: [{ value: 0, label: () => env.t('off') }, { value: 0.25, label: () => env.t('quarter') }, { value: 1, label: () => env.t('full') }],
      onInput(value) {
        env.interacted()
        draw(value)
      },
      onCommit(value) { result.set(reading(value)) },
    })
    controls.append(slider.el, result.el)
    level = patchView(env, controls)(white)
    env.setSimulation(true)
    const redraw = (): void => {
      screen.refresh()
      print.refresh()
      screenLabel.textContent = env.t('screen')
      printLabel.textContent = env.t('print')
      draw(slider.value)
      result.set(reading(slider.value))
    }
    redraw()
    return { redraw }
  },
}
export default lamp
