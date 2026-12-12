import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { setLang } from '../i18n/lang'
import { defineHost, demoLoaders } from './host'
import type { DemoMeta } from './types'

const metas = Object.values(import.meta.glob<{ default: DemoMeta<unknown> }>('./*/meta.ts', { eager: true }))
  .map(({ default: meta }) => meta)

const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, { sv: string; en: string }>
const shared = Object.fromEntries(
  Object.entries(ui).filter(([key]) => key.startsWith('demo.')).map(([key, text]) => [key.slice(5), text]),
)
const fills: { colour: string; bounds: number[] }[] = []
const arcs: number[][] = []
const drawImage = vi.fn()
const putImageData = vi.fn()
let consoleError: ReturnType<typeof vi.spyOn>

beforeAll(() => defineHost(demoLoaders))

beforeEach(() => {
  document.documentElement.lang = 'sv'
  fills.length = 0
  arcs.length = 0
  drawImage.mockClear()
  putImageData.mockClear()
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  // Canvas drawing and image decoding are the browser boundaries. Record draw
  // commands and leave the lesson, host, translations, and controls running.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    const pixels = (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) })
    const ctx = {
      fillStyle: '',
      fillRect(...bounds: number[]) { fills.push({ colour: ctx.fillStyle, bounds }) },
      arc(...args: number[]) { arcs.push(args) },
      beginPath() {},
      clearRect() {},
      ellipse() {},
      fill() {},
      fillText() {},
      lineTo() {},
      moveTo() {},
      stroke() {},
      strokeRect() {},
      createImageData: pixels,
      getImageData(_x: number, _y: number, width: number, height: number) { return pixels(width, height) },
      drawImage,
      putImageData,
    }
    return ctx as unknown as CanvasRenderingContext2D
  })
})

afterEach(() => {
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  expect(consoleError).not.toHaveBeenCalled()
})

async function openStep(id: string) {
  const { demo } = parse(readFileSync(`src/content/steps/${id}.yaml`, 'utf8')) as {
    demo: { kind: string; params?: unknown; messages: Record<string, unknown> }
  }
  const params = metas.find(meta => meta.kind === demo.kind)!.params.parse(demo.params ?? {})
  document.body.innerHTML = `
    <article data-step="${id}">
      <div class="work">
        <div class="surround"><demo-host data-kind="${demo.kind}"><script type="application/json"></script></demo-host></div>
        <div data-stage-caption></div>
      </div>
      <div data-demo-controls></div>
    </article>`
  document.querySelector('script')!.textContent = JSON.stringify({ params, messages: demo.messages, shared })
  const controls = document.querySelector<HTMLElement>('[data-demo-controls]')!
  const caption = document.querySelector<HTMLElement>('[data-stage-caption]')!
  await vi.waitFor(() => expect(controls.childElementCount).toBeGreaterThan(0))
  const stage = document.querySelector<HTMLElement>('.demo-stage')!
  return {
    stage,
    controls,
    caption,
    canvas: stage.querySelector('canvas')!,
    option: (id: string) => controls.querySelector<HTMLButtonElement>(`[data-option="${id}"]`)!,
    output: () => controls.querySelector('output')!.textContent,
    reset: () => controls.querySelector<HTMLButtonElement>('.reset')!.click(),
  }
}

function stubPhoto() {
  const original = { width: 160, height: 100, close: vi.fn() }
  const photo = new Blob([], { type: 'image/png' })
  vi.stubGlobal('fetch', vi.fn(async () => new Response(photo)))
  return original
}

it('changes the surround without redrawing or replacing the photograph', async () => {
  const bitmap = stubPhoto()
  vi.stubGlobal('createImageBitmap', vi.fn(async () => bitmap))
  const { stage, canvas, option, output } = await openStep('surround')
  await vi.waitFor(() => expect(putImageData).toHaveBeenCalled())
  const calls = putImageData.mock.calls.length
  const field = stage.querySelector<HTMLElement>('[data-photo-surround]')!
  const initialBackground = field.style.backgroundColor
  option('black').click()
  expect(field.style.backgroundColor).not.toBe(initialBackground)
  expect(output()).toContain('Svart bakgrund')
  setLang('en')
  expect(output()).toContain('Black surround')
  expect(canvas.getAttribute('aria-label')).toContain('shaded woodland')
  expect(field.querySelector('canvas')).toBe(canvas)
  expect(putImageData).toHaveBeenCalledTimes(calls)
})

