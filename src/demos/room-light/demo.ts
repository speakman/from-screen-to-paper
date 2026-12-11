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
import { createPhotoView, loadViewPhotos } from '../../ui/photo'
import { printMap, viewLevel } from '../print-view'
import type { Demo } from '../types'
import type { RoomLightParams } from './meta'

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
    const failedText = () => env.shared('photo.failed')

    // Shown while the print's view reports it beyond the screen (at least one
    // pixel in a thousand beyond it), and said to screen readers when a settled
    // draw first reports it.
    const tooBright = env.note(() => env.shared('print.too-bright'))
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
          if (overRange && !overWhenSettled) env.announce(env.shared('print.too-bright'))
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
    const assumedNote = env.note(() => env.shared('print.assumed'), { href: env.stepHref('paper-test'), label: () => env.shared('paper-test.link') })
    assumedNote.el.hidden = !assumed
    const lowerBoundNote = env.note(() => env.shared('print.lower-bound'))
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
