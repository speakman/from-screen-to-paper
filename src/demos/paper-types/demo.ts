import { PAPER_IDS, type PaperId } from '../../print/model'
import { createPhotoView, drawPhoto } from '../../ui/photo'
import { createGamutPlot } from '../gamut-map/plot'
import { printMap, viewLevel } from '../print-view'
import type { Demo } from '../types'
import type { PaperTypesParams } from './meta'

const WIDTH = 264
const HEIGHT = 45
const wedgePixels = Uint8ClampedArray.from({ length: WIDTH * HEIGHT * 4 }, (_, i) =>
  i % 4 === 3 ? 255 : Math.round(51 * Math.floor((Math.floor(i / 4) % WIDTH) / 24) / 10),
)

const demo: Demo<PaperTypesParams> = {
  mount({ stage, caption, controls }, params, env) {
    let paper = params.paper
    const stored = env.store.get().paperTest
    const plot = createGamutPlot()
    const diagramLabel = document.createElement('span')
    caption.append(diagramLabel)
    const sample = document.createElement('figure')
    sample.className = 'slice-sample'
    const pictureLabel = document.createElement('figcaption')
    const wedge = document.createElement('canvas')
    wedge.width = WIDTH
    wedge.height = HEIGHT
    wedge.className = 'wedge'
    wedge.setAttribute('role', 'img')
    const wedgeContext = wedge.getContext('2d')
    if (!wedgeContext) throw new Error('Missing 2D context')
    const tooBright = env.note(() => env.shared('print.too-bright'))
    const assumed = env.note(() => env.shared('print.assumed'), { href: env.stepHref('paper-test'), label: () => env.shared('paper-test.link') })
    const lower = env.note(() => env.shared('print.lower-bound'))
    const photo = env.keep(createPhotoView({
      url: env.asset(`/photos/${params.photo}.jpg`),
      alt: () => env.t('photo.alt'),
      failedText: () => env.shared('photo.failed'),
      onDraw({ overRange }) {
        stage.dataset.overRange = String(overRange)
        tooBright.el.hidden = !overRange
      },
    }))
    const picture = document.createElement('div')
    picture.className = 'slice-sample-frame photo-and-wedge'
    picture.append(wedge, photo.el)
    sample.append(pictureLabel, picture)
    stage.append(plot.canvas)

    const redraw = () => {
      wedge.setAttribute('aria-label', env.t('wedge.alt'))
      plot.canvas.setAttribute('aria-label', env.t('map.alt'))
      pictureLabel.textContent = env.t('picture.caption')
      diagramLabel.textContent = env.t('diagram.caption')
    }
    const show = () => {
      const level = viewLevel(stored, 0, paper)
      const map = printMap(paper, level.level)
      stage.dataset.paper = paper
      assumed.el.hidden = !level.assumed
      lower.el.hidden = !level.lowerBound
      tooBright.el.hidden = true
      photo.setMap(map, true)
      drawPhoto(wedgeContext, { width: WIDTH, height: HEIGHT, encoded: wedgePixels }, map)
      plot.draw(params.lightness, paper)
    }
    const choice = env.segmented<PaperId>({
      options: PAPER_IDS.map((id) => ({ id, label: () => env.t(`paper.${id}`) })),
      value: paper,
      label: () => env.t('paper'),
      onChange(id) {
        paper = id
        env.interacted()
        show()
        env.announce(env.t(`result.${id}`))
      },
    })
    controls.append(choice.el, sample, assumed.el, lower.el, tooBright.el)
    env.setSimulation(true)
    show()
    redraw()
    return { redraw }
  },
}
export default demo
