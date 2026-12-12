import { paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import type { Params } from './meta'

const demo: Demo<Params> = {
  mount({ stage, controls }, _params, env) {
    const picture = env.keep(paintSurface(500, 310, () => env.t('picture')))
    stage.append(picture.el)
    const { ctx } = picture
    const state = { window: false, lamp: false, wall: false }
    const keys = ['window', 'lamp', 'wall'] as const
    const notes = keys.map(key => env.readout(() => env.t(key)))
    const redraw = () => {
      ctx.fillStyle = state.wall ? '#ae8270' : '#bbb'; ctx.fillRect(0, 0, 500, 310)
      ctx.fillStyle = '#696059'; ctx.fillRect(0, 230, 500, 80)
      const x = state.window ? 204 : 25
      ctx.fillStyle = '#e3e3e3'; ctx.fillRect(x, 16, 104, 96)
      ctx.strokeStyle = '#5c5c5c'; ctx.lineWidth = 5; ctx.strokeRect(x, 16, 104, 96)
      ctx.beginPath(); ctx.moveTo(x + 52, 16); ctx.lineTo(x + 52, 112); ctx.stroke()
      ctx.fillStyle = '#303030'; ctx.fillRect(140, 120, 166, 100); ctx.fillRect(210, 220, 25, 16); ctx.fillRect(182, 235, 82, 5)
      ctx.fillStyle = state.window ? '#c4c4c4' : '#777'; ctx.fillRect(147, 127, 152, 86)
      ctx.fillStyle = state.lamp ? '#f3bb76' : '#e1e1dc'
      ctx.beginPath(); ctx.moveTo(398, 85); ctx.lineTo(464, 224); ctx.lineTo(313, 224); ctx.fill()
      ctx.fillStyle = '#444'; ctx.beginPath(); ctx.moveTo(384, 40); ctx.lineTo(412, 40); ctx.lineTo(430, 86); ctx.lineTo(365, 86); ctx.fill()
      ctx.fillStyle = state.lamp ? '#e5cfa5' : '#ddd'; ctx.fillRect(335, 195, 91, 29)
      keys.forEach((key, i) => notes[i]!.set(env.t(key + (state[key] ? '.on' : '.off'))))
    }
    const toggles = keys.map((key, i) => {
      const toggle = env.toggle({ label: () => env.t(key + '.switch'), value: state[key],
        onChange(value) { state[key] = value; env.interacted(); redraw() } })
      controls.append(toggle.el, notes[i]!.el)
      return toggle
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      keys.forEach((key, i) => { toggles[i]!.value = state[key] = false })
      redraw()
    })
    controls.append(reset.el)
    redraw()
    return { redraw }
  },
}
export default demo
