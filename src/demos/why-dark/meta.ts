import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const light = z.number().positive().max(1)
const params = z.strictObject({
  baseDark: light,
  baseLight: light,
  screenFactor: z.number().gt(1),
  roomFactor: z.number().gt(0).lt(1),
  matteDark: light,
}).refine(
  ({ baseDark, baseLight, screenFactor, matteDark }) =>
    baseDark < matteDark && matteDark < baseLight && baseLight * screenFactor <= 1,
  'ranges must fit the shared scale, with a higher dark end on matte paper',
)

export type WhyDarkParams = z.infer<typeof params>

const meta: DemoMeta<WhyDarkParams> = {
  kind: 'why-dark',
  params,
  messageKeys: ['bright', 'dim', 'matte', 'bright.link', 'dim.link', 'matte.link', 'screen', 'print', 'result', 'ends'],
  truthBasis: 'numeric',
}
export default meta
