import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Vec3 } from '../colour/spaces'
import { srgbDecode } from '../colour/transfer'
import { createPhotoView, drawPhoto, loadPhoto, type Photo } from './photo'

/** A 2D context that only records what is put on it; happy-dom has no real canvas. */
function fakeContext() {
  const put: ImageData[] = []
  const ctx = {
    createImageData: (width: number, height: number) =>
      ({ width, height, data: new Uint8ClampedArray(width * height * 4) }) as ImageData,
    putImageData: vi.fn((image: ImageData) => put.push(image)),
  } as unknown as CanvasRenderingContext2D
  return { ctx, put }
}

/** A photograph of one row of the given RGB pixels. */
function photoOf(...pixels: Vec3[]): Photo {
  const encoded = new Uint8ClampedArray(pixels.flatMap(([r, g, b]) => [r, g, b, 255]))
  return { width: pixels.length, height: 1, encoded }
}

const doubled = (r: number, g: number, b: number, out: Vec3) => {
  out[0] = 2 * srgbDecode(r)
  out[1] = 2 * srgbDecode(g)
  out[2] = 2 * srgbDecode(b)
}

/**
 * Lets a photograph of `width` × `height` load: `fetch` answers, `createImageBitmap`
 * decodes, and every canvas gets a fake 2D context whose `getImageData` returns
 * `pixel(x, y)` of the full picture, sampled at the canvas's size.
 */
function stubLoad(width: number, height: number, pixel: (x: number, y: number) => Vec3) {
  const fetch = vi.fn(async () => new Response(new Blob(['jpeg'])))
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width, height, close: vi.fn() })))
  const put: ImageData[] = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    const canvas = this
    return {
      canvas,
      drawImage: vi.fn(),
      getImageData: (_x: number, _y: number, w: number, h: number) => {
        const data = new Uint8ClampedArray(w * h * 4)
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const rgb = pixel(Math.floor((x * width) / w), Math.floor((y * height) / h))
            data.set([...rgb, 255], (y * w + x) * 4)
          }
        }
        return { width: w, height: h, data } as ImageData
      },
      createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) as ImageData,
      putImageData: (image: ImageData) => put.push(image),
    } as unknown as CanvasRenderingContext2D
  } as unknown as HTMLCanvasElement['getContext'])
  return { fetch, put }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

describe('drawPhoto', () => {
  it('reproduces the encoded input exactly without a map', () => {
    const photo = photoOf([0, 0, 0], [12, 128, 250], [255, 255, 255])
    const { ctx, put } = fakeContext()
    expect(drawPhoto(ctx, photo)).toEqual({ overRange: false })
    expect(put).toHaveLength(1)
    expect([put[0]!.width, put[0]!.height]).toEqual([3, 1])
    expect([...put[0]!.data]).toEqual([...photo.encoded])
  })

  it('reproduces the input through a map that only decodes', () => {
    const photo = photoOf([0, 0, 0], [12, 128, 250], [255, 255, 255])
    const { ctx, put } = fakeContext()
    const decode = (r: number, g: number, b: number, out: Vec3) => {
      out[0] = srgbDecode(r)
      out[1] = srgbDecode(g)
      out[2] = srgbDecode(b)
    }
    expect(drawPhoto(ctx, photo, decode)).toEqual({ overRange: false })
    expect([...put[0]!.data]).toEqual([...photo.encoded])
  })

  it('reports a pixel pushed above the screen range, and hatches it', () => {
    const { ctx: whiteCtx, put: whitePut } = fakeContext()
    const white = { width: 8, height: 8, encoded: new Uint8ClampedArray(8 * 8 * 4).fill(255) }
    expect(drawPhoto(whiteCtx, white, doubled)).toEqual({ overRange: true })
    const values = new Set(whitePut[0]!.data.filter((_, i) => i % 4 === 0))
    // Clipped white and the darker stripes of the hatching.
    expect(values.has(255)).toBe(true)
    expect([...values].some((v) => v < 128)).toBe(true)

    const { ctx: blackCtx, put: blackPut } = fakeContext()
    expect(drawPhoto(blackCtx, photoOf([0, 0, 0]), doubled)).toEqual({ overRange: false })
    expect([...blackPut[0]!.data]).toEqual([0, 0, 0, 255])
  })
})

