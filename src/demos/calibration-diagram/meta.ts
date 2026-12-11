import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type Params = z.infer<typeof params>

export default {
  kind: 'calibration-diagram',
  truthBasis: 'numeric',
  params,
  messageKeys: ['picture', 'result', 'phase', 'calibrate', 'profile', 'calibrate.result', 'profile.result'],
} satisfies DemoMeta<Params>
