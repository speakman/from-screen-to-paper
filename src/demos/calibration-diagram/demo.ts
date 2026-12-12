import { paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import type { Params } from './meta'

const demo: Demo<Params> = {
  mount({ stage, controls }, _params, env) {
    const picture = env.keep(paintSurface(500, 310, () => env.t('picture')))
    stage.append(picture.el)
    const { ctx } = picture
    let phase = 'calibrate'
    const result = env.readout(() => env.t('result'))
    const redraw = () => {
      ctx.fillStyle = '#d9d9d9'; ctx.fillRect(0, 0, 500, 310)
      ctx.fillStyle = '#424242'; ctx.fillRect(50, 36, 400, 208); ctx.fillRect(233, 244, 34, 30); ctx.fillRect(178, 274, 144, 10)
      ctx.fillStyle = '#999'; ctx.fillRect(63, 49, 374, 180)
      if (phase === 'calibrate') {
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = `rgb(${52 + i * 41},${52 + i * 41},${52 + i * 41})`
          ctx.fillRect(76 + i * 45, 98, 45, 70)
        }
      } else {
        const patches = ['#b9564c', '#d2a35a', '#b9c271', '#588679', '#678eab', '#766381']
        patches.forEach((colour, i) => { ctx.fillStyle = colour; ctx.fillRect(79 + (i % 3) * 62, 82 + Math.floor(i / 3) * 54, 53, 46) })
      }
      ctx.fillStyle = '#303030'; ctx.fillRect(329, 36, 6, 82)
      ctx.beginPath(); ctx.ellipse(332, 140, 27, 38, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#bdbdbd'; ctx.beginPath(); ctx.arc(332, 145, 7, 0, Math.PI * 2); ctx.fill()
      result.set(env.t(phase + '.result'))
    }
    const modes = env.segmented({
      label: () => env.t('phase'), value: phase,
      options: ['calibrate', 'profile'].map(id => ({ id, label: () => env.t(id) })),
      onChange(id) { phase = id; env.interacted(); redraw() },
    })
    controls.append(modes.el, result.el)
    redraw()
    return { redraw }
  },
}
export default demo
