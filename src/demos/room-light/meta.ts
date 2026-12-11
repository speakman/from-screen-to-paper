import { z } from 'astro/zod'
import { PAPER_IDS, type PaperId } from '../../print/model'
import type { DemoMeta } from '../types'

// `photo`: the name of a photograph in the public folder's photos/, without `.jpg`.
// `paper`: the paper the simulated print is made on.
const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be the kebab-case name of a photo'),
  paper: z.enum(PAPER_IDS as [PaperId, ...PaperId[]]),
})

export type RoomLightParams = z.infer<typeof params>

const meta: DemoMeta<RoomLightParams> = {
  kind: 'room-light',
  params,
  messageKeys: [
    'slider',
    'slider.decrease',
    'slider.increase',
    'slider.value',
    'value.base',
    'stop.quarter',
    'stop.half',
    'stop.base',
    'stop.double',
    'stop.four',
    'stop.eight',
    'baseline.saved',
    'result.base',
    'result.dimmer',
    'result.brighter',
    'frame.screen',
    'frame.print',
    'frame.screen.alt',
    'frame.print.alt',
  ],
  truthBasis: 'relative',
}

export default meta
