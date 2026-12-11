import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ paper: z.enum(['glossy', 'lustre', 'matte']), layers: z.number().int().min(2).max(10) })
export type BlackIsNotBlackParams = z.infer<typeof params>

const meta: DemoMeta<BlackIsNotBlackParams> = {
  kind: 'black-is-not-black',
  params,
  messageKeys: ['add', 'result', 'reading', 'figure', 'diagram'],
  truthBasis: 'numeric',
}
export default meta
