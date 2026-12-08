import { z } from 'astro/zod'
import type { DemoMeta } from '../../../../../src/demos/types'

// A demonstration in a folder whose name starts with a digit.
const meta: DemoMeta<Record<string, never>> = {
  kind: '2d-light',
  params: z.strictObject({}),
  messageKeys: [],
  truthBasis: 'numeric',
}

export default meta
