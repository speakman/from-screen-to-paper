// The `<demo-host>` element: loads the one demonstration a step needs, on
// demand, mounts it once and calls its `redraw()` after a language change and a
// resize. The page renders the host inside the stage:
//
//   <demo-host data-kind="probe">
//     <script type="application/json">{ "params": …, "messages": … }</script>
//     <p data-demo-failed hidden>…the failure text in both languages…</p>
//   </demo-host>
//
// When the demonstration cannot start, the failure text is shown and the error is logged.
import { getLang, onLangChange } from '../i18n/lang'
import { learnerStore } from '../lib/store'
import { asset } from '../lib/url'
import type { Demo, DemoEnv } from './types'

type Loader = () => Promise<{ default: Demo<any> }>
type Messages = Record<string, { sv: string; en: string }>

const PLACEHOLDER = /\{([^{}\s]+)\}/g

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

function createEnv(host: HTMLElement, kind: string, messages: Messages, live: HTMLElement, signal: AbortSignal): DemoEnv {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const store = learnerStore()
  return {
    get lang() {
      return getLang()
    },
    t(key, vars) {
      if (!Object.hasOwn(messages, key)) throw new Error(`Demonstration "${kind}" has no message "${key}"`)
      return messages[key]![getLang()].replace(PLACEHOLDER, (whole, name: string) =>
        vars && Object.hasOwn(vars, name) ? String(vars[name]) : whole,
      )
    },
    format(n, digits) {
      const text = digits === undefined ? String(n) : n.toFixed(digits)
      return getLang() === 'sv' ? text.replace('.', ',') : text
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

async function start(host: HTMLElement, loaders: Record<string, Loader>, signal: AbortSignal): Promise<void> {
  const kind = host.dataset.kind ?? ''
  let root: HTMLElement | undefined
  try {
    // A parser that builds the host in one go (as `innerHTML` does) connects it
    // before appending its children; they are in place one microtask later.
    await Promise.resolve()
    const { params, messages } = readData(host)
    const load = Object.hasOwn(loaders, kind) ? loaders[kind] : undefined
    if (!load) throw new Error('no demonstration of this kind exists')
    const demo = (await load()).default
    if (signal.aborted) return

    root = document.createElement('div')
    root.className = 'demo-root'
    const live = document.createElement('p')
    live.className = 'visually-hidden'
    live.setAttribute('aria-live', 'polite')
    host.append(root, live)

    const { redraw } = demo.mount(root, params, createEnv(host, kind, messages, live, signal))
    onLangChange(() => redraw(), signal)
    onResize(host, redraw, signal)
  } catch (error) {
    root?.remove()
    console.error(`Demonstration "${kind}" could not start:`, error)
    host.querySelector('[data-demo-failed]')?.removeAttribute('hidden')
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
