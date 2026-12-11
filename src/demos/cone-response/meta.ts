import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type ConeResponseParams = z.infer<typeof params>

export default {
  kind: 'cone-response',
  params,
  messageKeys: ['wavelength', 'wavelength.decrease', 'wavelength.increase', 'wavelength.value',
    'diagram.alt', 'responses', 'responses.values', 'cones.l', 'cones.m', 'cones.s'],
  truthBasis: 'numeric',
} satisfies DemoMeta<ConeResponseParams>
