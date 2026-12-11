import type { ZodType } from 'astro/zod'
import type { Lang } from '../i18n/lang'
import type { LearnerStore } from '../lib/store'
import type { createButton } from '../ui/button'
import type { createNote, NoteLink } from '../ui/note'
import type { createReadout } from '../ui/readout'
import type { createReset } from '../ui/reset'
import type { createSegmented } from '../ui/segmented'
import type { createSlider, SliderOptions } from '../ui/slider'
import type { createSwitch } from '../ui/switch'
import type { Text } from '../ui/text'

/** What a demonstration's picture can be trusted for. */
export type TruthBasis = 'real-world' | 'perceptual-live' | 'numeric' | 'relative'

/**
 * What a demonstration declares about itself. The content check reads `kind`,
 * `params` and `messageKeys`; the step page finds the demonstration by `kind`
 * and parses the step's params with `params`. `truthBasis` is declared for
 * every demonstration but read by nothing.
 */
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
   * and refreshes its labels on a language change, before `redraw()`. The
   * callbacks given to them run under the same guard as `redraw()`: one that
   * throws stops the demonstration, as `fail()` does.
   */
  slider(options: SliderOptions): ReturnType<typeof createSlider>
  segmented<T extends string>(options: Parameters<typeof createSegmented<T>>[0]): ReturnType<typeof createSegmented<T>>
  readout(label: Text): ReturnType<typeof createReadout>
  reset(label: Text, onReset: () => void): ReturnType<typeof createReset>
  /** A switch for something on or off, named by `label`; it can be disabled while it has nothing to act on. */
  toggle(options: Parameters<typeof createSwitch>[0]): ReturnType<typeof createSwitch>
  /** A plain action button named by `label`. */
  button(label: Text, onClick: () => void): ReturnType<typeof createButton>
  /**
   * A quiet line under the stage, for conditions and assumptions; hidden with
   * `el.hidden`. With `link` it ends with a link to another page, such as a step.
   */
  note(text: Text, link?: NoteLink): ReturnType<typeof createNote>
  /**
   * Hands the host any other part with a `refresh()` (such as a photo view's
   * alt and failure texts), to be refreshed with the controls. Controls and
   * kept parts are created once, during `mount`.
   */
  keep<C extends { refresh(): void }>(part: C): C
  /**
   * Stops the demonstration for a failure found after `mount` (an asynchronous
   * load, for example): logs `error`, removes what was built and shows the failure text.
   */
  fail(error: unknown): void
  /** The base-prefixed address of another step, for a link in a demonstration's text. */
  stepHref(stepId: string): string
  /** The language currently shown. */
  readonly lang: Lang
  /**
   * The step's message `key` in the current language, with `{name}` filled from
   * `vars`; throws when the step has no such message or a placeholder has no value.
   */
  t(key: string, vars?: Record<string, string | number>): string
  /**
   * The text of `ui.yaml`'s key `demo.<key>` in the current language, filled
   * as `t` fills it: a text that many demonstrations show in the same words
   * (a photograph's failure text, the notes of a print view, a reset label).
   * Throws when there is no such text or a placeholder has no value.
   */
  shared(key: string, vars?: Record<string, string | number>): string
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
  /**
   * The demonstration's own element for its picture, inside the page's stage
   * (`[data-stage]` on the mid-grey surround with the simulation label), which
   * is a different element. An attribute a demonstration sets about its
   * picture, such as `data-over-range`, goes on this element.
   */
  stage: HTMLElement
  /** Under the stage, on the page background: the controls and readouts. */
  controls: HTMLElement
  /**
   * Under the stage, on the page: the labels of what the stage shows, one
   * child per part of the picture, laid out in equal columns in one row.
   */
  caption: HTMLElement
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
