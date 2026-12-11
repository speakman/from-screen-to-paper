import type { Vec3 } from '../../colour/spaces'
import { createPhotoView, loadViewPhotos, type ViewPhotos } from '../../ui/photo'
import { printMap, viewLevel } from '../print-view'
import type { Demo } from '../types'
import { adjustment, assessAdjustment, type Adjustments } from './adjust'
import type { AdjustForPrintParams } from './meta'

const demo: Demo<AdjustForPrintParams> = {
  mount({ stage, controls }, params, env) {
    const url = env.asset(`/photos/${params.photo}.jpg`)
    const pending = loadViewPhotos(url)
    let images: ViewPhotos | undefined
    const settings: Adjustments = { shadows: 0, brightness: 0 }
    const level = viewLevel(env.store.get().paperTest, 0, params.paper)
    const map = printMap(params.paper, level.level)
    const tooBright = env.note(() => env.shared('print.too-bright'))
    const assumed = env.note(() => env.shared('print.assumed'), { href: env.stepHref('paper-test'), label: () => env.shared('paper-test.link') })
    assumed.el.hidden = !level.assumed
    const lower = env.note(() => env.shared('print.lower-bound'))
    lower.el.hidden = !level.lowerBound

    const photo = env.keep(createPhotoView({
      url,
      photos: pending,
      alt: () => env.t('photo.alt'),
      failedText: () => env.shared('photo.failed'),
      onDraw({ overRange }) {
        stage.dataset.overRange = String(overRange)
        tooBright.el.hidden = !overRange
      },
    }))
    const picture = document.createElement('div')
    picture.className = 'photo-alone'
    picture.style.position = 'relative'
    const marker = document.createElement('div')
    const { x, y, width, height } = params.target
    marker.style.cssText = `position:absolute;pointer-events:none;left:${x * 100}%;top:${y * 100}%;width:${width * 100}%;height:${height * 100}%;border:2px solid #f0f0f0;box-shadow:0 0 0 1px #1a1a1a`
    marker.setAttribute('aria-hidden', 'true')
    marker.hidden = true
    picture.append(photo.el, marker)
    stage.append(picture)
    env.setSimulation(true)

    const result = env.readout(() => env.t('result'))
    result.el.classList.add('visually-hidden')
    let hasCommitted = false
    let assessment: ReturnType<typeof assessAdjustment> | undefined
    const redraw = () => {
      if (!assessment || !hasCommitted) return
      const message = env.t(assessment.pass ? 'pass' : assessment.whiteShare >= 0.01 ? 'clipped' : 'detail')
      result.el.classList.remove('visually-hidden')
      result.set(message, assessment.pass ? '✓' : undefined)
    }
    const show = (settled: boolean) => {
      const adjust = adjustment(settings)
      const adjusted: Vec3 = [0, 0, 0]
      photo.setMap((r, g, b, out) => {
        adjust(r, g, b, adjusted)
        map(...adjusted, out)
      }, settled)
      if (settled && images) {
        assessment = assessAdjustment(images.full, params.target, params.paper, settings, params.targetDetail)
        stage.dataset.pass = String(assessment.pass)
        redraw()
      }
    }
    const commit = (): void => {
      hasCommitted = true
      show(true)
    }
    const shadows = env.slider({
      visibleLabel: true,
      min: 0, max: 1, step: 0.05, value: 0,
      label: () => env.t('shadows'), decrease: () => env.t('shadows.lower'), increase: () => env.t('shadows.raise'),
      format: (v) => env.format(v, 2),
      onInput(v) { settings.shadows = v; env.interacted(); show(false) },
      onCommit: commit,
    })
    const brightness = env.slider({
      visibleLabel: true,
      min: -1, max: 2, step: 0.1, value: 0,
      label: () => env.t('brightness'), decrease: () => env.t('darker'), increase: () => env.t('brighter'),
      format: (v) => env.format(v, 1),
      onInput(v) { settings.brightness = v; env.interacted(); show(false) },
      onCommit: commit,
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      shadows.value = brightness.value = 0
      settings.shadows = settings.brightness = 0
      env.interacted()
      commit()
    })
    controls.append(shadows.el, brightness.el, result.el, reset.el, assumed.el, lower.el, tooBright.el)
    tooBright.el.hidden = true
    show(true)
    void pending.then((loaded) => {
      if (env.signal.aborted) return
      images = loaded
      marker.hidden = false
      assessment = assessAdjustment(loaded.full, params.target, params.paper, settings, params.targetDetail)
      stage.dataset.pass = String(assessment.pass)
      redraw()
    }, () => {})
    return { redraw }
  },
}
export default demo
