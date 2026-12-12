import { guardCallback } from '../callback'
import { srgbDecode } from '../../colour/transfer'
import { createPhotoView, loadViewPhotos, type Photo, type PixelMap, type ViewPhotos } from '../../ui/photo'
import { paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import { paintBins } from '../../ui/histogram'
import type { HistogramParams } from './meta'
import { byte, exposure, histogram, toneBand, warnings } from '../histogram-pixels'

const highlights = [1, 0.02, 0.02] as const
const shadows = [0.02, 0.10, 1] as const
const marked = [srgbDecode(0.96), srgbDecode(0.72), srgbDecode(0.24)] as const

const imageHistogram: Demo<HistogramParams> = {
  mount({ stage, controls, caption }, params, env) {
    const url = env.asset(`/photos/${params.photo}.jpg`)
    const photos = loadViewPhotos(url)
    let images: ViewPhotos | undefined
    let table = exposure(0)
    let stats: ReturnType<typeof histogram> | undefined
    let selected: number | undefined
    let warning = false
    let interacted = false
    let frame = 0

    const map: PixelMap = (r, g, b, out) => {
      const ri = byte(r)
      const gi = byte(g)
      const bi = byte(b)
      const red = table.bytes[ri]!
      const green = table.bytes[gi]!
      const blue = table.bytes[bi]!
      const clip = warning ? warnings(red, green, blue) : undefined
      const overlay = clip === 'white' ? highlights : clip === 'black' ? shadows
        : selected !== undefined && toneBand(red, green, blue) === selected ? marked : undefined
      out[0] = overlay?.[0] ?? table.linear[ri]!
      out[1] = overlay?.[1] ?? table.linear[gi]!
      out[2] = overlay?.[2] ?? table.linear[bi]!
    }

    const photo = env.keep(createPhotoView({
      onError: env.fail,
      url,
      photos,
      alt: () => env.t('photo.alt'),
      failedText: () => env.shared('photo.failed'),
      map,
      pickLabel: () => env.t('photo.pick'),
      onPick(_x, _y, rgb) {
        const [red, green, blue] = rgb.map((component) => table.bytes[byte(component)]!) as [number, number, number]
        select(toneBand(red, green, blue))
      },
    }))
    const graph = paintSurface(512, 132, () => env.t('graph.alt'))
    const selector = document.createElement('div')
    selector.style.cssText = 'position:relative;cursor:crosshair;'
    selector.tabIndex = 0
    selector.setAttribute('role', 'slider')
    selector.setAttribute('aria-valuemin', '0')
    selector.setAttribute('aria-valuemax', '255')
    selector.append(graph.el)
    const imagesAndGraph = document.createElement('div')
    imagesAndGraph.className = 'photo-and-wedge'
    imagesAndGraph.append(photo.el, selector)
    stage.append(imagesAndGraph)
    const legend = document.createElement('p')
    caption.append(legend)
    const result = env.readout(() => env.t('result'))

    const graphValue = (): string => env.t('graph.value', { level: env.format(selected ?? 127) })
    const refresh = (): void => {
      graph.refresh()
      legend.textContent = env.t('graph.scale')
      selector.setAttribute('aria-label', env.t('graph.pick'))
      selector.setAttribute('aria-valuenow', String(selected ?? 127))
      selector.setAttribute('aria-valuetext', graphValue())
      if (stats) paintBins(graph.ctx, stats.bins, { marker: selected })
      else paintBins(graph.ctx, new Uint32Array(256))
      if (!interacted || !stats) {
        result.set(env.t('ready'))
        return
      }
      const tone = selected === undefined
        ? env.t('none-selected')
        : env.t('selected', { level: env.format(selected), count: env.format(stats.bins[selected]!) })
      const clipping = warning
        ? ` ${env.t('clips', { blocked: env.format(stats.blocked), blown: env.format(stats.blown) })}`
        : ''
      result.set(tone + clipping)
    }
    const compute = (image: Photo): void => { stats = histogram(image.encoded, table.bytes) }
    const draw = (settled: boolean, value: number): void => {
      table = exposure(value)
      photo.setMap(map, settled)
      if (images) compute(settled ? images.full : images.drag)
      if (settled) refresh()
      else if (stats) paintBins(graph.ctx, stats.bins, { marker: selected })
    }
    const interact = (): void => {
      interacted = true
      env.interacted()
    }
    const select = (tone: number): void => {
      selected = Math.min(255, Math.max(0, tone))
      photo.setMap(map, true)
      if (images) compute(images.full)
      interact()
      refresh()
    }
    const setSelection = (event: MouseEvent): void => {
      const bounds = selector.getBoundingClientRect()
      select(Math.floor(256 * (event.clientX - bounds.left) / bounds.width))
    }
    selector.addEventListener('click', guardCallback(env, setSelection), { signal: env.signal })
    selector.addEventListener('keydown', guardCallback(env, (event: KeyboardEvent) => {
      const at = selected ?? 127
      const candidates = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: 255 }
      if (!Object.hasOwn(candidates, event.key)) return
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      event.preventDefault()
      select(candidates[event.key as keyof typeof candidates])
    }), { signal: env.signal })

    const cancelFrame = (): void => cancelAnimationFrame(frame)
    env.signal.addEventListener('abort', cancelFrame, { once: true })
    const control = env.slider({
      visibleLabel: true,
      min: -3, max: 3, step: 0.25, value: 0,
      label: () => env.t('exposure'),
      decrease: () => env.t('less'),
      increase: () => env.t('more'),
      format: (value) => env.t('stops', { value: env.format(value) }),
      onInput(value) {
        interact()
        cancelFrame()
        frame = requestAnimationFrame(guardCallback(env, () => draw(false, value)))
      },
      onCommit(value) {
        cancelFrame()
        draw(true, value)
      },
    })
    controls.append(control.el)
    if (params.warning) {
      const toggle = env.toggle({
        label: () => env.t('warning'),
        value: false,
        onChange(value) {
          warning = value
          interact()
          draw(true, control.value)
        },
      })
      const key = env.note(() => env.t('warning.key'))
      controls.append(toggle.el, key.el)
    }
    controls.append(result.el)
    void photos.then((loaded) => {
      if (env.signal.aborted) return
      images = loaded
      compute(loaded.full)
      refresh()
    }, () => { /* The photo view displays the failure. */ }).catch(env.fail)
    refresh()
    return { redraw: refresh }
  },
}
export default imageHistogram
