import { spaceLab } from '../colour-space/values'
import type { Demo } from '../types'
import type { SameNumbersParams } from './meta'

const demo: Demo<SameNumbersParams> = {
  mount({ stage, controls }, { devices }, env) {
    const canvas = document.createElement('canvas')
    canvas.width = 360
    canvas.height = 260
    canvas.style.cssText = 'display:block;width:100%;height:auto'
    canvas.setAttribute('role', 'img')
    stage.append(canvas)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Missing 2D context')
    const ctx = context
    const dots = devices.map(device => ({ device, lab: spaceLab(device) }))
    const result = env.readout(() => env.t('position'))
    const choice = env.segmented({
      options: devices.map(id => ({ id, label: () => env.t(`device.${id}`) })),
      value: devices[0]!,
      label: () => env.t('devices'),
      onChange() {
        env.interacted()
        redraw()
      },
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      choice.value = devices[0]!
      env.interacted()
      redraw()
    })
    controls.append(choice.el, result.el, reset.el)

    function redraw(): void {
      canvas.setAttribute('aria-label', env.t('diagram.alt'))
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const bounds = { x: 34, y: 30, width: 300, height: 190 }
      ctx.fillStyle = '#383838'
      ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height)
      ctx.strokeStyle = '#777777'
      ctx.lineWidth = 1
      for (let i = 1; i < 6; i++) {
        const x = bounds.x + i / 6 * bounds.width
        const y = bounds.y + i / 6 * bounds.height
        ctx.beginPath()
        ctx.moveTo(x, bounds.y)
        ctx.lineTo(x, bounds.y + bounds.height)
        ctx.moveTo(bounds.x, y)
        ctx.lineTo(bounds.x + bounds.width, y)
        ctx.stroke()
      }
      ctx.fillStyle = '#eeeeee'
      ctx.font = '17px system-ui'
      ctx.fillText(env.t('axis.b'), 12, 21)
      ctx.fillText(env.t('axis.a'), 335, 248)
      for (const { device, lab: [, a, b] } of dots) {
        const x = bounds.x + (a - 45) / 45 * bounds.width
        const y = bounds.y + (70 - b) / 40 * bounds.height
        ctx.beginPath()
        ctx.arc(x, y, device === choice.value ? 8 : 5, 0, 2 * Math.PI)
        ctx.fillStyle = device === choice.value ? '#eeeeee' : '#171717'
        ctx.strokeStyle = '#eeeeee'
        ctx.lineWidth = 2
        ctx.fill()
        ctx.stroke()
      }
      const [l, a, b] = dots.find(dot => dot.device === choice.value)!.lab.map(value => env.format(value, 2))
      result.set(env.t('position.value', { l: l!, a: a!, b: b! }))
    }
    redraw()
    return { redraw }
  },
}
export default demo
