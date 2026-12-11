import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/) })
export type ExportDecisionParams = z.infer<typeof params>

export default {
  kind: 'export-decision',
  params,
  messageKeys: ['lab', 'lab.srgb', 'lab.adobe', 'lab.unspecified', 'source', 'source.camera', 'source.phone',
    'answer', 'answer.srgb.camera', 'answer.srgb.phone', 'answer.adobe.camera', 'answer.adobe.phone',
    'answer.unspecified.camera', 'answer.unspecified.phone', 'photo.alt', 'photo.correct', 'photo.assumed',
    'photo.assumed-p3'],
  truthBasis: 'numeric',
} satisfies DemoMeta<ExportDecisionParams>
