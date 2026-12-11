import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type Params = z.infer<typeof params>

export default {
  kind: 'room-toggles',
  truthBasis: 'relative',
  params,
  messageKeys: ['picture', 'window', 'window.switch', 'window.on', 'window.off', 'lamp', 'lamp.switch', 'lamp.on', 'lamp.off', 'wall', 'wall.switch', 'wall.on', 'wall.off'],
} satisfies DemoMeta<Params>
