import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

// `photo`: the name of a photograph in the public folder's photos/, without `.jpg`.
// The papers it is shown on are fixed by the demonstration: glossy and matte.
const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be the kebab-case name of a photo'),
})

export type ContrastRangeParams = z.infer<typeof params>

const meta: DemoMeta<ContrastRangeParams> = {
  kind: 'contrast-range',
  params,
  messageKeys: [
    'choice',
    'choice.screen',
    'choice.glossy',
    'choice.matte',
    'wedge',
    'steps-distinct',
    'result',
    'photo.screen.alt',
    'photo.glossy.alt',
    'photo.matte.alt',
    'photo.failed',
    'assumed',
    'assumed.link',
    'lower-bound',
    'too-bright',
  ],
  truthBasis: 'relative',
}

export default meta
