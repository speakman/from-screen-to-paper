import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ paper: z.enum(['glossy', 'lustre', 'matte']) })
export type PaperNeedsLightParams = z.infer<typeof params>

const meta: DemoMeta<PaperNeedsLightParams> = {
  kind: 'paper-does-not-glow',
  params,
  messageKeys: ['lamp', 'less', 'more', 'off', 'quarter', 'full', 'screen', 'print', 'screen.alt', 'print.alt', 'result', 'level'],
  truthBasis: 'relative',
}
export default meta
