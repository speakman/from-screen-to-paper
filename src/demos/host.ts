// The `<demo-host>` element: loads the one demonstration a step needs, on
// demand, mounts it once and keeps it in step with the page: a language change
// refreshes the controls it made through its environment and then calls its
// `redraw()`; a resize calls `redraw()`. The page renders the host inside the
// stage and an empty controls area under it:
//
//   <demo-host data-kind="probe">
//     <script type="application/json">{ "params": …, "messages": … }</script>
//     <p data-demo-failed hidden>…the failure text in both languages…</p>
//   </demo-host>
//   …
//   <div data-demo-controls></div>
//
// When the demonstration cannot start, or its `mount` or `redraw` throws, the
// error is logged once, everything it built is removed and the failure text is shown.
import { getLang, onLangChange, type Lang } from '../i18n/lang'
import { learnerStore } from '../lib/store'
import { asset } from '../lib/url'
import { createReadout } from '../ui/readout'
import { createReset } from '../ui/reset'
import { createSegmented } from '../ui/segmented'
import { createSlider } from '../ui/slider'
import type { Demo, DemoEnv } from './types'

type Loader = () => Promise<{ default: Demo<any> }>
type Messages = Record<string, { sv: string; en: string }>

const PLACEHOLDER = /\{([^{}\s]+)\}/g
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

/** The params and messages the page gives the host. */
function readData(host: HTMLElement): { params: unknown; messages: Messages } {
  const script = host.querySelector(':scope > script[type="application/json"]')
  if (!script) throw new Error('the host has no data script')
  const data: unknown = JSON.parse(script.textContent ?? '')
  if (typeof data !== 'object' || data === null || !('messages' in data) || typeof data.messages !== 'object') {
    throw new Error('the host data has no messages')
  }
  return { params: 'params' in data ? data.params : {}, messages: data.messages as Messages }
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
  live: HTMLElement
}

function createEnv(
  parts: Parts,
  kind: string,
  messages: Messages,
  signal: AbortSignal,
  controls: { refresh(): void }[],
): DemoEnv {
  const { host, live } = parts
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const store = learnerStore()
  const kept = <C extends { refresh(): void }>(control: C): C => {
    controls.push(control)
    return control
  }
  return {
    slider: (options) => kept(createSlider(options)),
    segmented: (options) => kept(createSegmented(options)),
    readout: (label) => kept(createReadout(label)),
    reset: (label, onReset) => kept(createReset(label, onReset)),
    get lang() {
      return getLang()
    },
    t(key, vars) {
      if (!Object.hasOwn(messages, key)) throw new Error(`Demonstration "${kind}" has no message "${key}"`)
      return messages[key]![getLang()].replace(PLACEHOLDER, (_, name: string) => {
        if (!vars || !Object.hasOwn(vars, name)) {
          throw new Error(`Demonstration "${kind}" gave no value for "{${name}}" in message "${key}"`)
        }
        return String(vars[name])
      })
    },
    format(n, digits) {
      const decimals = digits === undefined ? { maximumFractionDigits: 3 } : { minimumFractionDigits: digits, maximumFractionDigits: digits }
      return new Intl.NumberFormat(LOCALES[getLang()], { notation: 'standard', ...decimals }).format(n)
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
      host.closest('.surround')?.toggleAttribute('data-simulated', on)
    },
    announce(text) {
      live.textContent = text
    },
    signal,
  }
}

async function start(host: HTMLElement, loaders: Record<string, Loader>, hostSignal: AbortSignal): Promise<void> {
  const kind = host.dataset.kind ?? ''
  // Stops this demonstration's listeners when the host leaves the page or the demonstration fails.
  const run = new AbortController()
  hostSignal.addEventListener('abort', () => run.abort(), { signal: run.signal })
  let parts: Parts | undefined

  const fail = (error: unknown): void => {
    run.abort()
    if (parts) {
      parts.stage.remove()
      parts.live.remove()
      parts.controls.replaceChildren()
      host.closest('.surround')?.removeAttribute('data-simulated')
    }
    console.error(`Demonstration "${kind}" failed:`, error)
    host.querySelector('[data-demo-failed]')?.removeAttribute('hidden')
  }

  try {
    // In the unit tests' DOM, `innerHTML` connects the host before appending
    // its children; they are in place one microtask later. A browser's parser
    // has appended them before the page's module script defines the element.
    await Promise.resolve()
    const { params, messages } = readData(host)
    const controls = host.closest('[data-step]')?.querySelector<HTMLElement>('[data-demo-controls]')
    if (!controls) throw new Error('the page has no controls area for the demonstration')
    const load = Object.hasOwn(loaders, kind) ? loaders[kind] : undefined
    if (!load) throw new Error('no demonstration of this kind exists')
    const demo = (await load()).default
    if (run.signal.aborted) return

    const stage = document.createElement('div')
    stage.className = 'demo-stage'
    const live = document.createElement('p')
    live.className = 'visually-hidden'
    live.setAttribute('aria-live', 'polite')
    host.append(stage, live)
    parts = { host, stage, controls, live }

    const made: { refresh(): void }[] = []
    const { redraw } = demo.mount({ stage, controls }, params, createEnv(parts, kind, messages, run.signal, made))

    const guarded = (update: () => void) => () => {
      try {
        update()
      } catch (error) {
        fail(error)
      }
    }
    onLangChange(
      guarded(() => {
        for (const control of made) control.refresh()
        redraw()
      }),
      run.signal,
    )
    onResize(host, guarded(redraw), run.signal)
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
