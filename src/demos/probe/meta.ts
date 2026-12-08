import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

// A minimal demonstration with one slider, used by the fixture site.
const params = z.strictObject({ start: z.number().min(0).max(1).default(0.5) })

const meta: DemoMeta<z.infer<typeof params>> = {
  kind: 'probe',
  params,
  messageKeys: ['slider', 'value', 'view', 'view.plain', 'view.simulated'],
  truthBasis: 'numeric',
}

export default meta