it('cancels the afterimage countdown on a mode switch and shows grey after a new countdown', async () => {
  const { controls, caption, option } = await openStep('eye-adapts')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  const action = controls.querySelector<HTMLButtonElement>('button:not([data-option])')!
  action.click()
  expect(caption.textContent).toContain('20 s kvar')
  option('compare').click()
  expect(action.hidden).toBe(true)
  vi.advanceTimersByTime(20_000)
  expect(caption.textContent).toContain('samma färgvärden')
  const [left, right] = [fills.at(-3), fills.at(-1)]
  expect(left?.colour).toBe(right?.colour)
  expect(left?.bounds[0]).toBeLessThan(right!.bounds[0]!)
  option('afterimage').click()
  expect(action.textContent).toBe('Starta nedräkning')
  action.click()
  vi.advanceTimersByTime(20_000)
  expect(caption.textContent).toContain('nu neutralgrått')
  expect(action.textContent).toContain('varma fältet igen')
})

it('reveals the neutral field without a countdown when reduced motion is requested', async () => {
  const media = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation(query =>
    Object.defineProperty(media(query), 'matches', { value: query === '(prefers-reduced-motion: reduce)' }),
  )
  const { controls, canvas } = await openStep('eye-adapts')
  const reveal = controls.querySelector<HTMLButtonElement>('button:not([data-option])')!
  expect(reveal.textContent).toBe('Visa grått')
  reveal.click()
  expect(canvas.getAttribute('aria-label')).toContain('Neutralgrått fält')
  reveal.click()
  expect(canvas.getAttribute('aria-label')).toContain('Varmt orange fält')
})

it('highlights a different measured point for each device and resets to sRGB', async () => {
  const { option, output, reset } = await openStep('same-numbers')
  const sRgb = output()
  expect(sRgb).toContain('61,60')
  const initial = arcs.slice(-3).map(arc => arc[2])
  option('a98rgb').click()
  expect(output()).toContain('71,68')
  expect(arcs.slice(-3).map(arc => arc[2])).toEqual([5, 8, 5])
  option('p3').click()
  expect(output()).toContain('72,62')
  expect(arcs.slice(-3).map(arc => arc[2])).toEqual([5, 5, 8])
  setLang('en')
  expect(output()).toContain('72.62')
  reset()
  expect(option('srgb').getAttribute('aria-checked')).toBe('true')
  expect(arcs.slice(-3).map(arc => arc[2])).toEqual(initial)
})

it('moves the profile diagram highlight and readout together with the arrow keys', async () => {
  const { stage, option, output, reset } = await openStep('profile-chain')
  const first = stage.querySelector('[data-highlighted]')?.getAttribute('data-link')
  expect(first).toBe('camera')
  option('camera').focus()
  option('camera').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  expect(document.activeElement).toBe(option('screen'))
  expect(stage.querySelector('[data-highlighted]')?.getAttribute('data-link')).toBe('screen')
  expect(output()).toContain('Skärmprofilen')
  reset()
  expect(stage.querySelector('[data-highlighted]')?.getAttribute('data-link')).toBe(first)
})

it('returns from a display link to the lab link when a different paper is picked', async () => {
  const { stage, option, output, reset } = await openStep('lab-profile')
  option('screen').click()
  expect(stage.querySelector('[data-highlighted]')?.getAttribute('data-link')).toBe('screen')
  option('matte').click()
  expect(option('lab').getAttribute('aria-checked')).toBe('true')
  expect(stage.querySelector('[data-highlighted]')?.textContent).toContain('matt papper')
  setLang('en')
  expect(output()).toContain('Matte paper profile')
  reset()
  expect(option('glossy').getAttribute('aria-checked')).toBe('true')
  expect(output()).toContain('Glossy paper profile')
})

