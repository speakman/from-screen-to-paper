import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ brightness: z.boolean().default(false) })
export type LightMixingParams = z.infer<typeof params>

export default {
  kind: 'light-mixing',
  params,
  messageKeys: ['diagram.alt', 'no-light', 'channels', 'channels.values',
    'red', 'red.decrease', 'red.increase', 'green', 'green.decrease', 'green.increase',
    'blue', 'blue.decrease', 'blue.increase',
    'brightness', 'brightness.decrease', 'brightness.increase', 'brightness.value'],
  truthBasis: 'relative',
} satisfies DemoMeta<LightMixingParams>
