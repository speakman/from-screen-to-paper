import { guardCallback } from '../callback'
import type { Demo } from '../types'
import { paintSurface } from '../../ui/illustration'
import type { Params } from './meta'

export const patchValue = (light: boolean, index: number) => light ? 255 - index * 4 : index * 4

const demo: Demo<Params> = {
  mount({ stage, controls }, _params, env) {
    let light = false
    let selected = 0
    let picked = false
    const picture = env.keep(paintSurface(500, 500, () => env.t('picture')))
    stage.append(picture.el)
    const result = env.readout(() => env.t('result'))
    const drawPatches = () => {
      const { ctx } = picture
      ctx.fillStyle = light ? '#fff' : '#000'
      ctx.fillRect(0, 0, 500, 500)
      for (let i = 0; i < 9; i++) {
        const v = patchValue(light, i)
        ctx.fillStyle = `rgb(${v},${v},${v})`
        ctx.fillRect(100 + (i % 3) * 100, 100 + Math.floor(i / 3) * 100, 100, 100)
      }
      if (!picked) return
      // Short corners mark the choice while leaving its centre and most edges untouched.
      const left = 106 + (selected % 3) * 100
      const top = 106 + Math.floor(selected / 3) * 100
      ctx.fillStyle = light ? '#1a1a1a' : '#f0f0f0'
      for (const x of [left, left + 84]) {
        for (const y of [top, top + 84]) {
          ctx.fillRect(x, y, 4, 4)
        }
      }
    }
    const report = () => {
      // The bands are illustrative: no difference, 4–8, and at least 12 code values from the field.
      result.set(picked ? env.t(selected === 0 ? 'same' : selected <= 2 ? 'near' : 'far', { n: patchValue(light, selected) }) : env.t('unselected'))
    }
    const redraw = () => {
      picture.refresh()
      drawPatches()
      report()
    }
    const choose = (index: number) => {
      selected = index
      picked = true
      env.interacted()
      redraw()
    }
    const field = env.segmented({
      label: () => env.t('field'), value: 'dark', options: ['dark', 'light'].map(id => ({ id, label: () => env.t(id) })),
      onChange(id) { light = id === 'light'; picked = false; selected = 0; slider.value = 0; env.interacted(); redraw() },
    })
    const slider = env.slider({
      min: 0, max: 8, step: 1, value: 0,
      label: () => env.t('patch'), decrease: () => env.t('previous'), increase: () => env.t('next'),
      format: i => env.t('value', { n: patchValue(light, i) }),
      onInput(i) {
        selected = i
        picked = true
        env.interacted()
        drawPatches()
      },
      onCommit: report,
    })
    picture.el.addEventListener('click', guardCallback(env, (event: MouseEvent) => {
      const box = picture.el.getBoundingClientRect()
      const x = Math.floor((event.clientX - box.left) * 5 / box.width) - 1
      const y = Math.floor((event.clientY - box.top) * 5 / box.height) - 1
      if (x < 0 || y < 0 || x > 2 || y > 2) return
      slider.value = 3 * y + x
      choose(slider.value)
    }), { signal: env.signal })
    const reset = env.reset(() => env.shared('reset'), () => {
      light = picked = false
      selected = slider.value = 0
      field.value = 'dark'
      env.interacted()
      redraw()
    })
    controls.append(field.el, slider.el, result.el, reset.el)
    redraw()
    return { redraw }
  },
}
export default demo
