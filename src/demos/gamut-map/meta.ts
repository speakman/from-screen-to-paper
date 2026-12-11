import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  paper: z.enum(['glossy', 'lustre', 'matte']),
  lightness: z.number().min(5).max(95),
  highlight: z.literal('paper-beyond-screen').optional(),
})
export type GamutMapParams = z.infer<typeof params>

export default {
  kind: 'gamut-map',
  params,
  messageKeys: ['diagram.alt', 'photo.alt', 'pick', 'lightness', 'lighter', 'darker', 'paper', 'screen', 'unshown', 'unshown.none', 'no-paper', 'slice.paper', 'picked', 'picked.inside', 'picked.outside'],
  truthBasis: 'numeric',
} satisfies DemoMeta<GamutMapParams>
