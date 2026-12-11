import { loadPhoto, type Photo } from '../../ui/photo'
import type { Demo } from '../types'
import { hatchGamutWarning } from './mask'
import type { OutOfGamutParams } from './meta'

const demo: Demo<OutOfGamutParams> = {
  mount({ stage, controls }, params, env) {
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'display:block;width:min(100%,28rem);height:auto;margin-inline:auto'
    canvas.setAttribute('role', 'img')
    stage.append(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing 2D context')
    let photo: Photo | undefined
    let warning = false
    let marked: ImageData | undefined
    let plain: ImageData | undefined
    let markedCount = 0

    const redraw = () => {
      canvas.setAttribute('aria-label', env.t(warning ? 'photo.warning.alt' : 'photo.alt'))
      if (!photo || !plain) return
      if (warning && !marked) {
        const { pixels, marked: count } = hatchGamutWarning(photo, params.paper)
        marked = ctx.createImageData(photo.width, photo.height)
        marked.data.set(pixels)
        markedCount = count
      }
      stage.dataset.markedPixels = String(warning ? markedCount : 0)
      ctx.putImageData(warning ? marked! : plain, 0, 0)
    }
    const toggle = env.toggle({
      label: () => env.t('warning'),
      value: false,
      onChange(value) {
        warning = value
        env.interacted()
        redraw()
        if (value) env.announce(env.t('marked'))
      },
    })
    controls.append(toggle.el)
    redraw()
    void loadPhoto(env.asset(`/photos/${params.photo}.jpg`), 560).then((loaded) => {
      if (env.signal.aborted) return
      photo = loaded
      canvas.width = loaded.width
      canvas.height = loaded.height
      plain = ctx.createImageData(loaded.width, loaded.height)
      plain.data.set(loaded.encoded)
      redraw()
    }).catch(env.fail)
    return { redraw }
  },
}
export default demo
