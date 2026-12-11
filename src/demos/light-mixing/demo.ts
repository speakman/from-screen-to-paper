import type { Vec3 } from '../../colour/spaces'
import { srgbDecode, srgbEncode } from '../../colour/transfer'
import type { Demo } from '../types'
import type { LightMixingParams } from './meta'

export function discColour(rgb: Vec3, channels: number, brightness: number): Vec3 {
  return rgb.map((value, i) => (channels & (1 << i)) !== 0
    ? Math.round(255 * srgbEncode(brightness * srgbDecode(value / 255)))
    : 0) as Vec3
}

const discs = [[125, 102], [235, 102], [180, 193]] as const
const names = ['red', 'green', 'blue'] as const
const width = 360
const height = 288

const demo: Demo<LightMixingParams> = {
  mount({ stage, controls }, params, env) {
    const picture = document.createElement('div')
    picture.style.position = 'relative'
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.style.cssText = 'display:block;width:100%;height:auto'
    canvas.setAttribute('role', 'img')
    const noLight = document.createElement('span')
    noLight.style.cssText = 'position:absolute;inset:50% 0 auto;translate:0 -50%;text-align:center;color:#eeeeee'
    picture.append(canvas, noLight)
    stage.append(picture)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing 2D context')

    const initial: Vec3 = params.brightness ? [200, 125, 65] : [255, 0, 0]
    const rgb: Vec3 = [...initial]
    let brightness = 100
    let committedRgb = [...rgb]
    let committedBrightness = brightness
    const values = env.readout(() => env.t('channels'))
    const brightnessValue = params.brightness ? env.readout(() => env.t('brightness')) : undefined

    const draw = () => {
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'lighter'
      discs.forEach(([x, y], i) => {
        ctx.fillStyle = `rgb(${discColour(rgb, 1 << i, brightness / 100).join(',')})`
        ctx.beginPath()
        ctx.arc(x, y, 81, 0, Math.PI * 2)
        ctx.fill()
      })
      noLight.hidden = brightness > 0 && rgb.some(channel => channel > 0)
    }
    const showReadouts = () => {
      const [r, g, b] = committedRgb.map(value => env.format(value, 0))
      values.set(env.t('channels.values', { r: r!, g: g!, b: b! }))
      brightnessValue?.set(env.t('brightness.value', { share: env.format(committedBrightness, 0) }))
    }
    const commit = () => {
      committedRgb = [...rgb]
      committedBrightness = brightness
      showReadouts()
    }
    const controlsSpec = params.brightness ? (['brightness'] as const) : names
    const sliders = controlsSpec.map((channel, i) => {
      const slider = env.slider({
        visibleLabel: true,
        min: 0,
        max: params.brightness ? 100 : 255,
        step: 1,
        value: params.brightness ? brightness : rgb[i]!,
        label: () => env.t(channel),
        decrease: () => env.t(`${channel}.decrease`),
        increase: () => env.t(`${channel}.increase`),
        format: params.brightness ? value => env.t('brightness.value', { share: env.format(value, 0) }) : undefined,
        onInput(value) {
          if (params.brightness) brightness = value
          else rgb[i] = value
          env.interacted()
          draw()
        },
        onCommit: commit,
      })
      return slider
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      brightness = 100
      rgb.splice(0, 3, ...initial)
      sliders.forEach((slider, i) => { slider.value = params.brightness ? brightness : rgb[i]! })
      env.interacted()
      draw()
      commit()
    })
    controls.append(...sliders.map(slider => slider.el), values.el, ...(brightnessValue ? [brightnessValue.el] : []), reset.el)

    const redraw = () => {
      canvas.setAttribute('aria-label', env.t('diagram.alt'))
      noLight.textContent = env.t('no-light')
      draw()
      showReadouts()
    }
    redraw()
    return { redraw }
  },
}
export default demo
