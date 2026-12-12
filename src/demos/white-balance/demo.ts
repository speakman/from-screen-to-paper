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
    let picked = params.patch.rgb.map((v) => v / 255) as Vec3
    let map = displayMap(balanceMap(whiteAt(params.temperature, params.tint)))
    let problem: 'sample-out-of-range' | 'sample-black' | undefined
    const result = env.readout(() => env.t('result'))

    const report = (): void => {
      if (problem) {
        result.set(env.t(problem))
        return
      }
      const channels: Vec3 = [0, 0, 0]
      map(...picked, channels)
      const [red, green, blue] = channels.map((value) => env.format(Math.round(srgbEncode(value) * 255)))
      result.set(env.t('rgb', { red: red!, green: green!, blue: blue! }))
    }
    let frame = 0
    const cancelFrame = (): void => cancelAnimationFrame(frame)
    env.signal.addEventListener('abort', cancelFrame, { once: true })

    const chooseSample = (sample: Vec3): void => {
      picked = sample
      env.interacted()
      const white = sampledWhite(sample)
      const settings = white && fitWhite(white)
      cancelFrame()
      if (settings) {
        temperature.value = settings.temperature
        tint.value = settings.tint
      }
      problem = settings ? undefined : white ? 'sample-out-of-range' : 'sample-black'
      apply(true)
    }
    const photo = env.keep(createPhotoView({
      onError: env.fail,
      url,
      photos,
      alt: () => env.t('alt'),
      failedText: () => env.shared('photo.failed'),
      map,
      pickLabel: () => env.t('pick'),
      onPick: (_x, _y, sample) => {
        if (env.signal.aborted) return
        try {
          chooseSample(sample)
        } catch (error) {
          env.fail(error)
        }
      },
    }))
    stage.append(photo.el)

    const apply = (settled: boolean): void => {
      map = displayMap(balanceMap(whiteAt(temperature.value, tint.value)))
      photo.setMap(map, settled)
      if (settled) report()
    }
    const onInput = (): void => {
      env.interacted()
      problem = undefined
      cancelFrame()
      frame = requestAnimationFrame(() => {
        if (env.signal.aborted) return
        try {
          apply(false)
        } catch (error) {
          env.fail(error)
        }
      })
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
    const referenceButton = env.button(() => env.t('reference'), () => {
      const reference = photo.movePickerTo(params.patch.x, params.patch.y)
      if (reference) chooseSample(reference)
    })
    referenceButton.el.disabled = true
    void photos.then(() => {
      if (env.signal.aborted) return
      const reference = photo.movePickerTo(params.patch.x, params.patch.y)
      if (!reference) return
      picked = reference
      referenceButton.el.disabled = false
      report()
    }, () => { /* The photo view displays the failure. */ }).catch(env.fail)
    controls.append(temperature.el, tint.el, referenceButton.el, result.el)
    report()
    return { redraw: report }
  },
}
export default whiteBalance
