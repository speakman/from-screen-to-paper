import { guardCallback } from '../callback'
import { paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import type { EyeAdaptsParams } from './meta'

type Mode = 'afterimage' | 'compare'
const grey = '#a8a8a8'

const eyeAdapts: Demo<EyeAdaptsParams> = {
  mount({ stage, controls, caption }, params, env) {
    let mode: Mode = 'afterimage'
    let neutral = false
    let secondsLeft: number | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    const art = paintSurface(360, 200, () => env.t(mode === 'compare' ? 'compare.alt' : neutral ? 'grey.alt' : 'warm.alt'))
    const result = document.createElement('p')
    caption.append(result)
    stage.append(art.el)

    const draw = (): void => {
      const { ctx } = art
      art.refresh()
      if (mode === 'compare') {
        for (const [i, colour] of ['#bf804e', '#6089b5'].entries()) {
          const left = 180 * i
          ctx.fillStyle = colour
          ctx.fillRect(left, 0, 180, 200)
          ctx.fillStyle = grey
          ctx.fillRect(left + 54, 64, 72, 72)
        }
      } else {
        ctx.fillStyle = neutral ? grey : '#d58a55'
        ctx.fillRect(0, 0, 360, 200)
        ctx.beginPath()
        ctx.arc(180, 100, 4, 0, 2 * Math.PI)
        ctx.fillStyle = '#303030'
        ctx.fill()
      }
      result.textContent = mode === 'compare'
        ? env.t('equal')
        : neutral ? env.t('neutral')
        : secondsLeft === undefined ? env.t('ready') : env.t('remaining', { seconds: env.format(secondsLeft) })
    }
    const stop = (): void => {
      clearTimeout(timer)
      secondsLeft = undefined
    }
    env.signal.addEventListener('abort', stop, { once: true })
    const action = env.button(
      () => env.t(neutral ? 'again' : secondsLeft !== undefined ? 'stop' : env.reducedMotion ? 'grey' : 'start'),
      () => {
        env.interacted()
        if (neutral) neutral = false
        else if (secondsLeft !== undefined) stop()
        else if (env.reducedMotion) {
          neutral = true
          env.announce(env.t('neutral'))
        } else {
          const end = performance.now() + 1000 * params.seconds
          const tick = guardCallback(env, (): void => {
            const remaining = Math.ceil((end - performance.now()) / 1000)
            if (remaining <= 0) {
              stop()
              neutral = true
              env.announce(env.t('neutral'))
            } else {
              secondsLeft = remaining
              timer = setTimeout(tick, end - performance.now() - 1000 * (remaining - 1))
            }
            action.refresh()
            draw()
          })
          tick()
        }
        action.refresh()
        draw()
      },
    )
    const view = env.segmented<Mode>({
      label: () => env.t('choose'),
      value: mode,
      options: [{ id: 'afterimage', label: () => env.t('afterimage') }, { id: 'compare', label: () => env.t('compare') }],
      onChange(id) {
        stop()
        mode = id
        action.el.hidden = mode === 'compare'
        action.refresh()
        env.interacted()
        draw()
        if (mode === 'compare') env.announce(env.t('equal'))
      },
    })
    controls.append(view.el, action.el)
    draw()
    return { redraw: draw }
  },
}
export default eyeAdapts
