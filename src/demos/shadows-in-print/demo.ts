import { guardCallback } from '../callback'
import { srgbDecode } from '../../colour/transfer'
import { createPhotoView, loadViewPhotos, type PixelMap, type ViewPhotos } from '../../ui/photo'
import { paintBins } from '../../ui/histogram'
import { byte, histogram } from '../histogram-pixels'
import { paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import type { ShadowsParams } from './meta'
import { liftTable, shadowLimit } from './shadows'

const shadowsInPrint: Demo<ShadowsParams> = {
  mount({ stage, controls, caption }, params, env) {
    const url = env.asset(`/photos/${params.photo}.jpg`)
    const photos = loadViewPhotos(url)
    const limit = shadowLimit(params.paper, params.limit)
    const graph = paintSurface(512, 132, () => env.t('graph.alt'))
    const legend = document.createElement('p')
    caption.append(legend)
    const figures = document.createElement('div')
    figures.className = 'photo-and-wedge'
    const view = env.keep(createPhotoView({
      onError: env.fail,
      url,
      photos,
      alt: () => env.t('photo.alt'),
      failedText: () => env.shared('photo.failed'),
    }))
    figures.append(view.el, graph.el)
    stage.append(figures)

    let loaded: ViewPhotos | undefined
    let frame = 0
    let interacted = false
    let share: number | undefined
    const result = env.readout(() => env.t('result'))

    const redraw = (): void => {
      graph.refresh()
      legend.textContent = env.t('band')
      const detail = { last: env.format(limit), threshold: env.format(params.limit) }
      result.set(share === undefined
        ? env.t('limit', detail)
        : env.t('share', { ...detail, percent: env.format(100 * share, 1) }))
    }
    const render = (amount: number, settled: boolean): void => {
      const table = liftTable(amount)
      const light = Float64Array.from(table, (level) => srgbDecode(level / 255))
      const map: PixelMap = (r, g, b, out) => {
        out[0] = light[byte(r)]!
        out[1] = light[byte(g)]!
        out[2] = light[byte(b)]!
      }
      view.setMap(amount === 0 ? undefined : map, settled)
      const image = settled ? loaded?.full : loaded?.drag
      const bins = image ? histogram(image.encoded, table).bins : new Uint32Array(256)
      paintBins(graph.ctx, bins, { upperShadow: limit })
      if (settled && interacted) {
        const count = bins.slice(0, limit + 1).reduce((sum, value) => sum + value, 0)
        share = image ? count / (image.width * image.height) : undefined
        redraw()
      }
    }
    const cancelFrame = (): void => cancelAnimationFrame(frame)
    env.signal.addEventListener('abort', cancelFrame, { once: true })
    const lift = env.slider({
      visibleLabel: true,
      min: 0, max: 1, step: 0.02, value: 0,
      label: () => env.t('lift'),
      decrease: () => env.t('less'),
      increase: () => env.t('more'),
      format: (value) => env.t('value', { amount: env.format(value * 100, 0) }),
      onInput(value) {
        interacted = true
        env.interacted()
        cancelFrame()
        frame = requestAnimationFrame(guardCallback(env, () => render(value, false)))
      },
      onCommit(value) {
        cancelFrame()
        render(value, true)
      },
    })
    controls.append(lift.el, result.el)
    redraw()
    render(0, true)
    void photos.then((images) => {
      if (env.signal.aborted) return
      loaded = images
      render(lift.value, true)
    }, () => { /* The photo view displays the failure. */ }).catch(env.fail)
    return { redraw }
  },
}
export default shadowsInPrint
