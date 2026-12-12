import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  paper: z.enum(['glossy', 'lustre', 'matte']),
  lightness: z.number().min(5).max(95),
})
export type PaperTypesParams = z.infer<typeof params>

export default {
  kind: 'paper-types',
  params,
  messageKeys: ['paper', 'paper.screen', 'paper.glossy', 'paper.lustre', 'paper.matte', 'photo.alt', 'photo.screen.alt', 'map.alt', 'wedge.alt', 'wedge.screen.alt', 'diagram.caption', 'picture.caption', 'result.screen', 'result.glossy', 'result.lustre', 'result.matte'],
  truthBasis: 'relative',
} satisfies DemoMeta<PaperTypesParams>
