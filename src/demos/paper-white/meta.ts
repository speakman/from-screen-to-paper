import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const tint = z.strictObject({ level: z.number().gt(0).max(0.98), tilt: z.number().min(-0.2).max(0.2), blueLift: z.number().min(0).max(0.08) })
const params = z.strictObject({ cool: tint, neutral: tint, warm: tint })
export type PaperWhiteParams = z.infer<typeof params>

const meta: DemoMeta<PaperWhiteParams> = {
  kind: 'paper-white',
  params,
  messageKeys: ['paper', 'cool', 'neutral', 'warm', 'dye', 'less', 'more', 'value', 'bare', 'highlight', 'bare.alt', 'highlight.alt', 'result', 'reading'],
  truthBasis: 'relative',
}
export default meta
