// A photograph drawn through a per-pixel colour map, with Canvas 2D in the
// default colour space (sRGB). While a control is dragged the view draws a copy
// at most 480 px on its long edge; on release it draws the full file. Pixels a
// map pushes above the screen's range are drawn clipped and hatched, and
// reported when they are a share of the picture that can be seen. The view has
// no text of its own: its alt text and its failure message come from the
// caller and are read again on every `refresh()`.
import { SCREEN_MAX } from '../colour/display'
import type { Vec3 } from '../colour/spaces'
import { srgbEncode } from '../colour/transfer'
import type { Text } from './text'

/** The long edge of the copy drawn while a control is being dragged. */
const DRAG_EDGE = 480

/**
 * The hatching's diagonal stripes: as many across the picture's width at any
 * size, so that the 480 px copy and the full file look alike; a third of each
 * period dark, in the page's text colour; never finer than 3 pixels a period.
 */
const HATCH_STRIPES = 60
const HATCH_MIN_PERIOD = 3
const HATCH_TONE = 26

/**
 * A draw reports that it goes beyond the screen only when at least one pixel in
 * this many of those drawn is beyond it. A note must point at something a
 * learner can find: a few hundred scattered pixels of a large photograph are
 * capped and hatched like any other, but nobody can see them as hatching.
 */
export const NOTICEABLE_BEYOND_ONE_IN = 1000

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
  const [photo] = await loadPhotos(url, [longEdge])
  return photo!
}

/** Fetches and decodes `url` once, and gives one photograph per long edge. */
async function loadPhotos(url: string, longEdges: number[]): Promise<Photo[]> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`loadPhoto: ${url} answered ${response.status}`)
  const bitmap = await createImageBitmap(await response.blob())
  try {
    return longEdges.map((longEdge) => scaled(bitmap, longEdge))
  } finally {
    bitmap.close()
  }
}

function scaled(bitmap: ImageBitmap, longEdge: number): Photo {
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
}

/**
 * Puts `photo`, through `map` if given, at the top left of the context's canvas,
 * one image pixel per canvas pixel; the caller sizes the canvas to the photo.
 * Without a map the encoded values are drawn unchanged. Every pixel beyond the
 * screen is capped and hatched; `overRange` is true only when at least one in
 * `NOTICEABLE_BEYOND_ONE_IN` of the pixels drawn is beyond it.
 */
export function drawPhoto(ctx: CanvasRenderingContext2D, photo: Photo, map?: PixelMap): { overRange: boolean } {
  const { width, height, encoded } = photo
  const image = ctx.createImageData(width, height)
  const out = image.data
  let beyond = 0
  if (!map) {
    out.set(encoded)
  } else {
    const linear: Vec3 = [0, 0, 0]
    const period = Math.max(HATCH_MIN_PERIOD, width / HATCH_STRIPES)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        map(encoded[i]! / 255, encoded[i + 1]! / 255, encoded[i + 2]! / 255, linear)
        const over = linear[0] > SCREEN_MAX || linear[1] > SCREEN_MAX || linear[2] > SCREEN_MAX
        if (over) beyond++
        if (over && (x + y) % period < period / 3) {
          out[i] = out[i + 1] = out[i + 2] = HATCH_TONE
        } else {
          for (let c = 0; c < 3; c++) out[i + c] = Math.round(255 * srgbEncode(Math.min(1, Math.max(0, linear[c]!))))
        }
        out[i + 3] = 255
      }
    }
  }
  ctx.putImageData(image, 0, 0)
  return { overRange: beyond > 0 && beyond * NOTICEABLE_BEYOND_ONE_IN >= width * height }
}

/** The two sizes a view draws: the copy for a drag and the full file. */
export interface ViewPhotos {
  drag: Photo
  full: Photo
}

/**
 * Fetches and decodes `url` once into the two sizes a view draws. Hand the
 * result to several views of the same photograph as their `photos`, so that
 * the file is fetched and decoded once for all of them.
 */
export async function loadViewPhotos(url: string): Promise<ViewPhotos> {
  const [drag, full] = await loadPhotos(url, [DRAG_EDGE, Infinity])
  return { drag: drag!, full: full! }
}

/** How far one press of an arrow key moves the picking marker: 2 % of the picture's width or height. */
const PICK_STEP = 0.02

let count = 0

/**
 * A photograph on a canvas that fills its container's width. `setMap(map, false)`
 * draws the 480 px copy, for every event of a drag; `setMap(map, true)` draws
 * the full file, once the value is settled. `onDraw` is called after every
 * draw (the first after the load, then one per `setMap`) with the full file's
 * report: a draw of the full file reports its own result, and a draw of the
 * copy repeats what the last draw of the full file reported (nothing beyond
 * the screen before there was one). The copy's hatching still follows the copy.
 *
 * With `onPick` (which needs `pickLabel`, the name of the picking control), a
 * layer over the picture is one tab stop. A marker shows the point to pick,
 * starting at the centre: a tap moves it there and picks, the arrow keys move
 * it by 2 % of the picture's width or height, and Enter or Space picks.
 * `onPick` receives the pixel of the full file under the point, its column and
 * row and its encoded values on 0..1. `movePickerTo` takes full-file pixel
 * coordinates and returns the sampled colour without firing `onPick`.
 *
 * With `photos` the view draws a photograph loaded once for several views
 * (`loadViewPhotos(url)`) instead of fetching `url` itself.
 *
 * A failed load replaces the picture with `failedText()`, logs the error and
 * ignores later maps.
 */
