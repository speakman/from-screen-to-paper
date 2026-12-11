import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/) })
export type EmbeddedProfileParams = z.infer<typeof params>

export default {
  kind: 'embedded-profile',
  params,
  messageKeys: ['photo.alt', 'reading', 'mode.correct', 'mode.missing', 'mode.wrong', 'effect.correct', 'effect.missing', 'effect.wrong', 'numbers', 'numbers.values'],
  truthBasis: 'relative',
} satisfies DemoMeta<EmbeddedProfileParams>
