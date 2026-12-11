import { WHITE_D65 } from '../../colour/adapt'
import { labToLch, xyzToLab } from '../../colour/lab'
import { mul, SRGB_TO_XYZ } from '../../colour/spaces'
import { paper } from '../../print/model'
import { paintColour, paintSurface } from '../paper-does-not-glow/paint'
import type { Demo } from '../types'
import { chartColours, lamps, spectra, type Lamp } from './chart'
import type { ViewingLightParams } from './meta'

type View = 'lamp' | 'screen'

const viewingLight: Demo<ViewingLightParams> = {
  mount({ stage, controls, caption }, params, env) {
    const stock = paper(params.paper)
    let lamp: Lamp = 'reference'
    let view: View = 'lamp'
    const chart = paintSurface(400, 290, () => env.t('alt'))
    const legend = document.createElement('p')
    caption.append(legend)
    stage.append(chart.el)
    const result = env.readout(() => env.t('result'))

    const redraw = (): void => {
      const { ctx } = chart
      chart.refresh()
      legend.textContent = env.t('legend')
      const colours = chartColours(stock, lamp, view)
      ctx.fillStyle = '#777'
      ctx.fillRect(0, 0, 400, 290)
      const spectrum = spectra[lamp]
      const max = Math.max(...spectrum)
      ctx.fillStyle = '#eee'
      ctx.fillRect(0, 0, 400, 100)
      ctx.beginPath()
      for (const [i, level] of spectrum.entries()) {
        const x = 9 + 382 * i / (spectrum.length - 1)
        const y = 90 - 80 * level / max
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = '#222'
      ctx.lineWidth = 3
      ctx.stroke()
      for (const [i, rgb] of Object.values(colours).entries()) {
        ctx.fillStyle = paintColour(rgb)
        ctx.fillRect((i % 4) * 102, 110 + 94 * Math.floor(i / 4), 94, 86)
      }
      const blueC = labToLch(xyzToLab(mul(SRGB_TO_XYZ, colours.blue), WHITE_D65))[1]
      result.set(env.t('reading', { lamp: env.t(lamp), view: env.t(view === 'lamp' ? 'room' : 'screen'), chroma: env.format(blueC, 1) }))
    }
    const light = env.segmented<Lamp>({
      label: () => env.t('lamp'),
      value: lamp,
      options: lamps.map((id) => ({ id, label: () => env.t(id) })),
      onChange(id) {
        lamp = id
        env.interacted()
        redraw()
      },
    })
    const surround = env.segmented<View>({
      label: () => env.t('view'),
      value: view,
      options: [{ id: 'lamp', label: () => env.t('room') }, { id: 'screen', label: () => env.t('screen') }],
      onChange(id) {
        view = id
        env.interacted()
        redraw()
      },
    })
    controls.append(light.el, surround.el, result.el)
    env.setSimulation(true)
    redraw()
    return { redraw }
  },
}
export default viewingLight
