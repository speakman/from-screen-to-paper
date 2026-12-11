import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/) })
export type JpegQualityParams = z.infer<typeof params>

export default {
  kind: 'jpeg-quality',
  params,
  messageKeys: ['diagram.alt', 'quality', 'quality.decrease', 'quality.increase', 'quality.value',
    'difference', 'difference.value'],
  truthBasis: 'relative',
} satisfies DemoMeta<JpegQualityParams>
