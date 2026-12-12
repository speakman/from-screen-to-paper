import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type KelvinParams = z.infer<typeof params>

const meta: DemoMeta<KelvinParams> = {
  kind: 'kelvin',
  params,
  messageKeys: ['temperature', 'lower', 'higher', 'value', 'alt', 'result', 'reading'],
  truthBasis: 'relative',
}
export default meta
