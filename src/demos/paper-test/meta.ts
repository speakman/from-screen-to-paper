import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

// `start`: the encoded grey of the patch before the learner moves the slider, within the slider's range.
const params = z.strictObject({ start: z.number().min(0.2).max(1).default(1) })

export type PaperTestParams = z.infer<typeof params>

const meta: DemoMeta<PaperTestParams> = {
  kind: 'paper-test',
  params,
  messageKeys: [
    'slider',
    'slider.decrease',
    'slider.increase',
    'brighter',
    'result',
    'result.close',
    'result.times',
    'result.figure',
    'result.many-times',
    'result.screen-dimmer',
    'conditions',
  ],
  truthBasis: 'real-world',
}

export default meta
