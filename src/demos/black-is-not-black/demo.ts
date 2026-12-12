import { paper, paperWhite } from '../../print/model'
import { illuminant, litPrint } from '../../print/patches'
import { paintColour, paintSurface } from '../../ui/illustration'
import { patchView } from '../print-view'
import type { Demo } from '../types'
import { densityReading } from './density'
import type { BlackIsNotBlackParams } from './meta'

const printBlack: Demo<BlackIsNotBlackParams> = {
  mount({ stage, controls }, params, env) {
    const stock = paper(params.paper)
    const white = paperWhite(stock, illuminant)
    let level: number
    const chart = paintSurface(300, 176, () => env.t('diagram'))
    stage.append(chart.el)
    const result = env.readout(() => env.t('result'))
    let layers = 0
    const draw = (): void => {
      chart.refresh()
      const { xyz, reflectance, density } = densityReading(stock, layers / params.layers)
      const { ctx } = chart
      ctx.fillStyle = paintColour(litPrint(xyz, white, level))
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      const percent = env.format(Number((reflectance * 100).toPrecision(1)))
      result.set(
        env.t('reading', { layers: env.format(layers), total: env.format(params.layers), percent, density: env.format(density, 2) }),
        env.t('figure', { percent }),
      )
    }
    const next = env.button(() => env.t('add'), () => {
      layers++
      next.el.disabled = layers === params.layers
      env.interacted()
      draw()
      if (next.el.disabled && document.activeElement === next.el) reset.el.focus()
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      layers = 0
      next.el.disabled = false
      env.interacted()
      draw()
    })
    const buttons = document.createElement('div')
    buttons.style.cssText = 'display:flex;flex-wrap:wrap;gap:var(--s-2);'
    buttons.append(next.el, reset.el)
    controls.append(buttons, result.el)
    level = patchView(env, controls)(white)
    env.setSimulation(true)
    draw()
    return { redraw: draw }
  },
}
export default printBlack
