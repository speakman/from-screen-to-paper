import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const fraction = z.number().min(0).max(1)
const target = z.strictObject({ x: fraction, y: fraction, width: fraction.gt(0), height: fraction.gt(0) })
  .refine((r) => r.x + r.width <= 1 && r.y + r.height <= 1, 'target must fit inside the photograph')
const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  paper: z.enum(['glossy', 'lustre', 'matte']),
  target,
  targetDetail: z.number().gt(0).lt(100),
})
export type AdjustForPrintParams = z.infer<typeof params>

export default {
  kind: 'adjust-for-print',
  params,
  messageKeys: ['view', 'view.screen', 'view.print', 'photo.alt', 'photo.screen.alt', 'shadows', 'shadows.raise', 'shadows.lower', 'brightness', 'brighter', 'darker', 'result', 'detail', 'clipped', 'pass'],
  truthBasis: 'relative',
} satisfies DemoMeta<AdjustForPrintParams>
