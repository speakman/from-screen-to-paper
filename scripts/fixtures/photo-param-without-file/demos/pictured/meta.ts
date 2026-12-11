import { z } from 'astro/zod'
import type { DemoMeta } from '../../../../../src/demos/types'

// A demonstration that shows a photograph named by its params.
const params = z.strictObject({ photo: z.string() })

const meta: DemoMeta<z.infer<typeof params>> = {
  kind: 'pictured',
  params,
  messageKeys: [],
  truthBasis: 'numeric',
}

export default meta
