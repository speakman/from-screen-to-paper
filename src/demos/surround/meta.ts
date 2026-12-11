import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/) })
export type SurroundParams = z.infer<typeof params>

const meta: DemoMeta<SurroundParams> = {
  kind: 'surround',
  params,
  messageKeys: ['alt', 'surround', 'black', 'grey', 'white', 'result', 'unchanged'],
  truthBasis: 'perceptual-live',
}
export default meta
