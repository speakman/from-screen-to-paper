import { paintColour, paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import type { KelvinParams } from './meta'
import { lightXy, SCREEN_WHITE_K, sheetRgb } from '../../ui/illuminant-sheet'

const kelvin: Demo<KelvinParams> = {
  mount({ stage, controls }, _params, env) {
    const sheet = paintSurface(300, 204, () => env.t('alt'))
    stage.append(sheet.el)
    const result = env.readout(() => env.t('result'))
    const number = (kelvin: number) => env.t('value', { kelvin: env.format(kelvin) })
    const draw = (kelvin: number): void => {
      sheet.ctx.fillStyle = paintColour(sheetRgb(kelvin))
      sheet.ctx.fillRect(0, 0, sheet.el.width, sheet.el.height)
    }
    const report = (kelvin: number): void => {
      const [x, y] = lightXy(kelvin)
      result.set(env.t('reading', { kelvin: env.format(kelvin), x: env.format(x, 4), y: env.format(y, 4) }))
    }
    const control = env.slider({
      min: 2000, max: 10000, step: 1, value: SCREEN_WHITE_K,
      label: () => env.t('temperature'),
      decrease: () => env.t('lower'),
      increase: () => env.t('higher'),
      format: number,
      stops: [2700, 5000, 6500].map((value) => ({ value, label: () => number(value) })),
      onInput(value) {
        env.interacted()
        draw(value)
      },
      onCommit: report,
    })
    controls.append(control.el, result.el)
    const redraw = (): void => {
      sheet.refresh()
      draw(control.value)
      report(control.value)
    }
    redraw()
    return { redraw }
  },
}
export default kelvin
