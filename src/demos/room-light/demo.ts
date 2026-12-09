// The room's light: a photograph as the screen shows it beside the same
// photograph as a print on paper, and one slider for the light in the room, in
// stops around the light the paper test was taken in ("now"). The print grows
// darker and lighter with the light that falls on it; the screen does not.
// Where the print would be brighter than the screen can show, the view hatches
// it and a note says so. The level comes from the stored paper test, or an
// assumed one, which a note names with a link to the test; paper reported as
// brighter than the screen is shown at screen white, which a note calls a
// lower bound. The slider stands first in the panel, the notes after it; the
// labels of the two pictures stand under the stage.
import { levelFromPaperTest, printToDisplay } from '../../colour/display'
import type { Mat3, Vec3 } from '../../colour/spaces'
import { lightWhite, referenceLight } from '../../colour/spectral'
import type { PaperTest } from '../../lib/store'
import { paper, paperWhite, type PaperId } from '../../print/model'
import { printTable, sampleTable } from '../../print/table'
import { createPhotoView, loadViewPhotos, type PixelMap } from '../../ui/photo'
import type { Demo } from '../types'
import type { RoomLightParams } from './meta'

/**
 * The level to show the print on `paperId` at: the paper test's, the assumed
 * one, or for paper brighter than the screen the brightest at which the
 * paper's white fits the screen; times two to the power of `stops`.
 */
export function viewLevel(
  stored: PaperTest | undefined,
  stops: number,
  paperId: PaperId,
): { level: number; assumed: boolean; lowerBound: boolean } {
  const light = referenceLight()
  const view = levelFromPaperTest(stored, {
    lampWhite: lightWhite(light),
    paperWhite: paperWhite(paper(paperId), light),
    adaptation: 'lamp',
  })
  return { ...view, level: view.level * 2 ** stops }
}

const toScreenAtLevelOne = new Map<PaperId, Mat3>()

/**
 * The matrix from a print colour's XYZ to linear screen sRGB at level 1, with
 * the eye adapted to the reference light. `printToDisplay` is linear in the
 * colour, so its columns are what it gives for the three unit vectors.
 */
function toScreenMatrix(paperId: PaperId): Mat3 {
  let m = toScreenAtLevelOne.get(paperId)
  if (!m) {
    const light = referenceLight()
    const lamp = lightWhite(light)
    const white = paperWhite(paper(paperId), light)
    const columns = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec3[]).map((unit) =>
      printToDisplay(unit, lamp, white, { adaptation: 'lamp', level: 1 }),
    )
    m = [0, 1, 2].flatMap((row) => columns.map((column) => column[row]!)) as Mat3
    toScreenAtLevelOne.set(paperId, m)
  }
  return m
}

/** A pixel of the photograph as printed on `paperId` with the relative intent, under the reference light, at `level`. */
export function printMap(paperId: PaperId, level: number): PixelMap {
  const table = printTable(paperId, 'relative')
  const m = toScreenMatrix(paperId).map((v) => v * level)
  const xyz: Vec3 = [0, 0, 0]
  return (r, g, b, out) => {
    sampleTable(table, r, g, b, xyz)
    const [x, y, z] = xyz
    out[0] = m[0]! * x + m[1]! * y + m[2]! * z
    out[1] = m[3]! * x + m[4]! * y + m[5]! * z
    out[2] = m[6]! * x + m[7]! * y + m[8]! * z
  }
}

const STOPS = [
  { value: -2, key: 'stop.quarter' },
  { value: -1, key: 'stop.half' },
  { value: 0, key: 'stop.now' },
  { value: 1, key: 'stop.double' },
  { value: 2, key: 'stop.four' },
  { value: 3, key: 'stop.eight' },
] as const

const roomLight: Demo<RoomLightParams> = {
  mount({ stage, controls, caption }, params, env) {
    const stored = env.store.get().paperTest
    const url = env.asset(`/photos/${params.photo}.jpg`)
    const failedText = () => env.t('photo.failed')

    // Shown by the print's view whenever a draw goes beyond the screen, and
    // said to screen readers when a settled draw first goes beyond it.
    const tooBright = env.note(() => env.t('too-bright'))
    tooBright.el.hidden = true
    let settled = true
    let overWhenSettled = false
    // One fetch and decode of the photograph for both views.
    const photos = loadViewPhotos(url)
    const screen = env.keep(createPhotoView({ url, photos, alt: () => env.t('frame.screen.alt'), failedText }))
    const print = env.keep(
      createPhotoView({
        url,
        photos,
        alt: () => env.t('frame.print.alt'),
        map: printMap(params.paper, viewLevel(stored, 0, params.paper).level),
        failedText,
        onDraw({ overRange }) {
          stage.dataset.overRange = String(overRange)
          tooBright.el.hidden = !overRange
          if (!settled) return
          if (overRange && !overWhenSettled) env.announce(env.t('too-bright'))
          overWhenSettled = overRange
        },
      }),
    )
    const frames = document.createElement('div')
    frames.className = 'frames'
    frames.append(screen.el, print.el)
    stage.append(frames)

    const screenLabel = document.createElement('p')
    const printLabel = document.createElement('p')
    caption.append(screenLabel, printLabel)

    let dragFrame = 0
    const show = (stops: number, isSettled: boolean): void => {
      settled = isSettled
      print.setMap(printMap(params.paper, viewLevel(stored, stops, params.paper).level), isSettled)
    }
    const slider = env.slider({
      min: -2,
      max: 3,
      step: 0.25,
      value: 0,
      label: () => env.t('slider'),
      decrease: () => env.t('slider.decrease'),
      increase: () => env.t('slider.increase'),
      format: (v) => env.t('slider.value', { factor: env.format(2 ** v, 2) }),
      stops: STOPS.map(({ value, key }) => ({ value, label: () => env.t(key) })),
      // A drag draws the small copy at most once a frame; a change committed in
      // the same task (a stop, a step button, a key, a release) cancels it and
      // draws the full file once.
      onInput: (v) => {
        env.interacted()
        cancelAnimationFrame(dragFrame)
        dragFrame = requestAnimationFrame(() => {
          if (!env.signal.aborted) show(v, false)
        })
      },
      onCommit: (v) => {
        cancelAnimationFrame(dragFrame)
        show(v, true)
      },
    })

    const { assumed, lowerBound } = viewLevel(stored, 0, params.paper)
    const assumedNote = env.note(() => env.t('assumed'), { href: env.stepHref('paper-test'), label: () => env.t('assumed.link') })
    assumedNote.el.hidden = !assumed
    const lowerBoundNote = env.note(() => env.t('lower-bound'))
    lowerBoundNote.el.hidden = !lowerBound

    controls.append(slider.el, tooBright.el, assumedNote.el, lowerBoundNote.el)
    env.setSimulation(true)

    const redraw = (): void => {
      screenLabel.textContent = env.t('frame.screen')
      printLabel.textContent = env.t('frame.print')
    }
    redraw()
    return { redraw }
  },
}

export default roomLight
