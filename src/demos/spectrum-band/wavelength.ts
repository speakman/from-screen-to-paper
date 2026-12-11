import type { DemoEnv } from '../types'
import { FIRST_NM, LAST_NM } from '../primaries-triangle/geometry'

export const startWavelength = 545

export function wavelengthSlider(env: DemoEnv, draw: (nm: number) => void, commit: (nm: number) => void) {
  return env.slider({
    min: FIRST_NM, max: LAST_NM, step: 1, value: startWavelength,
    label: () => env.t('wavelength'),
    decrease: () => env.t('wavelength.decrease'),
    increase: () => env.t('wavelength.increase'),
    format: nm => wavelengthText(env, nm),
    onInput(nm) {
      env.interacted()
      draw(nm)
    },
    onCommit: commit,
  })
}

export function wavelengthText(env: DemoEnv, nm: number): string {
  return env.t('wavelength.value', { nm: env.format(nm, 0) })
}
