import { paper } from '../../print/model'
import { litPrint, neutralPatch } from '../../print/patches'
import { paintColour, paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import { patchView } from '../print-view'
import type { PaperWhiteParams } from './meta'

const tints = ['cool', 'neutral', 'warm'] as const

const paperWhite: Demo<PaperWhiteParams> = {
  mount({ stage, controls, caption }, params, env) {
    const baseStock = paper('glossy')
    let tint: keyof PaperWhiteParams = 'neutral'
    const bare = paintSurface(200, 145, () => env.t('bare.alt'))
    const dyed = paintSurface(200, 145, () => env.t('highlight.alt'))
    const frames = document.createElement('div')
    frames.className = 'frames'
    frames.append(bare.el, dyed.el)
    stage.append(frames)
    const bareLabel = document.createElement('p')
    const dyedLabel = document.createElement('p')
    caption.append(bareLabel, dyedLabel)
    const result = env.readout(() => env.t('result'))
    let levelForWhite: (white: ReturnType<typeof neutralPatch>) => number

    const values = (value: number) => {
      const stock = { ...baseStock, base: params[tint] }
      return { white: neutralPatch(stock, 0), patch: neutralPatch(stock, value) }
    }
    const draw = (value: number): void => {
      const { white, patch } = values(value)
      const level = levelForWhite(white)
      for (const [view, xyz] of [[bare, white], [dyed, patch]] as const) {
        view.ctx.fillStyle = paintColour(litPrint(xyz, white, level))
        view.ctx.fillRect(0, 0, view.el.width, view.el.height)
      }
    }
    const report = (value: number): void => {
      const { white, patch } = values(value)
      result.set(env.t('reading', { tint: env.t(tint), ratio: env.format(100 * patch[1] / white[1], 0) }))
    }
    const slider = env.slider({
      min: 0, max: 1, step: 0.02, value: 0,
      label: () => env.t('dye'),
      decrease: () => env.t('less'),
      increase: () => env.t('more'),
      format: (value) => env.t('value', { amount: env.format(100 * value, 0) }),
      onInput(value) {
        env.interacted()
        draw(value)
      },
      onCommit: report,
    })
    const choice = env.segmented<keyof PaperWhiteParams>({
      label: () => env.t('paper'),
      value: tint,
      options: tints.map((id) => ({ id, label: () => env.t(id) })),
      onChange(id) {
        tint = id
        env.interacted()
        draw(slider.value)
        report(slider.value)
      },
    })
    controls.append(choice.el, slider.el, result.el)
    levelForWhite = patchView(env, controls)
    env.setSimulation(true)
    const redraw = (): void => {
      bare.refresh()
      dyed.refresh()
      bareLabel.textContent = env.t('bare')
      dyedLabel.textContent = env.t('highlight')
      draw(slider.value)
      report(slider.value)
    }
    redraw()
    return { redraw }
  },
}
export default paperWhite
