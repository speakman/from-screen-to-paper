import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type Params = z.infer<typeof params>

export default {
  kind: 'tone-patches',
  truthBasis: 'real-world',
  params,
  messageKeys: ['picture', 'field', 'dark', 'light', 'result', 'patch', 'previous', 'next', 'value', 'unselected', 'same', 'near', 'far'],
} satisfies DemoMeta<Params>
