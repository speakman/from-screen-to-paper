import { guardCallback } from '../callback'
import type { Xy } from '../../colour/spaces'
import type { Demo } from '../types'
import { clampToOutline, coverage, presets, visibleOutline } from '../../ui/chromaticity'
import type { PrimariesTriangleParams } from './meta'

export { clampToOutline, coverage, presets, visibleOutline } from '../../ui/chromaticity'

const WIDTH = 360
const HEIGHT = 370
const LEFT = 22
const BASE = 350
const SCALE = 370
const corners = ['first', 'second', 'third'] as const

const toCanvas = ([x, y]: Xy): Xy => [LEFT + x * SCALE, BASE - y * SCALE]
const fromCanvas = ([x, y]: Xy): Xy => [(x - LEFT) / SCALE, (BASE - y) / SCALE]

function polygon(ctx: CanvasRenderingContext2D, points: readonly Xy[]): void {
  ctx.beginPath()
  points.map(toCanvas).forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
}

const demo: Demo<PrimariesTriangleParams> = {
  mount({ stage, controls }, _params, env) {
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    canvas.style.touchAction = 'none'
    canvas.className = 'chromaticity-diagram'
    canvas.style.setProperty('--diagram-ratio', String(WIDTH / HEIGHT))
    canvas.tabIndex = 0
    canvas.setAttribute('role', 'application')
    stage.append(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing 2D context')

    const initial = () => presets.srgb.map(([x, y]): Xy => [x, y])
    let points = initial()
    let custom = initial()
    let shownCoverage = coverage(points)
    let selected = 0
    let pointer: number | undefined
    const readout = env.readout(() => env.t('coverage'))
    const showReadout = () => readout.set(env.t('coverage.value', { share: env.format(shownCoverage, 1) }))
    const commit = () => {
      shownCoverage = coverage(points)
      showReadout()
    }
    const draw = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT)
      ctx.strokeStyle = '#4d4d4d'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(LEFT, 24)
      ctx.lineTo(LEFT, BASE)
      ctx.lineTo(WIDTH - 18, BASE)
      ctx.stroke()
      polygon(ctx, visibleOutline)
      ctx.fillStyle = '#5c5c5c'
      ctx.fill()
      ctx.strokeStyle = '#dfdfdf'
      ctx.stroke()
      polygon(ctx, points)
      ctx.fillStyle = '#b7b7b7'
      ctx.fill()
      ctx.strokeStyle = '#ededed'
      ctx.stroke()
      // The selected handle stays visible when two corners coincide.
      for (const i of [0, 1, 2].filter(index => index !== selected).concat(selected)) {
        const [x, y] = toCanvas(points[i]!)
        ctx.beginPath()
        ctx.arc(x, y, 13, 0, 2 * Math.PI)
        ctx.fillStyle = i === selected ? '#eeeeee' : '#303030'
        ctx.fill()
        ctx.strokeStyle = '#1a1a1a'
        ctx.stroke()
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = 'bold 15px system-ui'
        ctx.fillStyle = i === selected ? '#1a1a1a' : '#eeeeee'
        ctx.fillText(String(i + 1), x, y)
      }
    }
    const preset = env.segmented({
      options: (['srgb', 'p3', 'custom'] as const).map(id => ({ id, label: () => env.t(`preset.${id}`) })),
      label: () => env.t('presets'),
      value: 'srgb',
      onChange(id) {
        const next = id === 'custom' ? custom : presets[id]
        points = next.map(([x, y]): Xy => [x, y])
        env.interacted()
        draw()
        commit()
      },
    })
    const corner = env.segmented({
      options: corners.map(id => ({ id, label: () => env.t(`corner.${id}`) })),
      label: () => env.t('corner'),
      value: 'first',
      onChange(id) {
        selected = corners.indexOf(id)
        env.interacted()
        draw()
      },
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      points = initial()
      custom = initial()
      selected = 0
      corner.value = 'first'
      preset.value = 'srgb'
      env.interacted()
      draw()
      commit()
    })
    controls.append(preset.el, corner.el, readout.el, reset.el)

    const move = (point: Xy) => {
      points[selected] = clampToOutline(point)
      custom = points.map(([x, y]) => [x, y])
      if (preset.value !== 'custom') preset.value = 'custom'
      env.interacted()
      draw()
    }
    const pointerPosition = (event: PointerEvent): Xy => {
      const rect = canvas.getBoundingClientRect()
      return [(event.clientX - rect.left) / rect.width * WIDTH, (event.clientY - rect.top) / rect.height * HEIGHT]
    }
    canvas.addEventListener('pointerdown', guardCallback(env, (event: PointerEvent) => {
      if (event.button !== 0 || pointer !== undefined) return
      pointer = event.pointerId
      canvas.setPointerCapture(pointer)
      canvas.focus({ preventScroll: true })
      const [x, y] = pointerPosition(event)
      const hit = points.findIndex(point => {
        const [px, py] = toCanvas(point)
        return Math.hypot(x - px, y - py) <= 20
      })
      if (hit !== -1) {
        selected = hit
        corner.value = corners[hit]!
      }
      move(fromCanvas([x, y]))
    }), { signal: env.signal })
    canvas.addEventListener('pointermove', guardCallback(env, (event: PointerEvent) => {
      if (pointer === event.pointerId) move(fromCanvas(pointerPosition(event)))
    }), { signal: env.signal })
    canvas.addEventListener('lostpointercapture', guardCallback(env, (event: PointerEvent) => {
      if (pointer !== event.pointerId) return
      pointer = undefined
      commit()
    }), { signal: env.signal })
    canvas.addEventListener('keydown', guardCallback(env, (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const directions: Record<string, Xy> = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, 0.01], ArrowDown: [0, -0.01] }
      const direction = directions[event.key]
      if (!direction) return
      event.preventDefault()
      const [x, y] = points[selected]!
      move([x + direction[0], y + direction[1]])
      commit()
    }), { signal: env.signal })

    const redraw = () => {
      canvas.setAttribute('aria-label', env.t('diagram.alt'))
      draw()
      showReadout()
    }
    redraw()
    return { redraw }
  },
}
export default demo
