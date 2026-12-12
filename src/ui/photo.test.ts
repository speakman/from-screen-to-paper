import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Vec3 } from '../colour/spaces'
import { srgbDecode } from '../colour/transfer'
import { createPhotoView, drawPhoto, loadPhoto, loadViewPhotos, NOTICEABLE_BEYOND_ONE_IN, type Photo } from './photo'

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

  it("takes a channel within a millionth above the screen's white as rounding, not as beyond the screen", () => {
    const white = { width: 8, height: 8, encoded: new Uint8ClampedArray(8 * 8 * 4).fill(255) }
    const justOver = (_r: number, _g: number, _b: number, out: [number, number, number]) => {
      out[0] = out[1] = 1
      out[2] = 1 + 1e-7
    }
    const { ctx, put } = fakeContext()
    expect(drawPhoto(ctx, white, justOver)).toEqual({ overRange: false })
    expect(new Set(put[0]!.data)).toEqual(new Set([255]))
    const clearlyOver = (_r: number, _g: number, _b: number, out: [number, number, number]) => {
      out[0] = out[1] = 1
      out[2] = 1.001
    }
    expect(drawPhoto(fakeContext().ctx, white, clearlyOver)).toEqual({ overRange: true })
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

  /** A black photograph of `width` × `height` whose first `white` pixels, row by row, are white. */
  const withWhite = (width: number, height: number, white: number): Photo => {
    const encoded = new Uint8ClampedArray(width * height * 4)
    for (let i = 0; i < width * height; i++) encoded.fill(i < white ? 255 : 0, i * 4, i * 4 + 3).fill(255, i * 4 + 3, i * 4 + 4)
    return { width, height, encoded }
  }

  it('reports a draw as beyond the screen only from one pixel in a thousand, at any size, and hatches every pixel beyond it', () => {
    expect(NOTICEABLE_BEYOND_ONE_IN).toBe(1000)
    // The full file and a copy of another size: 10 000 and 12 000 pixels.
    for (const [width, height] of [
      [1000, 10],
      [480, 25],
    ] as const) {
      const at = (width * height) / NOTICEABLE_BEYOND_ONE_IN
      for (const [white, reported] of [
        [at - 1, false],
        [at, true],
        [at + 1, true],
      ] as const) {
        const { ctx, put } = fakeContext()
        expect(drawPhoto(ctx, withWhite(width, height, white), doubled), `${width} × ${height}, ${white} beyond`).toEqual({ overRange: reported })
        // Below the share too, each pixel beyond is capped or hatched: none is drawn as anything but white or the hatching's grey.
        const drawn = new Set<number>()
        for (let i = 0; i < white; i++) drawn.add(put[0]!.data[i * 4]!)
        expect([...drawn].every((v) => v === 255 || v < 128), `${width} × ${height}`).toBe(true)
        expect(drawn.has(255)).toBe(true)
      }
    }
  })
})

