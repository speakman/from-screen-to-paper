import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type WarmthParams = z.infer<typeof params>

const meta: DemoMeta<WarmthParams> = {
  kind: 'two-kinds-of-warm',
  params,
  messageKeys: ['red.alt', 'paper.alt', 'hue', 'cooler', 'warmer', 'shift', 'red', 'lamps', 'result', 'reading'],
  truthBasis: 'relative',
}
export default meta
