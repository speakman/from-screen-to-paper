import type { Demo } from '../types'
import type { WhyDarkParams } from './meta'
import { rangeEnds, type RangeSwitches } from './ranges'

const lesson = { bright: 'paper-test', dim: 'room-light', matte: 'contrast-range' } as const
const switches = ['bright', 'dim', 'matte'] as const
const views = ['screen', 'print'] as const

const whyDark: Demo<WhyDarkParams> = {
  mount({ stage, controls, caption }, params, env) {
    const { baseDark, baseLight, screenFactor, roomFactor, matteDark } = params
    const values = {
      baseDark: baseDark.value,
      baseLight: baseLight.value,
      screenFactor: screenFactor.value,
      roomFactor: roomFactor.value,
      matteDark: matteDark.value,
    }
    const selected: RangeSwitches = { bright: false, dim: false, matte: false }
    const chart = document.createElement('div')
    chart.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));height:clamp(10rem,40vw,17rem);'
    chart.setAttribute('aria-hidden', 'true')
    stage.append(chart)

    const columns = views.map((view) => {
      const track = document.createElement('div')
      track.style.cssText = 'position:relative;width:min(60%,6rem);justify-self:center;background:repeating-linear-gradient(to top,#555 0 1px,transparent 1px 25%),#ccc;border:1px solid #555;'
      const bar = document.createElement('div')
      bar.dataset.range = view
      bar.style.cssText = 'position:absolute;inset-inline:10%;background:linear-gradient(to top,#1a1a1a,#f0f0f0);border:1px solid #1a1a1a;border-radius:4px;'
      track.append(bar)
      chart.append(track)
      const label = document.createElement('p')
      caption.append(label)
      return { view, bar, label }
    })

    const readout = env.readout(() => env.t('result'))
    const redraw = (): void => {
      const ranges = rangeEnds(values, selected)
      for (const { view, bar, label } of columns) {
        const [low, high] = ranges[view]
        bar.style.bottom = `${100 * low}%`
        bar.style.height = `${100 * (high - low)}%`
        label.textContent = env.t(view)
      }
      const percent = (n: number) => env.format(n * 100, 1)
      readout.set(env.t('ends', {
        screenLow: percent(ranges.screen[0]), screenHigh: percent(ranges.screen[1]),
        printLow: percent(ranges.print[0]), printHigh: percent(ranges.print[1]),
      }))
    }
    for (const key of switches) {
      const row = document.createElement('div')
      const control = env.toggle({
        label: () => env.t(key),
        value: selected[key],
        onChange(on) {
          selected[key] = on
          env.interacted()
          redraw()
        },
      })
      const link = document.createElement('a')
      link.href = env.stepHref(lesson[key])
      link.style.cssText = 'display:flex;align-items:center;min-height:var(--tap);width:fit-content;'
      env.keep({ refresh: () => { link.textContent = env.t(`${key}.link`) } }).refresh()
      row.append(control.el, link)
      controls.append(row)
    }
    controls.append(readout.el)
    redraw()
    return { redraw }
  },
}
export default whyDark
