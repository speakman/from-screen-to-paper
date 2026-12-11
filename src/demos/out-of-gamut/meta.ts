import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  paper: z.enum(['glossy', 'lustre', 'matte']),
})
export type OutOfGamutParams = z.infer<typeof params>

export default {
  kind: 'out-of-gamut',
  params,
  messageKeys: ['warning', 'photo.alt', 'photo.warning.alt', 'working', 'marked', 'unmarked'],
  truthBasis: 'numeric',
} satisfies DemoMeta<OutOfGamutParams>
