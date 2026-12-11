import { z } from 'astro/zod'
import type { DemoMeta } from '../types'
import { spaces } from '../colour-space/values'

const params = z.strictObject({ devices: z.array(z.enum(spaces)).length(3).refine(values => new Set(values).size === 3) })
export type SameNumbersParams = z.infer<typeof params>

export default {
  kind: 'same-numbers',
  params,
  messageKeys: ['diagram.alt', 'axis.a', 'axis.b', 'devices', 'device.srgb', 'device.a98rgb', 'device.p3', 'position', 'position.value'],
  truthBasis: 'numeric',
} satisfies DemoMeta<SameNumbersParams>
