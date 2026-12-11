import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({ photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/) })
export type SubpixelZoomParams = z.infer<typeof params>

export default {
  kind: 'subpixel-zoom',
  params,
  messageKeys: ['photo.alt', 'pixel.alt', 'subpixel.alt', 'zoom', 'zoom.full', 'zoom.crop',
    'zoom.pixel', 'zoom.subpixel', 'result.full', 'result.crop'],
  truthBasis: 'relative',
} satisfies DemoMeta<SubpixelZoomParams>
