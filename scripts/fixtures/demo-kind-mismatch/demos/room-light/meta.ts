import { z } from 'astro/zod'
import type { DemoMeta } from '../../../../../src/demos/types'

// A demonstration whose kind differs from its folder name.
const meta: DemoMeta<Record<string, never>> = {
  kind: 'room-lamp',
  params: z.strictObject({}),
  messageKeys: [],
  truthBasis: 'numeric',
}

export default meta
