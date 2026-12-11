import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/) })
export type EyedropperParams = z.infer<typeof params>

const meta: DemoMeta<EyedropperParams> = {
  kind: 'eyedropper',
  params,
  messageKeys: ['alt', 'pick', 'result', 'ready', 'reading', 'neutral', 'red', 'green', 'blue', 'red-green', 'red-blue', 'green-blue'],
  truthBasis: 'numeric',
}
export default meta
