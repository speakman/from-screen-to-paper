import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type ColourSpaceParams = z.infer<typeof params>

export default {
  kind: 'colour-space',
  params,
  messageKeys: ['diagram.alt', 'spaces', 'space.srgb', 'space.a98rgb', 'space.p3', 'position', 'position.value'],
  truthBasis: 'numeric',
} satisfies DemoMeta<ColourSpaceParams>
