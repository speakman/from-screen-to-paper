import { createPhotoView } from '../../ui/photo'
import type { Demo } from '../types'
import { locateColour, type PickedColour } from '../../print/gamut-slice'
import type { GamutMapParams } from './meta'
import { createGamutPlot } from '../../ui/gamut-plot'

const demo: Demo<GamutMapParams> = {
  mount({ stage, controls, caption }, params, env) {
    const plot = createGamutPlot()
    const highlight = params.highlight === 'paper-beyond-screen'
    stage.append(plot.canvas)
    let picked: PickedColour | undefined
    let lightness = params.lightness
    let sliceResult: string
    let lastAnnouncement: string | undefined
    const legend = document.createElement('div')
    legend.className = 'slice-legend'
    const paper = document.createElement('span')
    const screen = document.createElement('span')
    legend.append(paper, screen)
    caption.append(legend)
    const sample = document.createElement('figure')
    sample.className = 'slice-sample'
    const sampleLabel = document.createElement('figcaption')
    const sampleFrame = document.createElement('div')
    sampleFrame.className = 'slice-sample-frame'
    const unavailable = env.note(() => env.t('unshown'))
    const available = env.note(() => env.t('unshown.none'))
    const noPaper = env.note(() => env.t('no-paper'))
    const readout = env.readout(() => env.t('picked'))
    readout.el.hidden = true

    const redraw = () => {
      plot.canvas.setAttribute('aria-label', env.t('diagram.alt'))
      paper.textContent = env.t('paper')
      screen.textContent = env.t('screen')
      sampleLabel.textContent = env.t('pick')
      const { hasPaper, hasHatching } = plot.draw(lightness, params.paper, highlight, picked)
      unavailable.el.hidden = !hasHatching
      available.el.hidden = !highlight || !hasPaper || hasHatching
      noPaper.el.hidden = hasPaper
      sliceResult = !hasPaper ? 'no-paper' : !highlight ? 'slice.paper' : hasHatching ? 'unshown' : 'unshown.none'
      stage.dataset.lightness = String(lightness)
      readout.el.hidden = !picked
      if (picked) readout.set(env.t(picked.destination ? 'picked.outside' : 'picked.inside'))
    }

    const slider = env.slider({
      visibleLabel: true,
      min: 5, max: 95, step: 1, value: lightness,
      label: () => env.t('lightness'),
      decrease: () => env.t('darker'),
      increase: () => env.t('lighter'),
      format: (v) => env.format(v, 0),
      onInput(value) {
        lightness = value
        picked = undefined
        env.interacted()
        redraw()
      },
      onCommit() {
        const message = env.t(sliceResult)
        if (message !== lastAnnouncement) {
          env.announce(message)
          lastAnnouncement = message
        }
      },
    })
    const photo = env.keep(createPhotoView({
      onError: env.fail,
      url: env.asset(`/photos/${params.photo}.jpg`),
      alt: () => env.t('photo.alt'),
      pickLabel: () => env.t('pick'),
      failedText: () => env.shared('photo.failed'),
      onPick(_x, _y, rgb) {
        picked = locateColour(params.paper, rgb)
        lightness = picked.source[0]
        slider.value = lightness
        lastAnnouncement = undefined
        env.announce('')
        env.interacted()
        redraw()
      },
    }))
    sampleFrame.append(photo.el)
    sample.append(sampleLabel, sampleFrame)
    controls.append(slider.el, readout.el, unavailable.el, available.el, noPaper.el, sample)
    redraw()
    return { redraw }
  },
}
export default demo
