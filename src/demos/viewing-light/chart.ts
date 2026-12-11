import { printToDisplay, type Adaptation } from '../../colour/display'
import type { Vec3 } from '../../colour/spaces'
import { lightWhite, planck, referenceLight, schematicLamp, type Spectrum } from '../../colour/spectral'
import { paperWhite, printXyz, type PaperParams } from '../../print/model'

export const lamps = ['warm', 'neutral', 'reference', 'led'] as const
export type Lamp = (typeof lamps)[number]
export const spectra: Record<Lamp, Spectrum> = {
  warm: planck(2700),
  neutral: planck(4000),
  reference: referenceLight(),
  led: schematicLamp('led-blue-pump'),
}
const dyes = {
  grey: [0.25, 0.25, 0.25],
  skin: [0.06, 0.14, 0.2],
  red: [0, 0.51, 0.46],
  green: [0.43, 0.02, 0.46],
  blue: [0.54, 0.49, 0.04],
  yellow: [0, 0.02, 0.26],
} satisfies Record<string, Vec3>

export function chartColours(stock: PaperParams, lamp: Lamp, adaptation: Extract<Adaptation, 'lamp' | 'screen'>) {
  const light = spectra[lamp]
  const white = lightWhite(light)
  const base = paperWhite(stock, light)
  const display = (xyz: Vec3) => printToDisplay(xyz, white, base, { adaptation, level: 0.4 })
  return {
    paper: display(base),
    reference: display(white),
    grey: display(printXyz(stock, dyes.grey, light)),
    skin: display(printXyz(stock, dyes.skin, light)),
    red: display(printXyz(stock, dyes.red, light)),
    green: display(printXyz(stock, dyes.green, light)),
    blue: display(printXyz(stock, dyes.blue, light)),
    yellow: display(printXyz(stock, dyes.yellow, light)),
  }
}
