import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const level = z.strictObject({ value: z.number().positive(), fact: z.string().min(1) })
const params = z.strictObject({ print: level, laptop: level, phone: level, hdr: level })
export type Params = z.infer<typeof params>

export default {
  kind: 'brightness-bars',
  truthBasis: 'numeric',
  params,
  messageKeys: ['source', 'result', 'picture', 'print', 'laptop', 'phone', 'hdr', 'print.result', 'laptop.result', 'phone.result', 'hdr.result'],
} satisfies DemoMeta<Params>
