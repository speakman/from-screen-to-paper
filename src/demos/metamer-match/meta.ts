import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type MetamerMatchParams = z.infer<typeof params>

export default {
  kind: 'metamer-match',
  params,
  messageKeys: ['diagram.alt', 'broad', 'mixed', 'red', 'red.decrease', 'red.increase',
    'green', 'green.decrease', 'green.increase', 'results', 'results.values', 'matched', 'unmatched', 'cone.l', 'cone.m', 'cone.s'],
  truthBasis: 'numeric',
} satisfies DemoMeta<MetamerMatchParams>
