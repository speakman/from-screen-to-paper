// The `<demo-host>` element: loads the one demonstration a step needs, on
// demand, mounts it once and keeps it in step with the page: a language change
// clears what its live region said, refreshes the controls it made through its
// environment and then calls its `redraw()`; a resize calls `redraw()`. The
// page renders the host inside the stage and an empty controls area under it:
//
//   <demo-host data-kind="probe">
//     <script type="application/json">{ "params": …, "messages": …, "shared": … }</script>
//     <p data-demo-failed hidden>…the failure text in both languages…</p>
//   </demo-host>
//   …
//   <div data-demo-controls></div>
//
// and, inside the stage's `.work`, an empty caption area under the surround
// (`[data-stage-caption]`) for the labels of what the stage shows.
//
// When the demonstration cannot start, its `mount`, `redraw` or a control
// callback throws, or it calls `env.fail()`, the error is logged once,
// everything it built is removed and the failure text is shown.
import { PLACEHOLDER } from '../i18n/fill'
import { getLang, onLangChange, type Lang } from '../i18n/lang'
import { learnerStore } from '../lib/store'
import { asset, href } from '../lib/url'
import { createButton } from '../ui/button'
import { createNote } from '../ui/note'
import { createReadout } from '../ui/readout'
import { createReset } from '../ui/reset'
import { createSegmented } from '../ui/segmented'
import { createSlider } from '../ui/slider'
import { createSwitch } from '../ui/switch'
import type { Demo, DemoEnv } from './types'

type Loader = () => Promise<{ default: Demo<any> }>
type Messages = Record<string, { sv: string; en: string }>

const LOCALES: Record<Lang, string> = { sv: 'sv-SE', en: 'en-GB' }

/** The kind of a demonstration from its path relative to this folder: `./room-light/demo.ts` → `room-light`. */
export function kindOf(globKey: string): string {
  const match = /^\.\/([a-z0-9]+(?:-[a-z0-9]+)*)\/demo\.ts$/.exec(globKey)
  if (!match) throw new Error(`kindOf: "${globKey}" is not a path of the form ./<kind>/demo.ts`)
  return match[1]!
}

/** Every demonstration of the site by kind; each one is its own chunk, fetched only when a page needs it. */
export const demoLoaders: Record<string, Loader> = Object.fromEntries(
  Object.entries(import.meta.glob<{ default: Demo<any> }>('./[a-z]*/demo.ts')).map(([key, load]) => [kindOf(key), load]),
)

/**
 * The params, the step's messages and the shared demonstration texts (the
 * `demo.*` texts of ui.yaml, without the prefix) the page gives the host.
 */
function readData(host: HTMLElement): { params: unknown; messages: Messages; shared: Messages } {
  const script = host.querySelector(':scope > script[type="application/json"]')
  if (!script) throw new Error('the host has no data script')
  const data: unknown = JSON.parse(script.textContent ?? '')
  if (typeof data !== 'object' || data === null || !('messages' in data) || typeof data.messages !== 'object') {
    throw new Error('the host data has no messages')
  }
  if (!('shared' in data) || typeof data.shared !== 'object' || data.shared === null) {
    throw new Error('the host data has no shared texts')
  }
  return { params: 'params' in data ? data.params : {}, messages: data.messages as Messages, shared: data.shared as Messages }
}

/** `text` with each `{name}` filled from `vars`; `what` names the text in the error for a placeholder without a value. */
function fillText(text: string, vars: Record<string, string | number> | undefined, what: string): string {
  return text.replace(PLACEHOLDER, (_, name: string) => {
    if (!vars || !Object.hasOwn(vars, name)) throw new Error(`${what} has no value for "{${name}}"`)
    return String(vars[name])
  })
}

/** Calls `cb` at most once per animation frame after the width of `element` changes, until `signal` aborts. */
function onResize(element: HTMLElement, cb: () => void, signal: AbortSignal): void {
  let width: number | undefined
  let frame = 0
  const observer = new ResizeObserver((entries) => {
    const next = entries.at(-1)?.contentRect.width
    if (next === undefined || next === width) return
    const first = width === undefined
    width = next
    // The first observation reports the size the demonstration was mounted at.
    if (first || frame !== 0) return
    frame = requestAnimationFrame(() => {
      frame = 0
      cb()
    })
  })
  observer.observe(element)
  signal.addEventListener('abort', () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  })
}

interface Parts {
  host: HTMLElement
  stage: HTMLElement
  controls: HTMLElement
  caption: HTMLElement
  live: HTMLElement
}

interface Run {
  signal: AbortSignal
  /** Whether `mount` has returned; readouts made before then announce only after it. */
  mounted: boolean
  /** The readouts made while mounting, to announce their changes once it has returned. */
  readouts: { announceChanges(): void }[]
  /** Every control and kept part, refreshed on a language change. */
  refreshable: { refresh(): void }[]
  /** Wraps a callback of the demonstration: an exception in it stops the demonstration. */
  guard<A extends unknown[]>(callback: (...args: A) => void): (...args: A) => void
  fail(error: unknown): void
}

