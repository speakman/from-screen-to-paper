import { srgbDecode } from '../../colour/transfer'
import type { Demo } from '../types'
import type { ToneCurveParams } from './meta'

const MAX_CODE = 255
const INITIAL_CODE = 128
const linearLight = (code: number) => srgbDecode(code / MAX_CODE)

export function lightPercent(code: number): number {
  return Math.round(100 * linearLight(code))
}

const demo: Demo<ToneCurveParams> = {
  mount({ stage, controls, caption }, _params, env) {
    const canvas = document.createElement('canvas')
    canvas.width = 288
    canvas.height = 140
    canvas.style.cssText = 'display:block;width:100%;height:auto'
    canvas.setAttribute('role', 'img')
    stage.append(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing 2D context')
    const label = document.createElement('span')
    caption.append(label)

    let shown = INITIAL_CODE
    let committed = INITIAL_CODE
    const readout = env.readout(() => env.t('light'))
    const commit = (code: number) => {
      committed = code
      readout.set(env.t('light.value', { code: env.format(code, 0), share: env.format(lightPercent(code), 0) }))
    }
    const draw = (code: number) => {
      shown = code
      ctx.clearRect(0, 0, 288, 140)
      for (let i = 0; i <= MAX_CODE; i++) {
        ctx.fillStyle = `rgb(${i},${i},${i})`
        ctx.fillRect(16 + i, 18, 1, 50)
      }
      ctx.strokeStyle = '#1a1a1a'
      ctx.lineWidth = 5
      ctx.strokeRect(13 + code, 14, 6, 58)
      ctx.strokeStyle = '#eeeeee'
      ctx.lineWidth = 2
      ctx.strokeRect(13 + code, 14, 6, 58)
      ctx.fillStyle = '#333333'
      ctx.fillRect(16, 97, 256, 24)
      ctx.fillStyle = '#eeeeee'
      ctx.fillRect(16, 97, 256 * linearLight(code), 24)
    }
    const slider = env.slider({
      min: 0, max: MAX_CODE, step: 1, value: INITIAL_CODE,
      label: () => env.t('code'),
      decrease: () => env.t('code.decrease'),
      increase: () => env.t('code.increase'),
      format: value => env.format(value, 0),
      onInput(code) {
        env.interacted()
        draw(code)
      },
      onCommit: commit,
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      slider.value = INITIAL_CODE
      env.interacted()
      draw(INITIAL_CODE)
      commit(INITIAL_CODE)
    })
    controls.append(slider.el, readout.el, reset.el)

    const redraw = () => {
      canvas.setAttribute('aria-label', env.t('diagram.alt'))
      label.textContent = env.t('light')
      draw(shown)
      commit(committed)
    }
    redraw()
    return { redraw }
  },
}
export default demo
