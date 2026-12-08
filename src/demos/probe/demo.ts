// A minimal demonstration, used by the fixture site: a slider, a readout of its
// value in percent, and a choice between a plain and a simulated view. It has
// no picture, so its stage stays empty.
import type { Demo } from '../types'
import type { ProbeParams } from './meta'

const probe: Demo<ProbeParams> = {
  mount({ controls }, params, env) {
    const percent = (v: number): string => env.t('value', { n: env.format(v * 100, 0) })

    const readout = env.readout(() => env.t('slider'))
    const slider = env.slider({
      min: 0,
      max: 1,
      step: 0.01,
      value: params.start,
      label: () => env.t('slider'),
      decrease: () => env.t('slider.decrease'),
      increase: () => env.t('slider.increase'),
      format: percent,
      onInput: () => env.interacted(),
      onCommit: (v) => readout.set(percent(v)),
    })
    const view = env.segmented({
      options: [
        { id: 'plain', label: () => env.t('view.plain') },
        { id: 'simulated', label: () => env.t('view.simulated') },
      ],
      value: 'plain',
      label: () => env.t('view'),
      onChange: (id) => {
        env.interacted()
        env.setSimulation(id === 'simulated')
      },
    })

    readout.set(percent(slider.value))
    controls.append(slider.el, readout.el, view.el)

    return {
      redraw() {
        readout.set(percent(slider.value))
      },
    }
  },
}

export default probe
