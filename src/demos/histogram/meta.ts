import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  warning: z.boolean().default(false),
})
export type HistogramParams = z.infer<typeof params>

const meta: DemoMeta<HistogramParams> = {
  kind: 'histogram',
  params,
  messageKeys: [
    'photo.alt', 'photo.pick', 'graph.alt', 'graph.pick', 'graph.scale', 'graph.value',
    'exposure', 'less', 'more', 'stops', 'warning', 'warning.key',
    'result', 'ready', 'selected', 'none-selected', 'clips',
  ],
  truthBasis: 'numeric',
}
export default meta