it('reports a draw exception to the host without displaying a load failure', async () => {
  stubLoad(8, 8, () => [0, 0, 0])
  const error = new Error('render failure')
  const onError = vi.fn()
  const view = createPhotoView({
    url: '/photo.jpg',
    alt: () => 'Photo',
    failedText: () => 'Missing photo',
    onError,
    onDraw() { throw error },
  })
  await vi.waitFor(() => expect(onError).toHaveBeenCalledExactlyOnceWith(error))
  expect(view.el.querySelector('canvas')).not.toBeNull()
  expect(view.el.textContent).not.toContain('Missing photo')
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
    view.setMap(doubled, true)
    expect(onDraw).toHaveBeenCalledTimes(2)
    expect(onDraw).toHaveBeenLastCalledWith({ overRange: true })
    expect(put.at(-1)!.width).toBe(600)
    view.setMap(doubled, false)
    expect(onDraw).toHaveBeenCalledTimes(3)
    expect(put.at(-1)!.width).toBe(480)
    view.setMap(undefined, true)
    expect(onDraw).toHaveBeenCalledTimes(4)
    expect(onDraw).toHaveBeenLastCalledWith({ overRange: false })
    expect(put.at(-1)!.width).toBe(600)
    expect(view.el.querySelector('[data-over-range]')).toBeNull()
    expect(view.el.hasAttribute('data-over-range')).toBe(false)
  })

  it('reports by the same share for the copy drawn during a drag as for the full file', async () => {
    // A tenth of the picture beyond the screen, or a single pixel of it.
    for (const [pixel, reported] of [
      [(x: number) => (x < 160 ? 255 : 0), true],
      [(x: number, y: number) => (x === 0 && y === 0 ? 255 : 0), false],
    ] as const) {
      stubLoad(1600, 1000, (x, y) => {
        const v = pixel(x, y)
        return [v, v, v]
      })
      const onDraw = vi.fn()
      const view = createPhotoView({ url: '/photos/p.jpg', alt: () => 'a', failedText: () => 'x', map: doubled, onDraw })
      await vi.waitFor(() => expect(onDraw).toHaveBeenCalledTimes(1))
      expect(onDraw, 'full file').toHaveBeenLastCalledWith({ overRange: reported })
      view.setMap(doubled, false)
      expect(onDraw, 'the copy for a drag').toHaveBeenLastCalledWith({ overRange: reported })
      view.setMap(doubled, true)
      expect(onDraw, 'full file again').toHaveBeenLastCalledWith({ overRange: reported })
      vi.restoreAllMocks()
    }
  })

  it("reports the full file's result during a drag although the copy's differs, and the copy's hatching follows the copy", async () => {
    // The copy samples every 3⅓th column of the full file's 1600 (columns 0, 3, 6, 10, …).
    // Bright specks in every column ending in 1 are a tenth of the full file and none of the copy;
    // a bright first column is a sixteen-hundredth of the full file and a four-hundred-and-eightieth of the copy.
    for (const [pixel, full, copy] of [
      [(x: number) => (x % 10 === 1 ? 255 : 0), true, false],
      [(x: number) => (x === 0 ? 255 : 0), false, true],
    ] as const) {
      const { put } = stubLoad(1600, 1000, (x) => {
        const v = pixel(x)
        return [v, v, v]
      })
      const onDraw = vi.fn()
      const view = createPhotoView({ url: '/photos/p.jpg', alt: () => 'a', failedText: () => 'x', map: doubled, onDraw })
      await vi.waitFor(() => expect(onDraw).toHaveBeenCalledTimes(1))
      expect(onDraw, 'settled').toHaveBeenLastCalledWith({ overRange: full })
      for (let i = 0; i < 3; i++) {
        view.setMap(doubled, false)
        expect(onDraw, 'during the drag').toHaveBeenLastCalledWith({ overRange: full })
      }
      const drawn = put.at(-1)!
      expect(drawn.width).toBe(480)
      // The copy's first pixel is beyond the screen only in the second picture, and hatched there.
      expect(drawn.data[0], 'hatching of the copy').toBe(copy ? 26 : 0)
      view.setMap(undefined, true)
      expect(onDraw, 'settled on the screen').toHaveBeenLastCalledWith({ overRange: false })
      view.setMap(doubled, false)
      expect(onDraw, 'a drag after a settled draw within the screen').toHaveBeenLastCalledWith({ overRange: false })
      view.setMap(doubled, true)
      expect(onDraw, 'released').toHaveBeenLastCalledWith({ overRange: full })
      vi.restoreAllMocks()
    }
  })

  it('reports nothing beyond the screen during a drag that starts before any settled draw', async () => {
    let resolve!: (photos: { drag: Photo; full: Photo }) => void
    const photos = new Promise<{ drag: Photo; full: Photo }>((r) => (resolve = r))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => fakeContext().ctx as never)
    const onDraw = vi.fn()
    const view = createPhotoView({ url: '/photos/p.jpg', photos, alt: () => 'a', failedText: () => 'x', onDraw })
    view.setMap(doubled, false)
    resolve({ drag: photoOf([255, 255, 255]), full: photoOf([255, 255, 255]) })
    await vi.waitFor(() => expect(onDraw).toHaveBeenCalledTimes(1))
    expect(onDraw).toHaveBeenLastCalledWith({ overRange: false })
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

describe('picking in the photograph view', () => {
  // A 1000 × 500 picture whose pixels tell where they are.
  const pixel = (x: number, y: number): Vec3 => [x & 255, y & 255, x >> 8]
  const encodedAt = (x: number, y: number) => pixel(x, y).map((v) => v / 255)
  const rect = { left: 10, top: 20, width: 500, height: 250, right: 510, bottom: 270, x: 10, y: 20 } as DOMRect

  async function pickingView(label = () => 'Välj en punkt') {
    stubLoad(1000, 500, pixel)
    const onPick = vi.fn()
    const onDraw = vi.fn()
    const view = createPhotoView({ url: '/photos/p.jpg', alt: () => 'a', failedText: () => 'x', onPick, pickLabel: label, onDraw })
    document.body.append(view.el)
    view.el.querySelector('canvas')!.getBoundingClientRect = () => rect
    await vi.waitFor(() => expect(onDraw).toHaveBeenCalled())
    const control = view.el.querySelector<HTMLElement>('[tabindex="0"]')!
    const marker = view.el.querySelector<HTMLElement>('.photo-marker')!
    const click = (clientX: number, clientY: number) =>
      control.dispatchEvent(new MouseEvent('click', { clientX, clientY, bubbles: true }))
    const press = (key: string, times = 1) => {
      for (let i = 0; i < times; i++) control.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    }
    return { view, onPick, control, marker, click, press }
  }

  it('maps a tap to the full file, clamped at the edges, also while the 480 px copy is on view', async () => {
    const { view, onPick, marker, click } = await pickingView()
    click(10 + 250, 20 + 125)
    expect(onPick).toHaveBeenLastCalledWith(500, 250, encodedAt(500, 250))
    expect([marker.style.left, marker.style.top]).toEqual(['50%', '50%'])
    click(0, 0)
    expect(onPick).toHaveBeenLastCalledWith(0, 0, encodedAt(0, 0))
    click(10 + 500, 20 + 250)
    expect(onPick).toHaveBeenLastCalledWith(999, 499, encodedAt(999, 499))
    click(600, 400)
    expect(onPick).toHaveBeenLastCalledWith(999, 499, encodedAt(999, 499))
    expect([marker.style.left, marker.style.top]).toEqual(['100%', '100%'])

    view.setMap(doubled, false)
    click(10 + 150, 20 + 50)
    expect(onPick).toHaveBeenLastCalledWith(300, 100, encodedAt(300, 100))
  })

  it('moves a marker from the centre with the arrow keys by 2 % and picks with Enter or Space, as a tap there would', async () => {
    const { onPick, control, marker, click, press } = await pickingView()
    expect(control.tabIndex).toBe(0)
    expect(tabStops(control.parentElement!)).toBe(1)
    expect([marker.style.left, marker.style.top]).toEqual(['50%', '50%'])

    press('ArrowRight', 5)
    press('ArrowDown', 3)
    press('Enter')
    expect(onPick).toHaveBeenLastCalledWith(600, 280, encodedAt(600, 280))
    click(10 + 0.6 * 500, 20 + 0.56 * 250)
    expect(onPick.mock.calls.at(-1)).toEqual(onPick.mock.calls.at(-2))

    press('ArrowLeft', 2)
    press('ArrowUp', 1)
    press(' ')
    expect(onPick).toHaveBeenLastCalledWith(560, 270, encodedAt(560, 270))

    press('ArrowLeft', 60)
    press('ArrowUp', 60)
    expect([marker.style.left, marker.style.top]).toEqual(['0%', '0%'])
    press('Enter')
    expect(onPick).toHaveBeenLastCalledWith(0, 0, encodedAt(0, 0))
    press('ArrowRight', 60)
    press('ArrowDown', 60)
    expect([marker.style.left, marker.style.top]).toEqual(['100%', '100%'])
    press('Enter')
    expect(onPick).toHaveBeenLastCalledWith(999, 499, encodedAt(999, 499))
  })

  it('can position the marker on an exact full-file pixel and read it without sending a pick event', async () => {
    const { view, onPick, marker, press } = await pickingView()
    view.setMap(doubled, false)
    expect(view.movePickerTo(700, 300)).toEqual(encodedAt(700, 300))
    expect(onPick).not.toHaveBeenCalled()
    expect(parseFloat(marker.style.left)).toBeCloseTo(70.05)
    expect(parseFloat(marker.style.top)).toBeCloseTo(60.1)
    expect(view.movePickerTo(1000, 300)).toBeUndefined()
    press('Enter')
    expect(onPick).toHaveBeenLastCalledWith(700, 300, encodedAt(700, 300))
  })

  it('keeps the arrow keys and Space from scrolling the page', async () => {
    const { control } = await pickingView()
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      control.dispatchEvent(event)
      expect(event.defaultPrevented, key).toBe(true)
    }
  })

  it('leaves arrow keys and Enter with Alt, Ctrl, Meta or Shift to the browser', async () => {
    const { onPick, control, marker, press } = await pickingView()
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
      for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ']) {
        const event = new KeyboardEvent('keydown', { key, [modifier]: true, bubbles: true, cancelable: true })
        control.dispatchEvent(event)
        expect(event.defaultPrevented, `${modifier} ${key}`).toBe(false)
      }
    }
    expect([marker.style.left, marker.style.top]).toEqual(['50%', '50%'])
    expect(onPick).not.toHaveBeenCalled()

    press('ArrowRight')
    press('Enter')
    expect(marker.style.left).toBe('52%')
    expect(onPick).toHaveBeenLastCalledWith(520, 250, encodedAt(520, 250))
  })

  it('names the picking control with pickLabel, describes it with the alt text, and re-reads the label on refresh', async () => {
    let lang = 'sv'
    const { view, control } = await pickingView(() => (lang === 'sv' ? 'Välj en punkt' : 'Pick a point'))
    expect(control.getAttribute('aria-label')).toBe('Välj en punkt')
    const canvas = view.el.querySelector('canvas')!
    expect(control.getAttribute('aria-describedby')).toBe(canvas.id)
    lang = 'en'
    view.refresh()
    expect(control.getAttribute('aria-label')).toBe('Pick a point')
  })

  it('has no tab stop and no marker without onPick, and needs pickLabel with onPick', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})))
    const plain = createPhotoView({ url: '/photos/p.jpg', alt: () => 'a', failedText: () => 'x' })
    expect(tabStops(plain.el)).toBe(0)
    expect(plain.el.querySelector('.photo-marker')).toBeNull()
    expect(() => createPhotoView({ url: '/photos/p.jpg', alt: () => 'a', failedText: () => 'x', onPick: () => {} })).toThrow(/pickLabel/)
  })
})

