import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type ToneCurveParams = z.infer<typeof params>

export default {
  kind: 'tone-curve',
  params,
  messageKeys: ['diagram.alt', 'code', 'code.decrease', 'code.increase', 'light', 'light.value'],
  truthBasis: 'numeric',
} satisfies DemoMeta<ToneCurveParams>