function createEnv(parts: Parts, kind: string, texts: { messages: Messages; shared: Messages }, run: Run): DemoEnv {
  const { messages, shared } = texts
  const { host, live } = parts
  const { guard } = run
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const store = learnerStore()
  const keep = <C extends { refresh(): void }>(part: C): C => {
    run.refreshable.push(part)
    return part
  }
  return {
    slider: (options) =>
      keep(
        createSlider({
          ...options,
          onInput: guard(options.onInput),
          ...(options.onCommit && { onCommit: guard(options.onCommit) }),
        }),
      ),
    segmented: (options) => keep(createSegmented({ ...options, onChange: guard(options.onChange) })),
    readout: (label) => {
      const readout = keep(createReadout(label))
      // What a readout shows while the demonstration mounts is not announced.
      if (run.mounted) readout.announceChanges()
      else run.readouts.push(readout)
      return readout
    },
    reset: (label, onReset) => keep(createReset(label, guard(onReset))),
    toggle: (options) => keep(createSwitch({ ...options, onChange: guard(options.onChange) })),
    button: (label, onClick) => keep(createButton(label, guard(onClick))),
    note: (text, link) => keep(createNote(text, link)),
    keep,
    fail: run.fail,
    stepHref: (stepId) => href(`/step/${stepId}/`),
    get lang() {
      return getLang()
    },
    t(key, vars) {
      if (!Object.hasOwn(messages, key)) throw new Error(`Demonstration "${kind}" has no message "${key}"`)
      return fillText(messages[key]![getLang()], vars, `Demonstration "${kind}", message "${key}",`)
    },
    shared(key, vars) {
      if (!Object.hasOwn(shared, key)) throw new Error(`Demonstration "${kind}": ui.yaml has no text "demo.${key}"`)
      return fillText(shared[key]![getLang()], vars, `Demonstration "${kind}", shared text "demo.${key}",`)
    },
    format(n, digits) {
      const decimals = digits === undefined ? { maximumFractionDigits: 3 } : { minimumFractionDigits: digits, maximumFractionDigits: digits }
      return new Intl.NumberFormat(LOCALES[getLang()], { notation: 'standard', signDisplay: 'negative', ...decimals }).format(n)
    },
    get reducedMotion() {
      return motion.matches
    },
    store,
    asset,
    interacted() {
      const step = host.closest<HTMLElement>('[data-step]')
      if (step && !step.hasAttribute('data-interacted')) step.setAttribute('data-interacted', '')
    },
    setSimulation(on) {
      // From the first call on, the label's room is kept under the stage, so
      // that nothing moves when the label shows.
      const surround = host.closest('.surround')
      surround?.setAttribute('data-simulation-room', '')
      surround?.toggleAttribute('data-simulated', on)
    },
    announce(text) {
      live.textContent = text
    },
    signal: run.signal,
  }
}

async function start(host: HTMLElement, loaders: Record<string, Loader>, hostSignal: AbortSignal): Promise<void> {
  const kind = host.dataset.kind ?? ''
  // Stops this demonstration's listeners when the host leaves the page or the demonstration fails.
  const controller = new AbortController()
  hostSignal.addEventListener('abort', () => controller.abort(), { signal: controller.signal })
  let parts: Parts | undefined
  let failed = false

  const fail = (error: unknown): void => {
    if (failed) return
    failed = true
    controller.abort()
    if (parts) {
      parts.stage.remove()
      parts.live.remove()
      parts.controls.replaceChildren()
      parts.caption.replaceChildren()
      host.closest('.surround')?.removeAttribute('data-simulated')
      host.closest('.surround')?.removeAttribute('data-simulation-room')
    }
    console.error(`Demonstration "${kind}" failed:`, error)
    host.querySelector('[data-demo-failed]')?.removeAttribute('hidden')
  }
  const guard =
    <A extends unknown[]>(callback: (...args: A) => void) =>
    (...args: A): void => {
      if (failed) return
      try {
        callback(...args)
      } catch (error) {
        fail(error)
      }
    }
  const run: Run = { signal: controller.signal, mounted: false, readouts: [], refreshable: [], guard, fail }

  try {
    // In the unit tests' DOM, `innerHTML` connects the host before appending
    // its children; they are in place one microtask later. A browser's parser
    // has appended them before the page's module script defines the element.
    await Promise.resolve()
    const { params, messages, shared } = readData(host)
    const controls = host.closest('[data-step]')?.querySelector<HTMLElement>('[data-demo-controls]')
    if (!controls) throw new Error('the page has no controls area for the demonstration')
    const caption = host.closest('.work')?.querySelector<HTMLElement>('[data-stage-caption]')
    if (!caption) throw new Error('the page has no caption area under the stage')
    const load = Object.hasOwn(loaders, kind) ? loaders[kind] : undefined
    if (!load) throw new Error('no demonstration of this kind exists')
    const demo = (await load()).default
    if (controller.signal.aborted) return

    const stage = document.createElement('div')
    stage.className = 'demo-stage'
    const live = document.createElement('p')
    live.className = 'visually-hidden'
    live.setAttribute('aria-live', 'polite')
    host.append(stage, live)
    parts = { host, stage, controls, caption, live }

    const { redraw } = demo.mount({ stage, controls, caption }, params, createEnv(parts, kind, { messages, shared }, run))
    // `env.fail()` during `mount` has already stopped it.
    if (controller.signal.aborted) return
    run.mounted = true
    for (const readout of run.readouts) readout.announceChanges()

    onLangChange(
      guard(() => {
        // What was said is in the other language now; it is not said again.
        live.textContent = ''
        for (const part of run.refreshable) part.refresh()
        redraw()
      }),
      controller.signal,
    )
    onResize(host, guard(redraw), controller.signal)
  } catch (error) {
    fail(error)
  }
}

/** Registers `<demo-host>`, which takes its demonstration from `loaders` by its `data-kind`. */
export function defineHost(loaders: Record<string, Loader>): void {
  customElements.define(
    'demo-host',
    class extends HTMLElement {
      #controller: AbortController | undefined

      connectedCallback(): void {
        // Each element mounts once; after it has left the page it stays stopped.
        if (this.#controller) return
        this.#controller = new AbortController()
        void start(this, loaders, this.#controller.signal)
      }

      disconnectedCallback(): void {
        this.#controller?.abort()
      }
    },
  )
}
