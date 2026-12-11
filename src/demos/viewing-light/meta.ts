import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ paper: z.enum(['glossy', 'lustre', 'matte']) })
export type ViewingLightParams = z.infer<typeof params>

const meta: DemoMeta<ViewingLightParams> = {
  kind: 'viewing-light',
  params,
  messageKeys: ['lamp', 'warm', 'neutral', 'reference', 'led', 'view', 'screen', 'room', 'alt', 'legend', 'result', 'reading'],
  truthBasis: 'relative',
}
export default meta
