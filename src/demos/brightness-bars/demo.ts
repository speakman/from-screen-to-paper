import { guardCallback } from '../callback'
import { paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import type { Params } from './meta'

const demo: Demo<Params> = {
  mount({ stage, controls }, params, env) {
    const ids = ['print', 'laptop', 'phone', 'hdr'] as const
    type Source = typeof ids[number]
    let selected: Source = 'print'
    const picture = env.keep(paintSurface(500, 280, () => env.t('picture')))
    stage.append(picture.el)
    const { el: canvas, ctx } = picture
    const result = env.readout(() => env.t('result'))
    const max = Math.max(...ids.map(id => params[id].value))
    const redraw = () => {
      ctx.fillStyle = '#d8d8d8'; ctx.fillRect(0, 0, 500, 280)
      ids.forEach((id, i) => {
        const width = params[id].value / max * 440
        const y = 16 + i * 64
        ctx.fillStyle = id === selected ? '#222' : '#818181'
        ctx.fillRect(28, y, width, 43)
        if (id === selected) { ctx.lineWidth = 3; ctx.strokeStyle = '#222'; ctx.strokeRect(21, y - 5, width + 14, 53) }
      })
      const n = env.format(params[selected].value, 0)
      result.set(env.t(selected + '.result', { n }))
    }
    const choice = env.segmented<Source>({
      label: () => env.t('source'), value: selected,
      options: ids.map(id => ({ id, label: () => env.t(id) })),
      onChange(id) { selected = id; env.interacted(); redraw() },
    })
    canvas.addEventListener('click', guardCallback(env, (event: MouseEvent) => {
      const bounds = canvas.getBoundingClientRect()
      const y = (event.clientY - bounds.top) * 280 / bounds.height - 16
      const id = ids[Math.floor(y / 64)]
      if (!id || y % 64 > 43) return
      selected = choice.value = id
      env.interacted()
      redraw()
    }), { signal: env.signal })
    const reset = env.reset(() => env.shared('reset'), () => {
      selected = choice.value = 'print'
      redraw()
    })
    controls.append(choice.el, result.el, reset.el)
    redraw()
    return { redraw }
  },
}
export default demo
