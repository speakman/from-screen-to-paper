// The learner's language, position and paper test, remembered in the browser.
// Storage may be missing, blocked or hold anything: the store then keeps working
// in memory for the rest of the page, and whatever it reads is checked field by field.

/** `level`: luminance of the white paper as a share of the screen's white, linear, 0 < level <= 1. */
export interface PaperTest {
  level: number
  brighterThanScreen: boolean
  takenAt: string
}

export interface LearnerState {
  lang?: 'sv' | 'en'
  lastStep?: string
  visited: string[]
  paperTest?: PaperTest
}

export interface LearnerStore {
  get(): LearnerState
  update(patch: Partial<LearnerState>): void
  markVisited(stepId: string): void
}

export const STORAGE_KEY = 'screen-to-paper:v1'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toPaperTest(value: unknown): PaperTest | undefined {
  if (!isRecord(value)) return undefined
  const { level, brighterThanScreen, takenAt } = value
  if (typeof level !== 'number' || !(level > 0 && level <= 1)) return undefined
  if (typeof brighterThanScreen !== 'boolean' || typeof takenAt !== 'string') return undefined
  return { level, brighterThanScreen, takenAt }
}

/** Keeps the fields of `value` that are valid and drops the rest. */
function sanitize(value: unknown): LearnerState {
  const state: LearnerState = { visited: [] }
  if (!isRecord(value)) return state
  const { lang, lastStep, visited, paperTest } = value
  if (lang === 'sv' || lang === 'en') state.lang = lang
  if (typeof lastStep === 'string' && lastStep !== '') state.lastStep = lastStep
  if (Array.isArray(visited) && visited.every((id) => typeof id === 'string')) {
    state.visited = [...visited]
  }
  const test = toPaperTest(paperTest)
  if (test) state.paperTest = test
  return state
}

function copy(state: LearnerState): LearnerState {
  const result: LearnerState = { ...state, visited: [...state.visited] }
  if (state.paperTest) result.paperTest = { ...state.paperTest }
  return result
}

/** Names an error without its message, which may quote stored data (as a JSON syntax error does). */
function errorName(error: unknown): string {
  return error instanceof Error ? error.name : typeof error
}

/** The browser's `localStorage`, or null where it is absent or reading it throws (blocked storage). */
function browserStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/**
 * Without an argument the store uses the browser's `localStorage` when it can be reached;
 * `null` keeps the state in memory only.
 *
 * Every call reads the stored state again and applies its change to that, so several
 * stores on one page (one per part of the page) never overwrite each other's fields.
 * Without storage, or after a failed write, the store keeps its own state in memory.
 */
export function createStore(storage: StorageLike | null = browserStorage()): LearnerStore {
  let backend = storage
  let state: LearnerState = { visited: [] }
  let readFailed = false

  /** The stored state, or this store's own state when there is none to read. */
  function read(): LearnerState {
    if (!backend) return state
    try {
      const raw = backend.getItem(STORAGE_KEY)
      return sanitize(raw === null ? undefined : JSON.parse(raw))
    } catch (error) {
      // Unreadable storage or malformed JSON: go on with this store's state; the next write replaces it.
      if (!readFailed) {
        console.warn(`Learner state under "${STORAGE_KEY}" could not be read and will be overwritten (${errorName(error)}).`)
        readFailed = true
      }
      return state
    }
  }

  function write(): void {
    if (!backend) return
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (error) {
      // Blocked or full storage: keep the state in memory for the rest of the page.
      console.warn(`Learner state under "${STORAGE_KEY}" could not be saved; keeping it in memory only (${errorName(error)}).`)
      backend = null
    }
  }

  state = read()

  return {
    get() {
      state = read()
      return copy(state)
    },
    update(patch) {
      state = sanitize({ ...read(), ...patch })
      write()
    },
    markVisited(stepId) {
      state = read()
      if (state.visited.includes(stepId)) return
      state = sanitize({ ...state, visited: [...state.visited, stepId] })
      write()
    },
  }
}

let shared: LearnerStore | undefined

/** The page's one store on the browser's storage, created on first use; every part of a page uses it. */
export function learnerStore(): LearnerStore {
  shared ??= createStore()
  return shared
}
