// The contrast range: one photograph, and a step wedge of the darkest greys
// under it, shown as the screen shows them or as a print on glossy or matte
// paper. One choice switches both at once, since both are drawn through the
// same pixel map. A readout counts the steps of the wedge whose neighbours
// differ by at least one unit of lightness: ten on the screen and on glossy,
// whose darkest steps are only closer together, and far fewer on matte, whose
// black is lightest.
//
// A print is shown at the level of the stored paper test, as in every print
// view, so it is also darker than the screen as a whole. The notes of a print
// view (an assumed level, a lower bound, beyond the screen) and the simulation
// label show only while a paper is chosen. The chosen view is not stored.
import { mul, SRGB_TO_XYZ, type Vec3 } from '../../colour/spaces'
import { xyzToLab } from '../../colour/lab'
import { srgbDecode } from '../../colour/transfer'
import { toneScaled } from '../../print/mapping'
import type { PaperId } from '../../print/model'
import { createPhotoView, drawPhoto, type Photo, type PixelMap } from '../../ui/photo'
import { printMap, viewLevel } from '../print-view'
import type { Demo } from '../types'
import type { ContrastRangeParams } from './meta'

export type View = 'screen' | PaperId

/** The wedge's greys, encoded: 0, 0.02 … 0.20, darkest first. */
const WEDGE: readonly number[] = Array.from({ length: 11 }, (_, i) => i / 50)

const SCREEN_WHITE: Vec3 = mul(SRGB_TO_XYZ, [1, 1, 1])

/**
 * L* of each grey of the wedge: on the screen, the grey itself against the
 * screen's white; on a paper, the grey after tone scaling onto that paper,
 * against the white of the light the print is in.
 */
export function wedgeLightness(view: View): number[] {
  return WEDGE.map((v) => {
    if (view !== 'screen') return toneScaled(view, v, v, v)[0]
    const linear = srgbDecode(v)
    return xyzToLab(mul(SRGB_TO_XYZ, [linear, linear, linear]), SCREEN_WHITE)[0]
  })
}

/** How many neighbours in `lightness` differ by at least 1. */
export function distinctSteps(lightness: number[]): number {
  let count = 0
  for (let i = 1; i < lightness.length; i++) if (Math.abs(lightness[i]! - lightness[i - 1]!) >= 1) count++
  return count
}

const VIEWS: readonly View[] = ['screen', 'glossy', 'matte']

/** A patch of the wedge in canvas pixels: as many patches across as the picture is wide, each taller than wide. */
const PATCH_WIDTH = 60
const PATCH_HEIGHT = 96

/** The wedge as an image of encoded greys, one patch per grey, side by side without a gap. */
function wedgeImage(): Photo {
  const width = PATCH_WIDTH * WEDGE.length
  const height = PATCH_HEIGHT
  const encoded = new Uint8ClampedArray(width * height * 4)
  for (let x = 0; x < width; x++) {
    const value = Math.round(WEDGE[Math.floor(x / PATCH_WIDTH)]! * 255)
    for (let y = 0; y < height; y++) {
      const i = (y * width + x) * 4
      encoded[i] = encoded[i + 1] = encoded[i + 2] = value
      encoded[i + 3] = 255
    }
  }
  return { width, height, encoded }
}

const contrastRange: Demo<ContrastRangeParams> = {
  mount({ stage, controls }, params, env) {
    const stored = env.store.get().paperTest
    const url = env.asset(`/photos/${params.photo}.jpg`)
    let view: View = 'screen'

    // Shown while the view reports the print beyond the screen (at least one
    // pixel in a thousand beyond it), and said to screen readers when it first does.
    const tooBright = env.note(() => env.shared('print.too-bright'))
    let overBefore = false
    const photo = env.keep(
      createPhotoView({
        url,
        alt: () => env.t(`photo.${view}.alt`),
        failedText: () => env.shared('photo.failed'),
        onDraw({ overRange }) {
          stage.dataset.overRange = String(overRange)
          tooBright.el.hidden = !overRange
          if (overRange && !overBefore) env.announce(env.shared('print.too-bright'))
          overBefore = overRange
        },
      }),
    )

    // The wedge's lightest grey is far below the paper's white, so a level the
    // paper test can give never takes it beyond the screen.
    const wedge = document.createElement('canvas')
    wedge.className = 'wedge'
    wedge.setAttribute('role', 'img')
    const image = wedgeImage()
    wedge.width = image.width
    wedge.height = image.height
    const drawWedge = (map: PixelMap | undefined): void => {
      const ctx = wedge.getContext('2d')
      if (!ctx) throw new Error('contrast-range: the browser gave no 2D context')
      drawPhoto(ctx, image, map)
    }

    const picture = document.createElement('div')
    picture.className = 'photo-and-wedge'
    picture.append(photo.el, wedge)
    stage.append(picture)

    const readout = env.readout(() => env.t('result'))
    const showCount = (): void => {
      const count = distinctSteps(wedgeLightness(view))
      readout.set(
        env.t('steps-distinct', { view: env.t(`choice.${view}`), count, total: WEDGE.length - 1 }),
        env.format(count, 0),
      )
    }

    const assumedNote = env.note(() => env.shared('print.assumed'), { href: env.stepHref('paper-test'), label: () => env.shared('paper-test.link') })
    const lowerBoundNote = env.note(() => env.shared('print.lower-bound'))

    // A paper's print table is built the first time that paper is chosen.
    const show = (next: View): void => {
      view = next
      const print = next === 'screen' ? undefined : { paper: next, ...viewLevel(stored, 0, next) }
      const map = print && printMap(print.paper, print.level)
      assumedNote.el.hidden = !print?.assumed
      lowerBoundNote.el.hidden = !print?.lowerBound
      // Until the photograph has drawn through the new map, nothing is beyond the screen.
      stage.dataset.overRange = 'false'
      tooBright.el.hidden = true
      if (!map) overBefore = false
      photo.refresh()
      photo.setMap(map, true)
      drawWedge(map)
      showCount()
      env.setSimulation(next !== 'screen')
    }

    const choice = env.segmented<View>({
      options: VIEWS.map((id) => ({ id, label: () => env.t(`choice.${id}`) })),
      value: 'screen',
      label: () => env.t('choice'),
      onChange: (id) => {
        env.interacted()
        show(id)
      },
    })

    controls.append(choice.el, readout.el, tooBright.el, assumedNote.el, lowerBoundNote.el)
    show('screen')

    const redraw = (): void => {
      wedge.setAttribute('aria-label', env.t('wedge'))
      showCount()
    }
    redraw()
    return { redraw }
  },
}

export default contrastRange
