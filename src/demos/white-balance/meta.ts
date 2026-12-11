import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const byte = z.number().int().min(0).max(255)
const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  temperature: z.number().int().min(2000).max(10000),
  tint: z.number().int().min(-40).max(40),
  patch: z.strictObject({ x: z.number().int().nonnegative(), y: z.number().int().nonnegative(), rgb: z.tuple([byte, byte, byte]) }),
})
export type WhiteBalanceParams = z.infer<typeof params>

const meta: DemoMeta<WhiteBalanceParams> = {
  kind: 'white-balance',
  params,
  messageKeys: [
    'temperature', 'lower', 'higher', 'kelvin', 'tint', 'less-tint', 'more-tint', 'tint-value',
    'reference', 'pick', 'alt', 'result', 'rgb', 'sample-out-of-range', 'sample-black',
  ],
  truthBasis: 'numeric',
}
export default meta
