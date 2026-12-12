import { guardCallback } from '../callback'
import { loadPhoto } from '../../ui/photo'
import type { Demo } from '../types'
import type { hatchGamutWarning } from './mask'
import type { OutOfGamutParams } from './meta'

const demo: Demo<OutOfGamutParams> = {
  mount({ stage, controls }, params, env) {
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'display:block;width:min(100%,28rem);height:auto;margin-inline:auto'
    canvas.setAttribute('role', 'img')
    stage.append(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Missing 2D context')
    let marked: ImageData | undefined
    let plain: ImageData | undefined
    let markedCount = 0

    const toggle = env.toggle({
      label: () => env.t('warning'),
      value: false,
      onChange(on) {
        env.interacted()
        redraw()
        env.announce(on ? resultText() : '')
      },
    })
    const resultText = () => env.t(!marked ? 'working' : markedCount ? 'marked' : 'unmarked')
    const result = env.note(resultText)
    controls.append(toggle.el, result.el)

    function redraw() {
      const showMask = toggle.value && marked
      result.el.hidden = !toggle.value
      result.refresh()
      canvas.setAttribute('aria-label', env.t(showMask && markedCount ? 'photo.warning.alt' : 'photo.alt'))
      stage.dataset.markedPixels = String(showMask ? markedCount : 0)
      const image = showMask || plain
      if (image) ctx!.putImageData(image, 0, 0)
    }

    redraw()
    void loadPhoto(env.asset(`/photos/${params.photo}.jpg`), 560).then((photo) => {
      if (env.signal.aborted) return
      canvas.width = photo.width
      canvas.height = photo.height
      plain = ctx.createImageData(photo.width, photo.height)
      plain.data.set(photo.encoded)
      redraw()

      const worker = new Worker(new URL('./mask.worker.ts', import.meta.url), { type: 'module' })
      env.signal.addEventListener('abort', () => worker.terminate(), { once: true })
      worker.onerror = (error) => env.fail(error)
      worker.onmessage = guardCallback(env, ({ data }: MessageEvent<ReturnType<typeof hatchGamutWarning>>) => {
        worker.terminate()
        if (env.signal.aborted) return
        marked = ctx.createImageData(photo.width, photo.height)
        marked.data.set(data.pixels)
        markedCount = data.marked
        redraw()
        if (toggle.value) env.announce(resultText())
      })
      worker.postMessage({ photo, paper: params.paper }, [photo.encoded.buffer as ArrayBuffer])
    }).catch(env.fail)
    return { redraw }
  },
}
export default demo
