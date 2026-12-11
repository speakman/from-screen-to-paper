import { z } from 'astro/zod'
import { PAPER_IDS, type IntentId, type PaperId } from '../../print/model'
import type { DemoMeta } from '../types'

const INTENTS: readonly IntentId[] = ['relative', 'perceptual']

// `photo`: the name of a photograph in the public folder's photos/, without `.jpg`.
// `paper` and `intent`: the paper the simulated print is made on, and the rendering intent.
const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be the kebab-case name of a photo'),
  paper: z.enum(PAPER_IDS as [PaperId, ...PaperId[]]),
  intent: z.enum(INTENTS as [IntentId, ...IntentId[]]),
})

export type SoftProofParams = z.infer<typeof params>

const meta: DemoMeta<SoftProofParams> = {
  kind: 'soft-proof',
  params,
  messageKeys: [
    'view',
    'view.screen',
    'view.print',
    'paper-white',
    'photo.screen.alt',
    'photo.print.alt',
    'photo.print-screen-white.alt',
    'assumed',
    'lower-bound',
    'too-bright',
    'result.screen',
    'result.screen-white',
    'result.assumed',
    'result.saved',
    'result.lower-bound',
  ],
  truthBasis: 'relative',
}

export default meta
