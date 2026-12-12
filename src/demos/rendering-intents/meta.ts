import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({
  paper: z.enum(['glossy', 'lustre', 'matte']),
  lightness: z.number().min(5).max(95),
  hue: z.number().min(0).lt(360),
})
export type RenderingIntentsParams = z.infer<typeof params>

export default {
  kind: 'rendering-intents',
  params,
  messageKeys: ['intent', 'intent.relative', 'intent.perceptual', 'screen', 'print', 'result.relative', 'result.perceptual'],
  truthBasis: 'relative',
} satisfies DemoMeta<RenderingIntentsParams>
