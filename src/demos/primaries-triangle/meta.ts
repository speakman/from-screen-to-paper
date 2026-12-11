import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type PrimariesTriangleParams = z.infer<typeof params>

export default {
  kind: 'primaries-triangle',
  params,
  messageKeys: ['diagram.alt', 'presets', 'preset.srgb', 'preset.p3', 'preset.custom',
    'corner', 'corner.first', 'corner.second', 'corner.third', 'coverage', 'coverage.value'],
  truthBasis: 'numeric',
} satisfies DemoMeta<PrimariesTriangleParams>
