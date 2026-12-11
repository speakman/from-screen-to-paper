import { overRange, printToDisplay } from '../../colour/display'
import type { Vec3 } from '../../colour/spaces'
import { referenceLight } from '../../colour/spectral'
import { srgbEncode } from '../../colour/transfer'
import { printColour } from '../../print/mapping'
import { paper, paperWhite, type IntentId } from '../../print/model'
import { REFERENCE_WHITE } from '../../print/tone'
import { viewLevel } from '../print-view'
import type { Demo } from '../types'
import type { RenderingIntentsParams } from './meta'
import { stripSources } from './strip'

const INTENTS = ['relative', 'perceptual'] as const
const WIDTH = 650

const demo: Demo<RenderingIntentsParams> = {
  mount({ stage, controls }, params, env) {
    const rgb = stripSources(params.paper, params.lightness, params.hue)
    const level = viewLevel(env.store.get().paperTest, 0, params.paper)
    const white = paperWhite(paper(params.paper), referenceLight())
    let intent: IntentId = 'relative'

    const strip = () => {
      const figure = document.createElement('figure')
      figure.style.cssText = 'margin:0 auto 12px;width:min(100%,36rem)'
      const label = document.createElement('figcaption')
      label.style.cssText = 'background:#1a1a1a;color:#f0f0f0;padding:4px 8px'
      const canvas = document.createElement('canvas')
      canvas.width = WIDTH
      canvas.height = 84
      canvas.style.cssText = 'display:block;width:100%;height:auto'
      canvas.setAttribute('role', 'img')
      figure.append(label, canvas)
      stage.append(figure)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Missing 2D context')
      return { context, canvas, label }
    }
    const screen = strip()
    const output = strip()
    const draw = (context: CanvasRenderingContext2D, values: Vec3[], beyond?: boolean[]) => {
      values.forEach((v, i) => {
        const x = WIDTH * i / values.length
        const w = WIDTH / values.length
        context.fillStyle = `rgb(${v.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255)).join(',')})`
        context.fillRect(x, 0, w, 84)
        if (beyond?.[i]) {
          context.save()
          context.beginPath()
          context.rect(x, 0, w, 84)
          context.clip()
          context.strokeStyle = '#1a1a1a'
          context.lineWidth = 2
          for (let offset = -80; offset < w; offset += 10) {
            context.beginPath()
            context.moveTo(x + offset, 0)
            context.lineTo(x + offset + 84, 84)
            context.stroke()
          }
          context.restore()
        }
      })
    }
    const assumed = env.note(() => env.shared('print.assumed'), { href: env.stepHref('paper-test'), label: () => env.shared('paper-test.link') })
    assumed.el.hidden = !level.assumed
    const lower = env.note(() => env.shared('print.lower-bound'))
    lower.el.hidden = !level.lowerBound
    const tooBright = env.note(() => env.shared('print.too-bright'))

    const redraw = () => {
      screen.label.textContent = env.t('screen')
      screen.canvas.setAttribute('aria-label', env.t('screen'))
      output.label.textContent = env.t('print')
      output.canvas.setAttribute('aria-label', env.t('print'))
      stage.dataset.intent = intent
      draw(screen.context, rgb)
      const linear = rgb.map((c) => printToDisplay(printColour(params.paper, intent, ...c), REFERENCE_WHITE, white, { adaptation: 'lamp', level: level.level }))
      const beyond = linear.map(overRange)
      draw(output.context, linear.map((c) => c.map(srgbEncode) as Vec3), beyond)
      tooBright.el.hidden = !beyond.some(Boolean)
    }
    const choice = env.segmented({
      options: INTENTS.map((id) => ({ id, label: () => env.t(`intent.${id}`) })),
      value: intent as IntentId,
      label: () => env.t('intent'),
      onChange(value) {
        intent = value
        env.interacted()
        redraw()
        env.announce(env.t(`result.${value}`))
      },
    })
    controls.append(choice.el, assumed.el, lower.el, tooBright.el)
    env.setSimulation(true)
    redraw()
    return { redraw }
  },
}
export default demo