/** How many elements inside `root` are in the tab order. */
function tabStops(root: HTMLElement): number {
  return [...root.querySelectorAll<HTMLElement>('*')].filter((e) => e.tabIndex >= 0 && e.hasAttribute('tabindex')).length
}

describe('the photograph view, loading and hatching', () => {
  it('fetches and decodes its address once', async () => {
    const { fetch } = stubLoad(1000, 500, () => [10, 20, 30])
    const onDraw = vi.fn()
    createPhotoView({ url: '/photos/once.jpg', alt: () => 'a', failedText: () => 'x', onDraw })
    await vi.waitFor(() => expect(onDraw).toHaveBeenCalled())
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(createImageBitmap).toHaveBeenCalledTimes(1)
  })

  it('two views given one loaded photograph fetch and decode it once, and both draw it', async () => {
    const { fetch } = stubLoad(1000, 500, () => [10, 20, 30])
    const photos = loadViewPhotos('/photos/shared.jpg')
    const first = vi.fn()
    const second = vi.fn()
    createPhotoView({ url: '/photos/shared.jpg', photos, alt: () => 'a', failedText: () => 'x', onDraw: first })
    createPhotoView({ url: '/photos/shared.jpg', photos, alt: () => 'b', failedText: () => 'x', onDraw: second })
    await vi.waitFor(() => expect(second).toHaveBeenCalled())
    expect(first).toHaveBeenCalled()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(createImageBitmap).toHaveBeenCalledTimes(1)
  })

  it('rejects when the file cannot be decoded, and the view then shows the failure text', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(new Blob(['not a jpeg']))))
    vi.stubGlobal('createImageBitmap', vi.fn(async () => Promise.reject(new DOMException('cannot decode', 'InvalidStateError'))))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(loadPhoto('/photos/broken.jpg', 480)).rejects.toThrow(/decode/)
    const view = createPhotoView({ url: '/photos/broken.jpg', alt: () => 'a', failedText: () => 'failed' })
    await vi.waitFor(() => expect(view.el.textContent).toBe('failed'))
    expect(view.el.querySelector('canvas')).toBeNull()
  })

  it('hatches with as many stripes across a small copy as across the full picture', () => {
    const darkRuns = (width: number) => {
      const { ctx, put } = fakeContext()
      drawPhoto(ctx, { width, height: 1, encoded: new Uint8ClampedArray(width * 4).fill(255) }, doubled)
      const row = put[0]!.data
      let runs = 0
      for (let x = 0; x < width; x++) if (row[x * 4]! < 128 && (x === 0 || row[(x - 1) * 4]! >= 128)) runs++
      return runs
    }
    expect(darkRuns(240)).toBeGreaterThan(10)
    expect(darkRuns(720)).toBe(darkRuns(240))
  })
})
