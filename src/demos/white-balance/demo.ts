import type { Vec3 } from '../../colour/spaces'
import { srgbEncode } from '../../colour/transfer'
import { createPhotoView, loadViewPhotos, type PixelMap } from '../../ui/photo'
import type { Demo } from '../types'
import { balanceMap, fitWhite, MAX_TINT, MIN_KELVIN, MAX_KELVIN, sampledWhite, whiteAt } from './balance'
import type { WhiteBalanceParams } from './meta'

const unit = (value: number) => Math.min(1, Math.max(0, value))
const displayMap = (map: PixelMap): PixelMap => (r, g, b, out) => {
  map(r, g, b, out)
  out[0] = unit(out[0])
  out[1] = unit(out[1])
  out[2] = unit(out[2])
}

const whiteBalance: Demo<WhiteBalanceParams> = {
  mount({ stage, controls }, params, env) {
    const url = env.asset(`/photos/${params.photo}.jpg`)
    const photos = loadViewPhotos(url)
    let reference = params.patch.rgb.map((v) => v / 255) as Vec3
    let picked = reference
    let map = displayMap(balanceMap(whiteAt(params.temperature, params.tint)))
    const result = env.readout(() => env.t('result'))

    const report = (): void => {
      const channels: Vec3 = [0, 0, 0]
      map(...picked, channels)
      const [red, green, blue] = channels.map((value) => env.format(Math.round(srgbEncode(value) * 255)))
      result.set(env.t('rgb', { red: red!, green: green!, blue: blue! }))
    }
    let frame = 0
    const cancelFrame = (): void => cancelAnimationFrame(frame)
    env.signal.addEventListener('abort', cancelFrame, { once: true })

    const chooseSample = (sample: Vec3): void => {
      const white = sampledWhite(sample)
      if (!white) return
      const settings = fitWhite(white)
      picked = sample
      temperature.value = settings.temperature
      tint.value = settings.tint
      map = displayMap(balanceMap(white))
      cancelFrame()
      photo.setMap(map, true)
      env.interacted()
      report()
    }
    const photo = env.keep(createPhotoView({
      url,
      photos,
      alt: () => env.t('alt'),
      failedText: () => env.shared('photo.failed'),
      map,
      pickLabel: () => env.t('pick'),
      onPick: (_x, _y, sample) => chooseSample(sample),
    }))
    stage.append(photo.el)
    void photos.then(({ full }) => {
      const index = 4 * (params.patch.y * full.width + params.patch.x)
      if (params.patch.x >= full.width || params.patch.y >= full.height) return
      reference = [full.encoded[index]! / 255, full.encoded[index + 1]! / 255, full.encoded[index + 2]! / 255]
    }, () => { /* The photo view displays the failure. */ })

    const apply = (settled: boolean): void => {
      map = displayMap(balanceMap(whiteAt(temperature.value, tint.value)))
      photo.setMap(map, settled)
      if (settled) report()
    }
    const onInput = (): void => {
      env.interacted()
      cancelFrame()
      frame = requestAnimationFrame(() => { if (!env.signal.aborted) apply(false) })
    }
    const onCommit = (): void => {
      cancelFrame()
      apply(true)
    }
    const temperature = env.slider({
      visibleLabel: true,
      min: MIN_KELVIN, max: MAX_KELVIN, step: 1, value: params.temperature,
      label: () => env.t('temperature'),
      decrease: () => env.t('lower'),
      increase: () => env.t('higher'),
      format: (value) => env.t('kelvin', { value: env.format(value) }),
      onInput, onCommit,
    })
    const tint = env.slider({
      visibleLabel: true,
      min: -MAX_TINT, max: MAX_TINT, step: 1, value: params.tint,
      label: () => env.t('tint'),
      decrease: () => env.t('less-tint'),
      increase: () => env.t('more-tint'),
      format: (value) => env.t('tint-value', { value: env.format(value) }),
      onInput, onCommit,
    })
    const referenceButton = env.button(() => env.t('reference'), () => chooseSample(reference))
    controls.append(temperature.el, tint.el, referenceButton.el, result.el)
    report()
    return { redraw: report }
  },
}
export default whiteBalance
