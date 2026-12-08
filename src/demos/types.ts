import type { ZodType } from 'astro/zod'
import type { Lang } from '../i18n/lang'
import type { LearnerStore } from '../lib/store'

/** What a demonstration's picture can be trusted for. */
export type TruthBasis = 'real-world' | 'perceptual-live' | 'numeric' | 'relative'

/** What a demonstration declares about itself; read by the content check and the step page. */
export interface DemoMeta<P> {
  kind: string
  params: ZodType<P>
  messageKeys: readonly string[]
  truthBasis: TruthBasis
}

/** What the host gives a demonstration: its texts, the page and the learner's state. */
export interface DemoEnv {
  /** The language currently shown. */
  readonly lang: Lang
  /** The step's message `key` in the current language, with `{name}` filled from `vars`; throws when the step has no such message. */
  t(key: string, vars?: Record<string, string | number>): string
  /** `n` with `digits` decimals: a decimal comma in Swedish, a point in English. */
  format(n: number, digits?: number): string
  /** Whether the learner asks for reduced motion, read when asked. */
  readonly reducedMotion: boolean
  readonly store: LearnerStore
  /** Base-prefixed path to a file in `public/`. */
  asset(path: string): string
  /** Marks the step as used; the first call reveals the notice line. */
  interacted(): void
  /** Shows or hides the stage's label for a simulated print view. */
  setSimulation(on: boolean): void
  /** Says `text` to screen readers through the host's polite live region. */
  announce(text: string): void
  /** Aborted when the host element leaves the page. */
  readonly signal: AbortSignal
}

/**
 * A demonstration: `mount` builds it once inside `root`. The host calls
 * `redraw()` after a language change and a resize; controls, focus and values
 * stay as they are.
 */
export interface Demo<P> {
  mount(root: HTMLElement, params: P, env: DemoEnv): { redraw(): void }
}
