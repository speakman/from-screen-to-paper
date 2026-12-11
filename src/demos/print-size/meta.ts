import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type PrintSizeParams = z.infer<typeof params>

export default {
  kind: 'print-size',
  params,
  messageKeys: ['diagram', 'pixels', 'pixels.value', 'length', 'length.decrease', 'length.increase',
    'length.value', 'resolution', 'resolution.value', 'verdict.pass', 'verdict.below'],
  truthBasis: 'numeric',
} satisfies DemoMeta<PrintSizeParams>
