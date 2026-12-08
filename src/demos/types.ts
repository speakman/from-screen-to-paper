import type { ZodType } from 'astro/zod'
import type { Lang } from '../i18n/lang'
import type { LearnerStore } from '../lib/store'
import type { createReadout } from '../ui/readout'
import type { createReset } from '../ui/reset'
import type { createSegmented } from '../ui/segmented'
import type { createSlider, SliderOptions } from '../ui/slider'
import type { Text } from '../ui/text'

/** What a demonstration's picture can be trusted for. */
export type TruthBasis = 'real-world' | 'perceptual-live' | 'numeric' | 'relative'

/** What a demonstration declares about itself; read by the content check and the step page. */
export interface DemoMeta<P> {
  kind: string
  params: ZodType<P>
  messageKeys: readonly string[]
  truthBasis: TruthBasis
}

/**
 * What the host gives a demonstration: its texts, its controls, the page and
 * the learner's state.
 */
export interface DemoEnv {
  /**
   * The shared controls of `src/ui/`. The host keeps every control made here
   * and refreshes its labels on a language change, before `redraw()`.
   */
  slider(options: SliderOptions): ReturnType<typeof createSlider>
  segmented<T extends string>(options: Parameters<typeof createSegmented<T>>[0]): ReturnType<typeof createSegmented<T>>
  readout(label: Text): ReturnType<typeof createReadout>
  reset(label: Text, onReset: () => void): ReturnType<typeof createReset>
  /** The language currently shown. */
  readonly lang: Lang
  /**
   * The step's message `key` in the current language, with `{name}` filled from
   * `vars`; throws when the step has no such message or a placeholder has no value.
   */
  t(key: string, vars?: Record<string, string | number>): string
  /** `n` in the current language's notation, with exactly `digits` decimals, or at most three without it. */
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
  /** Aborted when the host element leaves the page or the demonstration is stopped by an error. */
  readonly signal: AbortSignal
}

/** Where a demonstration lives on the page. */
export interface DemoParts {
  /** On the stage's mid-grey surround: the picture only. */
  stage: HTMLElement
  /** Under the stage, on the page background: the controls and readouts. */
  controls: HTMLElement
}

/**
 * A demonstration: `mount` builds it once, its picture in `parts.stage` and its
 * controls (made through `env`) in `parts.controls`. After a language change
 * the host refreshes those controls and then calls `redraw()`; after a resize
 * it calls `redraw()`. `redraw()` updates the picture and the demonstration's
 * own texts; controls, focus and values stay as they are.
 *
 * Limits: a host element is never moved in the document after it has mounted
 * (once it leaves the page it stays stopped), and a change of device pixel
 * ratio at an unchanged width does not trigger a redraw.
 */
export interface Demo<P> {
  mount(parts: DemoParts, params: P, env: DemoEnv): { redraw(): void }
}
