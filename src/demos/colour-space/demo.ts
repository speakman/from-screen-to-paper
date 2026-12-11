import type { Xy } from '../../colour/spaces'
import { chromaticity, visibleOutline } from '../primaries-triangle/geometry'
import type { Demo } from '../types'
import type { ColourSpaceParams } from './meta'
import { matrices, spaceLab, spaces, spaceXyz } from './values'

const domains = spaces.map(space => ({
  space,
  corners: [0, 1, 2].map(i => {
    const m = matrices[space]
    return chromaticity([m[i]!, m[i + 3]!, m[i + 6]!])
  }),
}))

const point = ([x, y]: Xy): Xy => [29 + x * 360, 331 - y * 360]

function trace(ctx: CanvasRenderingContext2D, points: Xy[]): void {
  ctx.beginPath()
  points.map(point).forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
}

const demo: Demo<ColourSpaceParams> = {
  mount({ stage, controls }, _params, env) {
    const canvas = document.createElement('canvas')
    canvas.width = 352
    canvas.height = 351
    canvas.className = 'chromaticity-diagram'
    canvas.style.setProperty('--diagram-ratio', String(canvas.width / canvas.height))
    canvas.setAttribute('role', 'img')
    stage.append(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing 2D context')
    const result = env.readout(() => env.t('position'))
    const choice = env.segmented({
      options: spaces.map(id => ({ id, label: () => env.t(`space.${id}`) })),
      value: spaces[0],
      label: () => env.t('spaces'),
      onChange() {
        env.interacted()
        redraw()
      },
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      choice.value = spaces[0]
      env.interacted()
      redraw()
    })
    controls.append(choice.el, result.el, reset.el)

    function redraw(): void {
      const current = choice.value
      canvas.setAttribute('aria-label', env.t('diagram.alt'))
      ctx!.clearRect(0, 0, canvas.width, canvas.height)
      trace(ctx!, visibleOutline)
      ctx!.fillStyle = '#383838'
      ctx!.fill()
      const ordered = [...domains.filter(entry => entry.space !== current), domains.find(entry => entry.space === current)!]
      for (const { space, corners } of ordered) {
        trace(ctx!, corners)
        ctx!.strokeStyle = space === current ? '#eeeeee' : '#9a9a9a'
        ctx!.setLineDash(space === current ? [] : [5, 5])
        ctx!.lineWidth = space === current ? 3 : 1.5
        ctx!.stroke()
      }
      const [x, y] = point(chromaticity(spaceXyz(current)))
      ctx!.beginPath()
      ctx!.arc(x, y, 5, 0, 2 * Math.PI)
      ctx!.fillStyle = '#eeeeee'
      ctx!.fill()
      const [l, a, b] = spaceLab(current).map(value => env.format(value, 2))
      result.set(env.t('position.value', { l: l!, a: a!, b: b! }))
    }
    redraw()
    return { redraw }
  },
}
export default demo
