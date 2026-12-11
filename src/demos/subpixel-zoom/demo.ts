import type { Vec3 } from '../../colour/spaces'
import { drawPhoto, loadPhoto, type Photo } from '../../ui/photo'
import type { Demo } from '../types'
import type { SubpixelZoomParams } from './meta'

export function channelBars([r, g, b]: Vec3): [Vec3, Vec3, Vec3] {
  return [[r, 0, 0], [0, g, 0], [0, 0, b]]
}

const levels = ['full', 'crop', 'pixel', 'subpixel'] as const
type Level = typeof levels[number]
const zoomResult = { full: 'result.full', crop: 'result.crop', pixel: 'pixel.alt', subpixel: 'subpixel.alt' }

function drawCrop(input: HTMLCanvasElement, output: CanvasRenderingContext2D, level: 'full' | 'crop' | 'pixel'): void {
  const { width, height } = input
  const factor = { full: 1, crop: 8, pixel: Math.max(1, Math.min(width, height) / 10) }[level]
  const cropWidth = width / factor
  const cropHeight = height / factor
  const x = (width - cropWidth) / 2
  const y = (height - cropHeight) / 2
  output.imageSmoothingEnabled = level !== 'pixel'
  output.drawImage(input, x, y, cropWidth, cropHeight, 0, 0, output.canvas.width, output.canvas.height)
}

function drawBars(ctx: CanvasRenderingContext2D, photo: Photo): void {
  const { width, height, encoded } = photo
  const cols = Math.min(width, 5)
  const rows = Math.min(height, 3)
  const left = Math.floor((width - cols) / 2)
  const top = Math.floor((height - rows) / 2)
  const barWidth = ctx.canvas.width / (cols * 3)
  const rowHeight = ctx.canvas.height / rows
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = ((y + top) * width + x + left) * 4
      channelBars([encoded[i]!, encoded[i + 1]!, encoded[i + 2]!]).forEach((colour, channel) => {
        ctx.fillStyle = `rgb(${colour.join(',')})`
        ctx.fillRect((x * 3 + channel) * barWidth + 2, y * rowHeight + 3, barWidth - 4, rowHeight - 6)
      })
    }
  }
}

const demo: Demo<SubpixelZoomParams> = {
  mount({ stage, controls, caption }, params, env) {
    const canvas = document.createElement('canvas')
    canvas.width = 450
    canvas.height = 300
    canvas.style.cssText = 'display:block;width:100%;height:auto'
    canvas.setAttribute('role', 'img')
    const failed = document.createElement('p')
    failed.className = 'photo-failed'
    failed.hidden = true
    const label = document.createElement('span')
    caption.append(label)
    stage.append(canvas, failed)
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('Missing 2D context')
    const source = document.createElement('canvas')
    const sourceCtx = source.getContext('2d')
    if (!sourceCtx) throw new Error('Missing 2D context')
    let photo: Photo | undefined
    let level: Level = 'full'
    let pendingResult = false

    const redraw = () => {
      const alt = level === 'full' ? 'photo.alt' : zoomResult[level]
      canvas.setAttribute('aria-label', env.t(alt))
      failed.textContent = env.shared('photo.failed')
      label.textContent = env.t(`zoom.${level}`)
      if (!photo) return
      if (level === 'subpixel') drawBars(ctx, photo)
      else drawCrop(source, ctx, level)
    }
    const select = (next: Level) => {
      level = next
      env.interacted()
      redraw()
      if (photo) env.announce(env.t(zoomResult[level]))
      else pendingResult = failed.hasAttribute('hidden')
    }
    const choose = env.segmented({
      options: levels.map(id => ({ id, label: () => env.t(`zoom.${id}`) })),
      label: () => env.t('zoom'),
      value: level as Level,
      onChange: select,
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      if (level !== 'full') {
        choose.value = 'full'
        select('full')
      }
    })
    controls.append(choose.el, reset.el)

    loadPhoto(env.asset(`/photos/${params.photo}.jpg`), Infinity).then(decoded => {
      if (env.signal.aborted) return
      try {
        photo = decoded
        source.width = photo.width
        source.height = photo.height
        canvas.height = Math.round(canvas.width * photo.height / photo.width)
        drawPhoto(sourceCtx, photo)
        redraw()
        if (pendingResult) env.announce(env.t(zoomResult[level]))
        pendingResult = false
      } catch (error) {
        env.fail(error)
      }
    }, error => {
      if (env.signal.aborted) return
      console.error(error)
      canvas.hidden = true
      canvas.style.display = 'none'
      failed.hidden = false
      label.hidden = true
      if (pendingResult) env.announce(env.shared('photo.failed'))
      pendingResult = false
    })
    redraw()
    return { redraw }
  },
}
export default demo
