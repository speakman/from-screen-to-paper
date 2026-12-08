import type { ZodType } from 'astro/zod'

/** What a demonstration's picture can be trusted for. */
export type TruthBasis = 'real-world' | 'perceptual-live' | 'numeric' | 'relative'

/** What a demonstration declares about itself; read by the content check and the step page. */
export interface DemoMeta<P> {
  kind: string
  params: ZodType<P>
  messageKeys: readonly string[]
  truthBasis: TruthBasis
}
