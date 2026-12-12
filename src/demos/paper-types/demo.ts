import { PAPER_IDS, type PaperId } from '../../print/model'
import { createPhotoView, drawPhoto } from '../../ui/photo'
import { createGamutPlot } from '../../ui/gamut-plot'
import { printMap, viewLevel } from '../print-view'
import type { Demo } from '../types'
import type { PaperTypesParams } from './meta'

type Choice = PaperId | 'screen'

const WIDTH = 264
const HEIGHT = 45
const wedgePixels = Uint8ClampedArray.from({ length: WIDTH * HEIGHT * 4 }, (_, i) =>
  i % 4 === 3 ? 255 : Math.round(51 * Math.floor((Math.floor(i / 4) % WIDTH) / 24) / 10),
)

const demo: Demo<PaperTypesParams> = {
  mount({ stage, caption, controls }, params, env) {
    let paper = params.paper
    let view: Choice = paper
    const stored = env.store.get().paperTest
    const plot = createGamutPlot()
    const pictureLabel = document.createElement('span')
    const diagramLabel = document.createElement('span')
    caption.append(diagramLabel, pictureLabel)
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
      onError: env.fail,
      url: env.asset(`/photos/${params.photo}.jpg`),
      alt: () => env.t(view === 'screen' ? 'photo.screen.alt' : 'photo.alt'),
      failedText: () => env.shared('photo.failed'),
      onDraw({ overRange }) {
        const beyond = view !== 'screen' && overRange
        stage.dataset.overRange = String(beyond)
        tooBright.el.hidden = !beyond
      },
    }))
    const picture = document.createElement('div')
    picture.className = 'photo-and-wedge'
    picture.append(photo.el, wedge)
    const comparison = document.createElement('div')
    comparison.className = 'paper-comparison'
    comparison.append(plot.canvas, picture)
    stage.append(comparison)

    const redraw = () => {
      wedge.setAttribute('aria-label', env.t(view === 'screen' ? 'wedge.screen.alt' : 'wedge.alt'))
      plot.canvas.setAttribute('aria-label', env.t('map.alt'))
      pictureLabel.textContent = env.t(view === 'screen' ? 'paper.screen' : 'picture.caption')
      diagramLabel.textContent = env.t('diagram.caption')
    }
    const show = () => {
      const level = view === 'screen' ? undefined : viewLevel(stored, 0, paper)
      const map = level && printMap(paper, level.level)
      stage.dataset.paper = paper
      stage.dataset.view = view
      stage.dataset.overRange = 'false'
      assumed.el.hidden = !level?.assumed
      lower.el.hidden = !level?.lowerBound
      tooBright.el.hidden = true
      env.setSimulation(!!level)
      photo.refresh()
      photo.setMap(map, true)
      drawPhoto(wedgeContext, { width: WIDTH, height: HEIGHT, encoded: wedgePixels }, map)
      plot.draw(params.lightness, paper)
    }
    const choices: readonly Choice[] = ['screen', ...PAPER_IDS]
    const choice = env.segmented<Choice>({
      options: choices.map((id) => ({ id, label: () => env.t(`paper.${id}`) })),
      value: view,
      label: () => env.t('paper'),
      onChange(id) {
        view = id
        if (id !== 'screen') paper = id
        env.interacted()
        show()
        redraw()
        env.announce(env.t(`result.${id}`))
      },
    })
    controls.append(choice.el, assumed.el, lower.el, tooBright.el)
    show()
    redraw()
    return { redraw }
  },
}
export default demo
