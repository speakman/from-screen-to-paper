import { cmf } from '../../colour/spectral'
import { fromChromaticity, mul, XYZ_TO_SRGB, type Vec3 } from '../../colour/spaces'
import { srgbEncode } from '../../colour/transfer'
import { chromaticity, FIRST_NM, LAST_NM, nearestInPolygon, presets } from '../primaries-triangle/geometry'
import type { Demo } from '../types'
import type { SpectrumBandParams } from './meta'
import { startWavelength, wavelengthSlider, wavelengthText } from './wavelength'

/** Nearest sRGB chromaticity in the x,y diagram, with its brightest channel at full scale. */
export function spectrumRgb(nm: number): Vec3 {
  const closest = nearestInPolygon(chromaticity(cmf(nm)), presets.srgb)
  const linear = mul(XYZ_TO_SRGB, fromChromaticity(...closest))
  const peak = Math.max(...linear)
  return linear.map(value => Math.round(255 * srgbEncode(Math.max(0, value / peak)))) as Vec3
}

const demo: Demo<SpectrumBandParams> = {
  mount({ stage, controls, caption }, _params, env) {
    const canvas = document.createElement('canvas')
    canvas.width = 360
    canvas.height = 156
    canvas.style.cssText = 'display:block;width:100%;height:auto'
    canvas.setAttribute('role', 'img')
    stage.append(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing 2D context')
    const label = document.createElement('span')
    caption.append(label)

    const count = LAST_NM - FIRST_NM
    const band = document.createElement('canvas')
    band.width = count + 1
    band.height = 1
    const bandCtx = band.getContext('2d')
    if (!bandCtx) throw new Error('Missing 2D context')
    const strip = bandCtx.createImageData(band.width, 1)
    for (let i = 0; i <= count; i++) strip.data.set([...spectrumRgb(FIRST_NM + i), 255], i * 4)
    bandCtx.putImageData(strip, 0, 0)

    let shown = startWavelength
    let committed = shown
    const readout = env.readout(() => env.t('wavelength'))
    const commit = (nm: number) => {
      committed = nm
      readout.set(wavelengthText(env, nm))
    }
    const draw = (nm: number) => {
      shown = nm
      ctx.clearRect(0, 0, 360, 156)
      ctx.drawImage(band, 8, 12, 344, 36)
      const marker = 8 + (nm - FIRST_NM) / count * 344
      ctx.strokeStyle = '#1a1a1a'
      ctx.lineWidth = 5
      ctx.strokeRect(marker - 3, 8, 6, 44)
      ctx.strokeStyle = '#f0f0f0'
      ctx.lineWidth = 2
      ctx.strokeRect(marker - 3, 8, 6, 44)
      ctx.fillStyle = `rgb(${spectrumRgb(nm).join(',')})`
      ctx.fillRect(100, 68, 160, 76)
    }
    const slider = wavelengthSlider(env, draw, commit)
    const reset = env.reset(() => env.shared('reset'), () => {
      slider.value = startWavelength
      env.interacted()
      draw(startWavelength)
      commit(startWavelength)
    })
    controls.append(slider.el, readout.el, reset.el)

    const redraw = () => {
      canvas.setAttribute('aria-label', env.t('diagram.alt'))
      label.textContent = env.t('patch.label')
      draw(shown)
      commit(committed)
    }
    redraw()
    return { redraw }
  },
}
export default demo
