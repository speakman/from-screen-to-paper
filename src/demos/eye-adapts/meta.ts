import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ seconds: z.number().int().min(1).max(60) })
export type EyeAdaptsParams = z.infer<typeof params>

const meta: DemoMeta<EyeAdaptsParams> = {
  kind: 'eye-adapts',
  params,
  messageKeys: ['choose', 'afterimage', 'compare', 'start', 'grey', 'again', 'stop', 'remaining', 'warm.alt', 'grey.alt', 'compare.alt', 'ready', 'neutral', 'equal'],
  truthBasis: 'perceptual-live',
}
export default meta