it('replaces neutral calibration patches with a colour chart during profiling', async () => {
  const { option, output } = await openStep('calibration')
  expect(fills.filter(fill => fill.bounds[3] === 70)).toHaveLength(5)
  expect(output()).toContain('ställa in vitpunkt')
  fills.length = 0
  option('profile').click()
  expect(new Set(fills.filter(fill => fill.bounds[3] === 46).map(fill => fill.colour)).size).toBe(6)
  expect(fills.filter(fill => fill.bounds[3] === 70)).toHaveLength(0)
  expect(output()).toContain('sparar skärmens uppmätta svar')
  setLang('en')
  expect(output()).toContain('measured display response')
})

it('changes only the selected room feature and resets all three switches', async () => {
  const { controls, reset } = await openStep('the-room')
  const [windowSwitch, lamp, wall] = controls.querySelectorAll<HTMLButtonElement>('[role="switch"]')
  const outputs = () => [...controls.querySelectorAll('output')].map(output => output.textContent)
  const initial = outputs()
  lamp!.click()
  expect(outputs()).toEqual([initial[0], expect.stringContaining('varmare ton'), initial[2]])
  windowSwitch!.click()
  wall!.click()
  expect(outputs().every((text, index) => text !== initial[index])).toBe(true)
  reset()
  expect(outputs()).toEqual(initial)
  expect([...controls.querySelectorAll('[role="switch"]')].map(button => button.getAttribute('aria-checked')))
    .toEqual(['false', 'false', 'false'])
})

it('selects a brightness example by tapping its scaled bar and ignores gaps', async () => {
  const { canvas, option, output, reset } = await openStep('phones-and-hdr')
  canvas.getBoundingClientRect = () => ({ top: 100, height: 140 }) as DOMRect
  const hit = (y: number) => canvas.dispatchEvent(new MouseEvent('click', { clientY: 100 + y / 2 }))
  hit(210)
  expect(option('hdr').getAttribute('aria-checked')).toBe('true')
  expect(output()).toMatch(/1\s?600 cd\/m²/)
  hit(198)
  expect(option('hdr').getAttribute('aria-checked')).toBe('true')
  option('laptop').click()
  expect(output()).toContain('333 cd/m²')
  reset()
  expect(option('print').getAttribute('aria-checked')).toBe('true')
  expect(output()).toContain('25 cd/m²')
})

it('discards an in-flight JPEG encode after the quality selection moves on', async () => {
  const original = stubPhoto()
  const decodes: ((bitmap: ImageBitmap) => void)[] = []
  const qualities: number[] = []
  vi.stubGlobal('createImageBitmap', vi.fn(async (blob: Blob) => {
    if (blob.type !== 'image/jpeg') return original
    return new Promise<ImageBitmap>(resolve => decodes.push(resolve))
  }))
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback, type, quality) => {
    qualities.push(quality!)
    callback(new Blob([], { type }))
  })

  const { stage, controls, caption, output } = await openStep('file-format')
  await vi.waitFor(() => expect(decodes).toHaveLength(1))
  const input = controls.querySelector<HTMLInputElement>('input[type=range]')!
  input.value = '35'
  input.dispatchEvent(new Event('input'))
  input.dispatchEvent(new Event('change'))
  expect(qualities).toEqual([0.95])

  const obsolete = { close: vi.fn() } as unknown as ImageBitmap
  decodes[0]!(obsolete)
  await vi.waitFor(() => expect(decodes).toHaveLength(2))
  expect(qualities).toEqual([0.95, 0.35])
  expect(obsolete.close).toHaveBeenCalledOnce()
  expect(stage.dataset.quality).toBeUndefined()
  expect(drawImage.mock.calls.every(([source]) => source !== obsolete)).toBe(true)

  const current = { close: vi.fn() } as unknown as ImageBitmap
  decodes[1]!(current)
  await vi.waitFor(() => expect(stage.dataset.quality).toBe('35'))
  expect(caption.textContent).toContain('35 %')
  expect(output()).toContain('0,00')
  expect(drawImage).toHaveBeenCalledWith(current, 0, 0, 512, 288)
  expect(current.close).toHaveBeenCalledOnce()
})
