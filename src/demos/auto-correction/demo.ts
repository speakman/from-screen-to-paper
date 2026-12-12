import { luminance, type Vec3 } from '../../colour/spaces'
import { srgbDecode } from '../../colour/transfer'
import { createPhotoView, loadViewPhotos, type PixelMap } from '../../ui/photo'
import type { Demo } from '../types'
import type { AutoCorrectionParams } from './meta'

const gain = 0.42
const sampleLimit = 50_000

const dark = (code: number) => gain * srgbDecode(code)
export const darken: PixelMap = (r, g, b, out) => {
  out[0] = dark(r)
  out[1] = dark(g)
  out[2] = dark(b)
}

/** Stretch light between the 2nd and 98th percentiles and apply half a grey-world correction. */
export function correction(channels: Uint8ClampedArray): PixelMap {
  const tones: number[] = []
  const total: Vec3 = [0, 0, 0]
  const step = 4 * Math.max(1, Math.ceil(channels.length / 4 / sampleLimit))
  for (let i = 0; i < channels.length; i += step) {
    const rgb: Vec3 = [dark(channels[i]! / 255), dark(channels[i + 1]! / 255), dark(channels[i + 2]! / 255)]
    rgb.forEach((value, channel) => { total[channel] = total[channel]! + value })
    tones.push(luminance(rgb))
  }
  tones.sort((a, b) => a - b)
  const percentile = (part: number) => tones[Math.floor(part * (tones.length - 1))]!
  const low = percentile(0.02)
  const range = Math.max(0.03, percentile(0.98) - low)
  const mean = (total[0] + total[1] + total[2]) / 3
  const greyWorld = total.map(sum => sum > 0 ? Math.sqrt(mean / sum) : 1)
  return (r, g, b, out) => {
    darken(r, g, b, out)
    for (let i = 0; i < 3; i++) out[i] = Math.min(1, Math.max(0, (out[i]! - low) / range * greyWorld[i]!))
  }
}

const demo: Demo<AutoCorrectionParams> = {
  mount({ stage, controls, caption }, params, env) {
    const url = env.asset(`/photos/${params.photo}.jpg`)
    const photos = loadViewPhotos(url)
    let enabled = false
    let map: PixelMap | undefined
    const label = document.createElement('span')
    caption.append(label)
    const view = env.keep(createPhotoView({
      onError: env.fail,
      url,
      photos,
      map: darken,
      alt: () => env.t(enabled ? 'photo.corrected' : 'photo.original'),
      failedText: () => env.shared('photo.failed'),
    }))
    stage.append(view.el)

    const toggle = env.toggle({
      label: () => env.t('toggle'),
      value: enabled,
      onChange(value) {
        enabled = value
        env.interacted()
        draw()
        announceResult()
      },
    })
    toggle.disabled = true
    const reset = env.reset(() => env.shared('reset'), () => {
      const changed = enabled
      enabled = toggle.value = false
      env.interacted()
      draw()
      if (changed) announceResult()
    })
    const note = env.note(() => env.t('illustration'))
    controls.append(toggle.el, reset.el, note.el)

    function announceResult(): void {
      env.announce(env.t(enabled ? 'result.on' : 'result.off'))
    }

    function draw(): void {
      view.setMap(enabled ? map : darken, true)
      redraw()
    }
    function redraw(): void {
      label.textContent = env.t('illustration')
      view.refresh()
    }
    photos.then(({ full }) => {
      if (env.signal.aborted) return
      try {
        map = correction(full.encoded)
        toggle.disabled = false
      } catch (error) {
        env.fail(error)
      }
    }, () => { label.hidden = true })
    redraw()
    return { redraw }
  },
}
export default demo
