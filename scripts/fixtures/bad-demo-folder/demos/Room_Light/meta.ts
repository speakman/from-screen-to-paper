import { z } from 'astro/zod'
import type { DemoMeta } from '../../../../../src/demos/types'

// A demonstration in a folder whose name is not a kebab-case id.
const meta: DemoMeta<Record<string, never>> = {
  kind: 'room-light',
  params: z.strictObject({}),
  messageKeys: [],
  truthBasis: 'numeric',
}

export default meta
