import { cmf, xyzToLms } from '../../colour/spectral'
import type { Vec3 } from '../../colour/spaces'
import { FIRST_NM, LAST_NM } from '../primaries-triangle/geometry'
import { startWavelength, wavelengthSlider, wavelengthText } from '../spectrum-band/wavelength'
import type { Demo } from '../types'
import type { ConeResponseParams } from './meta'

const maxima: Vec3 = [0, 0, 0]
for (let nm = FIRST_NM; nm <= LAST_NM; nm++) {
  xyzToLms(cmf(nm)).forEach((value, i) => { maxima[i] = Math.max(maxima[i]!, value) })
}

export function coneResponse(nm: number): Vec3 {
  return xyzToLms(cmf(nm)).map((value, i) => Math.max(0, value / maxima[i]!)) as Vec3
}

const demo: Demo<ConeResponseParams> = {
  mount({ stage, controls, caption }, _params, env) {
    const canvas = document.createElement('canvas')
    canvas.width = 360
    canvas.height = 170
    canvas.style.cssText = 'display:block;width:100%;height:auto'
    canvas.setAttribute('role', 'img')
    stage.append(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing 2D context')
    const labels = ['cones.l', 'cones.m', 'cones.s'].map(() => document.createElement('span'))
    caption.append(...labels)

    let shown = startWavelength
    let committed = shown
    const wavelength = env.readout(() => env.t('wavelength'))
    const responses = env.readout(() => env.t('responses'))
    const commit = (nm: number) => {
      committed = nm
      wavelength.set(wavelengthText(env, nm))
      const [l, m, s] = coneResponse(nm).map(value => env.format(value * 100, 0))
      responses.set(env.t('responses.values', { l: l!, m: m!, s: s! }))
    }
    const draw = (nm: number) => {
      shown = nm
      ctx.clearRect(0, 0, 360, 170)
      coneResponse(nm).forEach((value, i) => {
        const x = 26 + 120 * i
        ctx.fillStyle = '#444444'
        ctx.fillRect(x, 15, 68, 140)
        ctx.fillStyle = '#ededed'
        ctx.fillRect(x, 155 - value * 140, 68, value * 140)
      })
    }
    const slider = wavelengthSlider(env, draw, commit)
    const reset = env.reset(() => env.shared('reset'), () => {
      slider.value = startWavelength
      env.interacted()
      draw(startWavelength)
      commit(startWavelength)
    })
    controls.append(slider.el, wavelength.el, responses.el, reset.el)

    const redraw = () => {
      canvas.setAttribute('aria-label', env.t('diagram.alt'))
      labels.forEach((label, i) => { label.textContent = env.t(['cones.l', 'cones.m', 'cones.s'][i]!) })
      draw(shown)
      commit(committed)
    }
    redraw()
    return { redraw }
  },
}
export default demo
