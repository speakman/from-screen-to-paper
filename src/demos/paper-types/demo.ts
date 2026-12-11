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
    const pictureLabel = document.createElement('span')
    caption.append(pictureLabel, diagramLabel)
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
    const comparison = document.createElement('div')
    comparison.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center'
    const picture = document.createElement('div')
    picture.className = 'photo-and-wedge'
    picture.style.cssText = 'flex:1 1 14rem;min-width:0;max-width:22rem'
    picture.append(photo.el, wedge)
    const plotColumn = document.createElement('div')
    plotColumn.style.cssText = 'flex:1 1 11rem;min-width:0;max-width:16rem'
    plotColumn.append(plot.canvas)
    comparison.append(picture, plotColumn)
    stage.append(comparison)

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
      onChange(id) { paper = id; env.interacted(); show() },
    })
    controls.append(choice.el, assumed.el, lower.el, tooBright.el)
    env.setSimulation(true)
    show()
    redraw()
    return { redraw }
  },
}
export default demo
