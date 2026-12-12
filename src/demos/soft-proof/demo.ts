// Soft proofing: one photograph, shown as the screen shows it or as a print on
// the step's paper, switched by one choice. A switch, on at first, simulates
// the paper's white: on, the eye is adapted to the lamp and the print is shown
// at the level of the stored paper test, so the paper's white shows in its own
// tone and brightness; off, the eye is adapted to the paper at level 1, so the
// paper's white is the screen's white and only the dark end and the colours
// change. While the screen is on view the switch has nothing to act on: it is
// disabled and keeps its state.
//
// The notes of a print view (an assumed level, a lower bound) show only while
// the print is on view with the paper's white simulated, since only then is
// the level the paper test's; the note that the print goes beyond the screen
// shows while the view reports it (at least one pixel in a thousand beyond).
// The simulation label shows while the print is on view. Neither the view nor the switch is stored.
import type { View } from '../../colour/display'
import type { PaperId } from '../../print/model'
import type { PaperTest } from '../../lib/store'
import { createPhotoView } from '../../ui/photo'
import { printMap, viewLevel } from '../print-view'
import type { Demo } from '../types'
import type { SoftProofParams } from './meta'

type Choice = 'screen' | 'print'

/**
 * How the print is put on the screen. With paper-white simulation off the
 * paper's white is the screen's white; with it on, the paper is seen under the
 * lamp at the level of the paper test, the assumed one, or for paper brighter
 * than the screen the brightest at which its white fits the screen.
 */
export function proofView(
  simulatePaperWhite: boolean,
  stored: PaperTest | undefined,
  paperId: PaperId,
): View & { assumed: boolean; lowerBound: boolean } {
  if (!simulatePaperWhite) return { adaptation: 'paper', level: 1, assumed: false, lowerBound: false }
  return { adaptation: 'lamp', ...viewLevel(stored, 0, paperId) }
}

const CHOICES: readonly Choice[] = ['screen', 'print']

const softProof: Demo<SoftProofParams> = {
  mount({ stage, controls }, params, env) {
    const stored = env.store.get().paperTest
    const url = env.asset(`/photos/${params.photo}.jpg`)
    let choice: Choice = 'screen'
    let paperWhite = true

    // Shown while the view reports the print beyond the screen (at least one
    // pixel in a thousand beyond it). Include the warning in the live result.
    const tooBright = env.note(() => env.t('too-bright'))
    let overBefore = false
    let resultKey: string | undefined
    const photo = env.keep(
      createPhotoView({
        onError: env.fail,
        url,
        alt: () => env.t(choice === 'screen' ? 'photo.screen.alt' : paperWhite ? 'photo.print.alt' : 'photo.print-screen-white.alt'),
        failedText: () => env.shared('photo.failed'),
        onDraw({ overRange }) {
          stage.dataset.overRange = String(overRange)
          tooBright.el.hidden = !overRange
          const warning = overRange && !overBefore ? env.t('too-bright') : ''
          const result = resultKey ? env.t(resultKey) : ''
          overBefore = overRange
          resultKey = undefined
          if (result || warning) env.announce([result, warning].filter(Boolean).join(' '))
        },
      }),
    )
    const picture = document.createElement('div')
    picture.className = 'photo-alone'
    picture.append(photo.el)
    stage.append(picture)

    const assumedNote = env.note(() => env.t('assumed'), { href: env.stepHref('paper-test'), label: () => env.shared('paper-test.link') })
    const lowerBoundNote = env.note(() => env.t('lower-bound'))

    // The print table is built the first time the print is chosen.
    const show = (report = false): void => {
      const print = choice === 'print' ? proofView(paperWhite, stored, params.paper) : undefined
      const map = print && printMap(params.paper, print.level, params.intent, print.adaptation)
      toggle.disabled = !print
      assumedNote.el.hidden = !print?.assumed
      lowerBoundNote.el.hidden = !print?.lowerBound
      // Until the photograph has drawn through the new map, nothing is beyond the screen.
      stage.dataset.overRange = 'false'
      tooBright.el.hidden = true
      if (!map) overBefore = false
      if (report) {
        if (!print) resultKey = 'result.screen'
        else if (!paperWhite) resultKey = 'result.screen-white'
        else if (print.assumed) resultKey = 'result.assumed'
        else if (print.lowerBound) resultKey = 'result.lower-bound'
        else resultKey = 'result.saved'
      }
      photo.refresh()
      photo.setMap(map, true)
      env.setSimulation(!!print)
    }

    const view = env.segmented<Choice>({
      options: CHOICES.map((id) => ({ id, label: () => env.t(`view.${id}`) })),
      value: 'screen',
      label: () => env.t('view'),
      onChange: (id) => {
        env.interacted()
        choice = id
        show(true)
      },
    })
    const toggle = env.toggle({
      label: () => env.t('paper-white'),
      value: paperWhite,
      onChange: (on) => {
        env.interacted()
        paperWhite = on
        show(true)
      },
    })

    controls.append(view.el, toggle.el, tooBright.el, assumedNote.el, lowerBoundNote.el)
    show()

    return { redraw: () => {} }
  },
}

export default softProof
