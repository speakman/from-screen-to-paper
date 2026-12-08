import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

// A minimal demonstration with one slider, used by the fixture site.
const params = z.strictObject({ start: z.number().min(0).max(1).default(0.5) })

export type ProbeParams = z.infer<typeof params>

const meta: DemoMeta<ProbeParams> = {
  kind: 'probe',
  params,
  messageKeys: ['slider', 'slider.decrease', 'slider.increase', 'value', 'view', 'view.plain', 'view.simulated'],
  truthBasis: 'numeric',
}

export default meta
