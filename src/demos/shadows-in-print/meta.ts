import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  paper: z.enum(['glossy', 'lustre', 'matte']),
  limit: z.number().positive().max(20),
})
export type ShadowsParams = z.infer<typeof params>

const meta: DemoMeta<ShadowsParams> = {
  kind: 'shadows-in-print',
  params,
  messageKeys: ['photo.alt', 'graph.alt', 'band', 'lift', 'less', 'more', 'value', 'result', 'limit', 'share'],
  truthBasis: 'numeric',
}
export default meta
