import { sheetRgb } from '../../ui/illuminant-sheet'
import { paintColour, paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import type { WarmthParams } from './meta'
import { redAt } from './red'

const warmth: Demo<WarmthParams> = {
  mount({ stage, controls, caption }, _params, env) {
    const red = paintSurface(200, 190, () => env.t('red.alt'))
    const paper = paintSurface(200, 190, () => env.t('paper.alt'))
    const frames = document.createElement('div')
    frames.className = 'frames'
    frames.append(red.el, paper.el)
    stage.append(frames)
    const redLabel = document.createElement('p')
    const lampsLabel = document.createElement('p')
    caption.append(redLabel, lampsLabel)

    paper.ctx.fillStyle = paintColour(sheetRgb(3000))
    paper.ctx.fillRect(0, 0, 200, 91)
    paper.ctx.fillStyle = '#777'
    paper.ctx.fillRect(0, 91, 200, 8)
    paper.ctx.fillStyle = paintColour(sheetRgb(8000))
    paper.ctx.fillRect(0, 99, 200, 91)

    const result = env.readout(() => env.t('result'))
    const draw = (value: number): void => {
      red.ctx.fillStyle = paintColour(redAt(value))
      red.ctx.fillRect(0, 0, 200, 190)
    }
    const report = (value: number): void => {
      result.set(env.t('reading', { hue: env.format(29 + value) }))
    }
    const shift = env.slider({
      min: -20, max: 20, step: 1, value: 0,
      label: () => env.t('hue'),
      decrease: () => env.t('cooler'),
      increase: () => env.t('warmer'),
      format: (value) => env.t('shift', { value: env.format(value) }),
      onInput(value) {
        env.interacted()
        draw(value)
      },
      onCommit: report,
    })
    controls.append(shift.el, result.el)
    const redraw = (): void => {
      red.refresh()
      paper.refresh()
      redLabel.textContent = env.t('red')
      lampsLabel.textContent = env.t('lamps')
      draw(shift.value)
      report(shift.value)
    }
    redraw()
    return { redraw }
  },
}
export default warmth
