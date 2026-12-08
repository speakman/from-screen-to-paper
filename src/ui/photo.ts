// A photograph drawn through a per-pixel colour map, with Canvas 2D in the
// default colour space (sRGB). While a control is dragged the view draws a copy
// at most 480 px on its long edge; on release it draws the full file. Pixels a
// map pushes above the screen's range are drawn clipped and hatched, and
// reported. The view has no text of its own: its alt text and its failure
// message come from the caller and are read again on every `refresh()`.
import type { Vec3 } from '../colour/spaces'
import { srgbEncode } from '../colour/transfer'
import type { Text } from './text'

/** The long edge of the copy drawn while a control is being dragged. */
const DRAG_EDGE = 480

/** The hatching's diagonal stripes: their period and width in image pixels, and their tone, the page's text colour. */
const HATCH_PERIOD = 6
const HATCH_WIDTH = 2
const HATCH_TONE = 26

/** A decoded photograph: RGBA bytes, sRGB-encoded, row by row. */
export interface Photo {
  width: number
  height: number
  encoded: Uint8ClampedArray
}

/** Takes a pixel's encoded sRGB values on 0..1 and writes linear sRGB, which may leave 0..1, into `out`. */
export type PixelMap = (r: number, g: number, b: number, out: Vec3) => void

/**
 * Fetches and decodes the image at `url`, converted to sRGB by the browser and
 * scaled down to at most `longEdge` pixels on its long edge (never enlarged).
 * Rejects when the image cannot be loaded or decoded.
 */
export async function loadPhoto(url: string, longEdge: number): Promise<Photo> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`loadPhoto: ${url} answered ${response.status}`)
  const bitmap = await createImageBitmap(await response.blob())
  try {
    const scale = Math.min(1, longEdge / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('loadPhoto: the browser gave no 2D context')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, width, height)
    return { width, height, encoded: ctx.getImageData(0, 0, width, height).data }
  } finally {
    bitmap.close()
  }
}

/**
 * Puts `photo`, through `map` if given, at the top left of the context's canvas,
 * one image pixel per canvas pixel; the caller sizes the canvas to the photo.
 * Without a map the encoded values are drawn unchanged.
 */
export function drawPhoto(ctx: CanvasRenderingContext2D, photo: Photo, map?: PixelMap): { overRange: boolean } {
  const { width, height, encoded } = photo
  const image = ctx.createImageData(width, height)
  const out = image.data
  let overRange = false
  if (!map) {
    out.set(encoded)
  } else {
    const linear: Vec3 = [0, 0, 0]
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        map(encoded[i]! / 255, encoded[i + 1]! / 255, encoded[i + 2]! / 255, linear)
        const over = linear[0] > 1 || linear[1] > 1 || linear[2] > 1
        if (over) overRange = true
        if (over && (x + y) % HATCH_PERIOD < HATCH_WIDTH) {
          out[i] = out[i + 1] = out[i + 2] = HATCH_TONE
        } else {
          for (let c = 0; c < 3; c++) out[i + c] = Math.round(255 * srgbEncode(Math.min(1, Math.max(0, linear[c]!))))
        }
        out[i + 3] = 255
      }
    }
  }
  ctx.putImageData(image, 0, 0)
  return { overRange }
}

/**
 * A photograph on a canvas that fills its container's width. `setMap(map, false)`
 * draws the 480 px copy, for every event of a drag; `setMap(map, true)` draws
 * the full file, once the value is settled. `onDraw` receives the result of
 * every draw: the first after the load and one per `setMap`. `onPick` receives the tapped pixel of the full file, its column and
 * row and its encoded values on 0..1. A failed load replaces the canvas with
 * `failedText()`, logs the error and ignores later maps.
 */
export function createPhotoView(o: {
  url: string
  alt: Text
  map?: PixelMap
  onDraw?(result: { overRange: boolean }): void
  onPick?(x: number, y: number, rgb: Vec3): void
  failedText: Text
}): { el: HTMLElement; setMap(map: PixelMap | undefined, settled: boolean): void; refresh(): void } {
  const el = document.createElement('div')
  el.className = 'photo-view'
  const canvas = document.createElement('canvas')
  canvas.setAttribute('role', 'img')
  el.append(canvas)

  let map = o.map
  let settled = true
  let photos: { drag: Photo; full: Photo } | undefined
  let failed: HTMLElement | undefined

  const draw = (): void => {
    if (!photos || failed) return
    const photo = settled ? photos.full : photos.drag
    if (canvas.width !== photo.width || canvas.height !== photo.height) {
      canvas.width = photo.width
      canvas.height = photo.height
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('createPhotoView: the browser gave no 2D context')
    const result = drawPhoto(ctx, photo, map)
    o.onDraw?.(result)
  }

  const refresh = (): void => {
    canvas.setAttribute('aria-label', o.alt())
    if (failed) failed.textContent = o.failedText()
  }

  if (o.onPick) {
    const onPick = o.onPick
    canvas.addEventListener('click', (event) => {
      if (!photos) return
      const { full } = photos
      const rect = canvas.getBoundingClientRect()
      const x = Math.min(full.width - 1, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * full.width)))
      const y = Math.min(full.height - 1, Math.max(0, Math.floor(((event.clientY - rect.top) / rect.height) * full.height)))
      const i = (y * full.width + x) * 4
      onPick(x, y, [full.encoded[i]! / 255, full.encoded[i + 1]! / 255, full.encoded[i + 2]! / 255])
    })
  }

  refresh()

  // Only a failed load shows the failure text; an error in a draw (or in the
  // caller's onDraw) is not a load failure and propagates as such.
  void Promise.all([loadPhoto(o.url, DRAG_EDGE), loadPhoto(o.url, Infinity)]).then(
    ([drag, full]) => {
      photos = { drag, full }
      draw()
    },
    (error: unknown) => {
      console.error(error)
      failed = document.createElement('p')
      failed.className = 'photo-failed'
      canvas.replaceWith(failed)
      refresh()
    },
  )

  return {
    el,
    setMap(next, isSettled) {
      map = next
      settled = isSettled
      draw()
    },
    refresh,
  }
}
