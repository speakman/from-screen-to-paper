import { drawPhoto, loadPhoto } from '../../ui/photo'
import type { Demo } from '../types'
import type { JpegQualityParams } from './meta'

export function meanByteError(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let total = 0
  for (let i = 0; i < a.length; i += 4) {
    total += Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!)
  }
  return total / (a.length * 0.75)
}

async function compress(canvas: HTMLCanvasElement, percent: number): Promise<ImageBitmap> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(result => {
      if (result?.type === 'image/jpeg') resolve(result)
      else reject(new Error('JPEG encoding produced no JPEG'))
    }, 'image/jpeg', percent / 100)
  })
  return createImageBitmap(blob)
}

const initial = 95
const zoom = 4

const demo: Demo<JpegQualityParams> = {
  mount({ stage, controls, caption }, params, env) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 288
    canvas.style.cssText = 'display:block;width:100%;height:auto'
    canvas.setAttribute('role', 'img')
    const failed = document.createElement('p')
    failed.className = 'photo-failed'
    failed.hidden = true
    stage.append(canvas, failed)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Missing 2D context')
    const ctx = context
    ctx.imageSmoothingEnabled = false

    const scratch = document.createElement('canvas')
    const crop = document.createElement('canvas')
    crop.width = scratch.width = canvas.width / zoom
    crop.height = scratch.height = canvas.height / zoom
    const cropCtx = crop.getContext('2d')
    const decoded = scratch.getContext('2d', { willReadFrequently: true })
    if (!cropCtx || !decoded) throw new Error('Missing 2D context')

    const label = document.createElement('span')
    caption.append(label)
    const result = env.readout(() => env.t('difference'))
    result.el.hidden = true
    let committed = initial
    let wanted = initial
    let source: Uint8ClampedArray | undefined
    let error = 0
    let painted: number | undefined
    let encoding = false

    const showResult = () => {
      label.textContent = env.t('quality.value', { quality: env.format(committed, 0) })
      if (painted !== committed) return
      result.el.hidden = false
      result.set(env.t('difference.value', { error: env.format(error, 2) }))
    }
    const render = async () => {
      if (!source || encoding || env.signal.aborted) return
      encoding = true
      try {
        let target: number
        do {
          target = wanted
          const bitmap = await compress(crop, target)
          try {
            if (env.signal.aborted) return
            if (target !== wanted) continue
            decoded.drawImage(bitmap, 0, 0)
            error = meanByteError(source, decoded.getImageData(0, 0, crop.width, crop.height).data)
            ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
            painted = target
            stage.dataset.quality = String(painted)
            showResult()
          } finally {
            bitmap.close()
          }
        } while (wanted !== target)
      } catch (failure) {
        if (!env.signal.aborted) env.fail(failure)
      } finally {
        encoding = false
      }
    }
    const slider = env.slider({
      min: 5, max: 100, step: 1, value: initial,
      label: () => env.t('quality'),
      decrease: () => env.t('quality.decrease'),
      increase: () => env.t('quality.increase'),
      format: value => env.t('quality.value', { quality: env.format(value, 0) }),
      onInput(value) {
        env.interacted()
        wanted = value
        void render()
      },
      onCommit(value) {
        committed = value
        showResult()
      },
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      slider.value = committed = wanted = initial
      env.interacted()
      void render()
    })
    controls.append(slider.el, result.el, reset.el)

    loadPhoto(env.asset(`/photos/${params.photo}.jpg`), Infinity).then(photo => {
      if (env.signal.aborted) return
      try {
        const original = document.createElement('canvas')
        original.width = photo.width
        original.height = photo.height
        const src = original.getContext('2d')
        if (!src) throw new Error('Missing 2D context')
        drawPhoto(src, photo)
        cropCtx.drawImage(original, Math.floor((photo.width - crop.width) / 2),
          Math.floor((photo.height - crop.height) / 2), crop.width, crop.height, 0, 0, crop.width, crop.height)
        source = cropCtx.getImageData(0, 0, crop.width, crop.height).data
        void render()
      } catch (failure) {
        env.fail(failure)
      }
    }, failure => {
      if (env.signal.aborted) return
      console.error(failure)
      canvas.style.display = 'none'
      label.hidden = true
      failed.hidden = false
    })
    const redraw = () => {
      canvas.setAttribute('aria-label', env.t('diagram.alt'))
      failed.textContent = env.shared('photo.failed')
      showResult()
    }
    redraw()
    return { redraw }
  },
}
export default demo