describe('loadPhoto', () => {
  it('rejects for a URL that cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })))
    await expect(loadPhoto('/photos/missing.jpg', 480)).rejects.toThrow(/missing\.jpg/)
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('network down'))))
    await expect(loadPhoto('/photos/missing.jpg', 480)).rejects.toThrow()
  })
})

describe('createPhotoView', () => {
  it('shows the failure text in place of the canvas when the photograph cannot be loaded, and refreshes it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })))
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    let lang = 'sv'
    const view = createPhotoView({
      url: '/photos/missing.jpg',
      alt: () => (lang === 'sv' ? 'En skogsstig' : 'A forest path'),
      failedText: () => (lang === 'sv' ? 'Bilden kunde inte laddas.' : 'The photograph could not be loaded.'),
    })
    document.body.append(view.el)
    expect(view.el.querySelector('canvas')!.getAttribute('aria-label')).toBe('En skogsstig')

    await vi.waitFor(() => expect(view.el.querySelector('canvas')).toBeNull())
    expect(view.el.textContent).toBe('Bilden kunde inte laddas.')
    expect(error).toHaveBeenCalled()

    lang = 'en'
    view.refresh()
    expect(view.el.textContent).toBe('The photograph could not be loaded.')
    // A map set after the failure draws nothing and does not throw.
    view.setMap(doubled, true)
    expect(view.el.querySelector('canvas')).toBeNull()
  })

  it('reports every draw through onDraw, once after the load and once per setMap, and marks nothing itself', async () => {
    const { put } = stubLoad(600, 300, () => [255, 255, 255])
    const onDraw = vi.fn()
    const view = createPhotoView({ url: '/photos/white.jpg', alt: () => 'a', failedText: () => 'x', onDraw })
    document.body.append(view.el)
    await vi.waitFor(() => expect(onDraw).toHaveBeenCalledTimes(1))
    expect(onDraw).toHaveBeenLastCalledWith({ overRange: false })
    view.setMap(doubled, false)
    expect(onDraw).toHaveBeenCalledTimes(2)
    expect(onDraw).toHaveBeenLastCalledWith({ overRange: true })
    expect(put.at(-1)!.width).toBe(480)
    view.setMap(undefined, true)
    expect(onDraw).toHaveBeenCalledTimes(3)
    expect(onDraw).toHaveBeenLastCalledWith({ overRange: false })
    expect(put.at(-1)!.width).toBe(600)
    expect(view.el.querySelector('[data-over-range]')).toBeNull()
    expect(view.el.hasAttribute('data-over-range')).toBe(false)
  })

  it('calls onDraw not at all when the load fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const onDraw = vi.fn()
    const view = createPhotoView({ url: '/photos/missing.jpg', alt: () => 'a', failedText: () => 'failed', onDraw })
    await vi.waitFor(() => expect(view.el.textContent).toBe('failed'))
    view.setMap(doubled, true)
    expect(onDraw).not.toHaveBeenCalled()
  })

  it('follows the language in its alt text', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})))
    let lang = 'sv'
    const view = createPhotoView({
      url: '/photos/slow.jpg',
      alt: () => (lang === 'sv' ? 'En skogsstig' : 'A forest path'),
      failedText: () => 'x',
    })
    const canvas = view.el.querySelector('canvas')!
    expect(canvas.getAttribute('role')).toBe('img')
    lang = 'en'
    view.refresh()
    expect(canvas.getAttribute('aria-label')).toBe('A forest path')
  })

  it('does not throw when its load fails after it has left the page', async () => {
    let fail!: (error: Error) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((_, reject) => (fail = reject))))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const view = createPhotoView({ url: '/photos/late.jpg', alt: () => 'a', failedText: () => 'failed' })
    document.body.append(view.el)
    view.el.remove()
    fail(new TypeError('network down'))
    await vi.waitFor(() => expect(view.el.textContent).toBe('failed'))
  })
})
