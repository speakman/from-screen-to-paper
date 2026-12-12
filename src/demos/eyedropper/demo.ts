import { createPhotoView } from '../../ui/photo'
import type { Demo } from '../types'
import type { EyedropperParams } from './meta'
import { rgbReading } from './reading'

const eyedropper: Demo<EyedropperParams> = {
  mount({ stage, controls }, params, env) {
    let reading: ReturnType<typeof rgbReading> | undefined
    const result = env.readout(() => env.t('result'))
    const redraw = (): void => {
      if (!reading) {
        result.set(env.t('ready'))
        return
      }
      const [red, green, blue] = reading.channels
      result.set(env.t('reading', {
        red: env.format(red), green: env.format(green), blue: env.format(blue), dominant: env.t(reading.dominant),
      }))
    }
    const photo = env.keep(createPhotoView({
      onError: env.fail,
      url: env.asset(`/photos/${params.photo}.jpg`),
      alt: () => env.t('alt'),
      failedText: () => env.shared('photo.failed'),
      pickLabel: () => env.t('pick'),
      onPick(_x, _y, rgb) {
        reading = rgbReading(rgb)
        env.interacted()
        redraw()
      },
    }))
    stage.append(photo.el)
    controls.append(result.el)
    redraw()
    return { redraw }
  },
}
export default eyedropper
