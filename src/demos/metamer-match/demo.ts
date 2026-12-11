import { cmf, xyzToLms } from '../../colour/spectral'
import { invert, mul, type Vec3 } from '../../colour/spaces'
import { FIRST_NM, LAST_NM } from '../primaries-triangle/geometry'
import type { Demo } from '../types'
import type { MetamerMatchParams } from './meta'

const wavelengths = Array.from({ length: LAST_NM - FIRST_NM + 1 }, (_, i) => FIRST_NM + i)
const gaussian = (nm: number, mean: number, width: number) => Math.exp(-0.5 * ((nm - mean) / width) ** 2)

/** A schematic smooth yellowish band: Gaussian centred at 575 nm, width σ = 37 nm. */
export const broadPower = (nm: number): number => gaussian(nm, 575, 37)

const narrowWavelengths = [630, 540, 450] as const
const narrowBand = (nm: number, channel: number): number => gaussian(nm, narrowWavelengths[channel]!, 5) / 10

export function narrowPower(nm: number, amounts: Vec3): number {
  return amounts.reduce((sum, amount, i) => sum + amount * narrowBand(nm, i), 0)
}

function integrate(power: (nm: number) => number): Vec3 {
  const xyz: Vec3 = [0, 0, 0]
  for (const nm of wavelengths) {
    const [x, y, z] = cmf(nm)
    const p = power(nm)
    xyz[0] += x * p
    xyz[1] += y * p
    xyz[2] += z * p
  }
  return xyzToLms(xyz)
}

export const targetResponse = integrate(broadPower)
const [red, green, blue] = narrowWavelengths.map((_, i) => integrate(nm => narrowBand(nm, i))) as [Vec3, Vec3, Vec3]
const basis = [
  red[0], green[0], blue[0],
  red[1], green[1], blue[1],
  red[2], green[2], blue[2],
] as const

export const matchAmounts = mul(invert([...basis]), targetResponse)

export function mixedResponse(amounts: Vec3): Vec3 {
  return mul([...basis], amounts)
}

export function responsesMatch(mixed: Vec3): boolean {
  return mixed.every((signal, i) => Math.abs(signal / targetResponse[i]! - 1) <= 0.02)
}

const initial: Vec3 = [8, 24, matchAmounts[2]]
const maximum = 75
const spectrumTop = maximum / 10
const responseTops = mixedResponse([maximum, maximum, matchAmounts[2]])

function panel(ctx: CanvasRenderingContext2D, offset: number, response: Vec3, power: (nm: number) => number, coneLabels: string[]): void {
  ctx.fillStyle = '#343434'
  ctx.fillRect(offset, 10, 170, 144)
  ctx.fillRect(offset, 161, 170, 91)
  response.forEach((value, i) => {
    const x = offset + 13 + 54 * i
    ctx.fillStyle = '#666666'
    ctx.fillRect(x, 20, 36, 104)
    ctx.fillStyle = '#eeeeee'
    const height = 104 * Math.max(0, value) / responseTops[i]!
    ctx.fillRect(x, 124 - height, 36, height)
    ctx.font = '16px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText(coneLabels[i]!, x + 18, 146)
  })
  ctx.strokeStyle = '#eeeeee'
  ctx.lineWidth = 2
  ctx.beginPath()
  wavelengths.forEach((nm, i) => {
    const x = offset + 8 + i / (wavelengths.length - 1) * 154
    const y = 244 - Math.sqrt(power(nm) / spectrumTop) * 76
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.stroke()
}

const demo: Demo<MetamerMatchParams> = {
  mount({ stage, controls, caption }, _params, env) {
    const canvas = document.createElement('canvas')
    canvas.width = 360
    canvas.height = 262
    canvas.style.cssText = 'display:block;width:100%;height:auto'
    canvas.setAttribute('role', 'img')
    stage.append(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing 2D context')
    const broadLabel = document.createElement('span')
    const mixedLabel = document.createElement('span')
    caption.append(broadLabel, mixedLabel)

    const result = env.readout(() => env.t('results'))
    const amounts: Vec3 = [...initial]
    let committed: Vec3 = [...amounts]
    const draw = () => {
      ctx.clearRect(0, 0, 360, 262)
      const coneLabels = ['cone.l', 'cone.m', 'cone.s'].map(key => env.t(key))
      panel(ctx, 4, targetResponse, broadPower, coneLabels)
      panel(ctx, 186, mixedResponse(amounts), nm => narrowPower(nm, amounts), coneLabels)
    }
    const showResult = () => {
      const mixed = mixedResponse(committed)
      const matched = responsesMatch(mixed)
      stage.dataset.match = String(matched)
      const changes = mixed.map((signal, i) => env.format(100 * signal / targetResponse[i]!, 1))
      result.set(env.t('results.values', {
        state: env.t(matched ? 'matched' : 'unmatched'),
        l: changes[0]!,
        m: changes[1]!,
        s: changes[2]!,
      }))
    }
    const commit = () => {
      committed = [...amounts]
      showResult()
    }
    const sliders = (['red', 'green'] as const).map((colour, i) => {
      const slider = env.slider({
        visibleLabel: true,
        min: 0, max: maximum, step: 0.1, value: initial[i]!,
        label: () => env.t(colour),
        decrease: () => env.t(`${colour}.decrease`),
        increase: () => env.t(`${colour}.increase`),
        onInput(value) {
          amounts[i] = value
          env.interacted()
          draw()
        },
        onCommit: commit,
      })
      return slider
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      sliders.forEach((slider, i) => { slider.value = amounts[i] = initial[i]! })
      env.interacted()
      draw()
      commit()
    })
    controls.append(...sliders.map(slider => slider.el), result.el, reset.el)

    const redraw = () => {
      canvas.setAttribute('aria-label', env.t('diagram.alt'))
      broadLabel.textContent = env.t('broad')
      mixedLabel.textContent = env.t('mixed')
      draw()
      showResult()
    }
    redraw()
    return { redraw }
  },
}
export default demo
