// The paper test: the learner holds a sheet of white paper beside the screen and
// drags one slider until a grey patch is as bright as the paper. The match is
// stored as the paper's luminance as a share of the screen's white, in linear
// light, and reported as a rounded estimate. A button covers paper that is
// brighter than the patch even at full white. Under the stage, always visible,
// one line states the conditions the test needs.
import { srgbDecode, srgbEncode } from '../../colour/transfer'
import type { PaperTest } from '../../lib/store'
import { fitCanvas } from '../../ui/canvas'
import type { Demo } from '../types'
import type { PaperTestParams } from './meta'

/** The light of an encoded grey as a share of the screen's white, assuming the sRGB tone curve. */
export function matchLevel(encoded: number): number {
  return srgbDecode(encoded)
}

export type MatchKey = 'result.close' | 'result.times' | 'result.many-times' | 'result.screen-dimmer'

/**
 * How a match is worded: always as an estimate, never with a decimal. `times`
 * is how many times brighter the screen's white is than the paper, rounded to
 * a whole number, given only when the message uses it.
 */
export function describeMatch(level: number, brighterThanScreen: boolean): { key: MatchKey; times?: number } {
  if (brighterThanScreen) return { key: 'result.screen-dimmer' }
  const ratio = 1 / level
  if (ratio < 1.5) return { key: 'result.close' }
  if (ratio >= 8) return { key: 'result.many-times' }
  return { key: 'result.times', times: Math.round(ratio) }
}

/** Kept to a modest size, so that screens which dim large bright areas are not triggered. */
const PATCH_SHARE = '40%'

const paperTest: Demo<PaperTestParams> = {
  mount({ stage, controls }, params, env) {
    let result: PaperTest | undefined = env.store.get().paperTest

    stage.style.padding = '24px 0'
    const canvas = document.createElement('canvas')
    canvas.style.display = 'block'
    canvas.style.width = PATCH_SHARE
    canvas.style.aspectRatio = '1'
    canvas.style.margin = '0 auto'
    stage.append(canvas)
    let context = fitCanvas(canvas)

    const paint = (encoded: number): void => {
      const n = Math.round(encoded * 255)
      context.fillStyle = `rgb(${n} ${n} ${n})`
      context.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight)
    }

    const conditions = document.createElement('p')
    const readout = env.readout(() => env.t('result'))
    const showResult = (): void => {
      if (!result) {
        readout.set('')
        return
      }
      const { key, times } = describeMatch(result.level, result.brighterThanScreen)
      readout.set(env.t(key, times === undefined ? undefined : { times }))
    }
    const store = (level: number, brighterThanScreen: boolean): void => {
      result = { level, brighterThanScreen, takenAt: new Date().toISOString() }
      env.store.update({ paperTest: result })
      showResult()
    }

    const start = result ? (result.brighterThanScreen ? 1 : srgbEncode(result.level)) : params.start
    const slider = env.slider({
      min: 0.2,
      max: 1,
      step: 0.01,
      value: start,
      label: () => env.t('slider'),
      decrease: () => env.t('slider.decrease'),
      increase: () => env.t('slider.increase'),
      onInput: (v) => {
        env.interacted()
        paint(v)
      },
      onCommit: (v) => store(matchLevel(v), false),
    })

    const brighter = document.createElement('button')
    brighter.type = 'button'
    brighter.style.alignSelf = 'flex-start'
    brighter.style.minHeight = 'var(--tap)'
    brighter.style.padding = '0 0.75rem'
    env.keep({
      refresh() {
        brighter.textContent = env.t('brighter')
      },
    }).refresh()
    brighter.addEventListener(
      'click',
      () => {
        try {
          env.interacted()
          slider.value = 1
          paint(1)
          store(1, true)
        } catch (error) {
          env.fail(error)
        }
      },
      { signal: env.signal },
    )

    controls.append(conditions, slider.el, brighter, readout.el)

    const redraw = (): void => {
      context = fitCanvas(canvas)
      paint(slider.value)
      conditions.textContent = env.t('conditions')
      showResult()
    }
    redraw()
    return { redraw }
  },
}

export default paperTest
