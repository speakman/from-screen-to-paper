import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ paper: z.enum(['glossy', 'lustre', 'matte']) })
export type DyeFiltersParams = z.infer<typeof params>

const meta: DemoMeta<DyeFiltersParams> = {
  kind: 'dye-filters',
  params,
  messageKeys: ['cyan', 'magenta', 'yellow', 'decrease', 'increase', 'percent', 'diagram', 'incoming', 'remaining', 'result', 'reflection', 'axis.value'],
  truthBasis: 'numeric',
}
export default meta
