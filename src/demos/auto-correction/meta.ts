import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/) })
export type AutoCorrectionParams = z.infer<typeof params>

export default {
  kind: 'auto-correction',
  params,
  messageKeys: ['toggle', 'illustration', 'photo.original', 'photo.corrected', 'result.on', 'result.off'],
  truthBasis: 'relative',
} satisfies DemoMeta<AutoCorrectionParams>
