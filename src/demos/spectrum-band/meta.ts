import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type SpectrumBandParams = z.infer<typeof params>

export default {
  kind: 'spectrum-band',
  params,
  messageKeys: ['wavelength', 'wavelength.decrease', 'wavelength.increase', 'wavelength.value',
    'diagram.alt', 'patch.label'],
  truthBasis: 'numeric',
} satisfies DemoMeta<SpectrumBandParams>