export function createPhotoView(o: {
  url: string
  /** The photograph at `url`, already being loaded by `loadViewPhotos` and shared with other views. */
  photos?: Promise<ViewPhotos>
  alt: Text
  map?: PixelMap
  onDraw?(result: { overRange: boolean }): void
  onPick?(x: number, y: number, rgb: Vec3): void
  onError?(error: unknown): void
  pickLabel?: Text
  failedText: Text
}): {
  el: HTMLElement
  setMap(map: PixelMap | undefined, settled: boolean): void
  movePickerTo(x: number, y: number): Vec3 | undefined
  refresh(): void
} {
  if (o.onPick && !o.pickLabel) throw new Error('createPhotoView: onPick needs a pickLabel')
  const el = document.createElement('div')
  el.className = 'photo-view'
  const canvas = document.createElement('canvas')
  canvas.id = `photo-${++count}`
  canvas.setAttribute('role', 'img')
  el.append(canvas)

  let map = o.map
  let settled = true
  let photos: ViewPhotos | undefined
  let failed: HTMLElement | undefined
  // What the last draw of the full file reported. The copy drawn during a drag
  // can differ from it (downscaling averages bright specks away), so a drag
  // reports this instead, and nothing flickers while the slider moves.
  let overRange = false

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
    if (settled) overRange = result.overRange
    o.onDraw?.({ overRange })
  }

  const reportError = o.onError ?? ((error: unknown) => console.error(error))
  const picker = o.onPick && createPicker(el, canvas, (x, y, rgb) => {
    try {
      o.onPick!(x, y, rgb)
    } catch (error) {
      reportError(error)
    }
  }, () => photos?.full)

  const refresh = (): void => {
    canvas.setAttribute('aria-label', o.alt())
    if (picker) picker.control.setAttribute('aria-label', o.pickLabel!())
    if (failed) failed.textContent = o.failedText()
  }

  refresh()

  // Only a failed load shows the failure text. Draw and callback errors go to the host.
  void (o.photos ?? loadViewPhotos(o.url)).then(
    (loaded) => {
      photos = loaded
      draw()
    },
    (error: unknown) => {
      console.error(error)
      failed = document.createElement('p')
      failed.className = 'photo-failed'
      el.replaceChildren(failed)
      refresh()
    },
  ).catch(reportError)

  return {
    el,
    setMap(next, isSettled) {
      map = next
      settled = isSettled
      draw()
    },
    movePickerTo: (x, y) => picker?.movePickerTo(x, y),
    refresh,
  }
}

/**
 * The picking layer over `canvas`: a focusable element with the marker inside.
 * It is an application region, so that a screen reader in browse mode hands it
 * the arrow keys, and it is described by the picture's alt text.
 */
function createPicker(
  el: HTMLElement,
  canvas: HTMLCanvasElement,
  onPick: (x: number, y: number, rgb: Vec3) => void,
  full: () => Photo | undefined,
) {
  const control = document.createElement('div')
  control.className = 'photo-pick'
  control.tabIndex = 0
  control.setAttribute('role', 'application')
  control.setAttribute('aria-describedby', canvas.id)
  const marker = document.createElement('div')
  marker.className = 'photo-marker'
  control.append(marker)
  el.append(control)

  // The marker's place as a share of the picture's width and height.
  let at = { x: 0.5, y: 0.5 }
  const clamp = (v: number) => Math.min(1, Math.max(0, Math.round(v * 1e6) / 1e6))
  const moveTo = (x: number, y: number): void => {
    at = { x: clamp(x), y: clamp(y) }
    marker.style.left = `${at.x * 100}%`
    marker.style.top = `${at.y * 100}%`
  }
  const sample = ({ width, encoded }: Photo, x: number, y: number): Vec3 => {
    const i = (y * width + x) * 4
    return [encoded[i]! / 255, encoded[i + 1]! / 255, encoded[i + 2]! / 255]
  }
  const pick = (): void => {
    const photo = full()
    if (!photo) return
    const x = Math.min(photo.width - 1, Math.floor(at.x * photo.width))
    const y = Math.min(photo.height - 1, Math.floor(at.y * photo.height))
    onPick(x, y, sample(photo, x, y))
  }
  moveTo(at.x, at.y)

  control.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect()
    moveTo((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height)
    pick()
  })
  const moves: Record<string, [number, number]> = {
    ArrowLeft: [-PICK_STEP, 0],
    ArrowRight: [PICK_STEP, 0],
    ArrowUp: [0, -PICK_STEP],
    ArrowDown: [0, PICK_STEP],
  }
  control.addEventListener('keydown', (event) => {
    // A key with a modifier is the browser's (Alt+← is Back, Shift+arrow selects), as on the rest of the page.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const move = moves[event.key]
    if (move) {
      moveTo(at.x + move[0], at.y + move[1])
    } else if (event.key === 'Enter' || event.key === ' ') {
      pick()
    } else {
      return
    }
    event.preventDefault()
  })
  return {
    control,
    movePickerTo(x: number, y: number): Vec3 | undefined {
      const photo = full()
      if (!photo || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= photo.width || y >= photo.height) return
      moveTo((x + 0.5) / photo.width, (y + 0.5) / photo.height)
      return sample(photo, x, y)
    },
  }
}
