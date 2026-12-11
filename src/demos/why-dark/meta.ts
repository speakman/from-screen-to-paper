import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const fact = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
const factor = (value: z.ZodNumber) => z.strictObject({ value, fact })
const light = z.number().positive().max(1)
const params = z.strictObject({
  baseDark: factor(light),
  baseLight: factor(light),
  screenFactor: factor(z.number().gt(1)),
  roomFactor: factor(z.number().gt(0).lt(1)),
  matteDark: factor(light),
}).refine(
  ({ baseDark, baseLight, screenFactor, matteDark }) =>
    baseDark.value < matteDark.value && matteDark.value < baseLight.value && baseLight.value * screenFactor.value <= 1,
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
