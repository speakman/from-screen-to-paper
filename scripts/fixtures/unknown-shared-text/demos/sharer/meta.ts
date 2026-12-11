import { z } from 'astro/zod'
import type { DemoMeta } from '../../../../../src/demos/types'

// A demonstration that reads shared texts.
const meta: DemoMeta<Record<string, never>> = {
  kind: 'sharer',
  params: z.strictObject({}),
  messageKeys: [],
  truthBasis: 'numeric',
}

export default meta
