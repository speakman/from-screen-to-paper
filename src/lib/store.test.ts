import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { STORAGE_KEY, createStore, learnerStore } from './store'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function fakeStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: (key) => (key in data ? data[key]! : null),
    setItem: (key, value) => {
      data[key] = value
    },
  }
}

function throwingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error('storage blocked')
    },
    setItem: () => {
      throw new Error('storage blocked')
    },
  }
}

describe('createStore', () => {
  let warn: MockInstance<typeof console.warn>
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => {
    warn.mockRestore()
  })

  it('persists between stores on the same storage', () => {
    const mem = fakeStorage()
    createStore(mem).update({ lastStep: 'paper-test' })
    expect(createStore(mem).get().lastStep).toBe('paper-test')
  })

  it('never lets stores on the same storage overwrite each other', () => {
    const mem = fakeStorage()
    const a = createStore(mem)
    const b = createStore(mem)
    a.update({ lang: 'en' })
    b.update({ lastStep: 'paper-test' })
    a.markVisited('start')
    expect(b.get()).toEqual({ lang: 'en', lastStep: 'paper-test', visited: ['start'] })
    expect(createStore(mem).get()).toEqual({ lang: 'en', lastStep: 'paper-test', visited: ['start'] })
  })

  it('warns once per store about unreadable stored state', () => {
    const bad = fakeStorage({ [STORAGE_KEY]: 'not json' })
    const s = createStore(bad)
    s.get()
    s.get()
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('keeps working in memory when storage throws on every call', () => {
    const s = createStore(throwingStorage())
    s.update({ lastStep: 'x' })
    s.markVisited('a')
    expect(s.get().lastStep).toBe('x')
    // One warning for the failed read, one for the first failed write; none after.
    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn.mock.calls[0]![0]).toContain('could not be read')
    expect(warn.mock.calls[1]![0]).toContain('could not be saved')
  })

  it('warns once when writing fails, then keeps the state in memory', () => {
    const readable = { getItem: () => null, setItem: throwingStorage().setItem }
    const s = createStore(readable)
    s.update({ lang: 'en' })
    s.update({ lastStep: 'x' })
    expect(s.get()).toEqual({ lang: 'en', lastStep: 'x', visited: [] })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]![0]).toContain(STORAGE_KEY)
  })

  it('works with no storage at all', () => {
    expect(createStore(null).get()).toEqual({ visited: [] })
  })

  it('discards malformed JSON, then overwrites it', () => {
    const bad = fakeStorage({ [STORAGE_KEY]: 'not json' })
    expect(createStore(bad).get()).toEqual({ visited: [] })
    expect(warn).toHaveBeenCalledTimes(1)
    const message = String(warn.mock.calls[0]![0])
    expect(message).toContain(STORAGE_KEY)
    expect(message).not.toContain('not json')
    createStore(bad).update({ lang: 'sv' })
    expect(JSON.parse(bad.data[STORAGE_KEY]!)).toEqual({ lang: 'sv', visited: [] })
  })

  it('drops out-of-range values field by field', () => {
    const odd = fakeStorage({
      [STORAGE_KEY]: JSON.stringify({ lang: 'zz', visited: 'no', paperTest: { level: 7 } }),
    })
    expect(createStore(odd).get()).toEqual({ visited: [] })
  })

  it('keeps valid fields next to invalid ones', () => {
    const paperTest = { level: 0.8, brighterThanScreen: false, takenAt: '2026-01-01T00:00:00Z' }
    const mixed = fakeStorage({
      [STORAGE_KEY]: JSON.stringify({ lang: 'en', lastStep: '', visited: ['a', 3], paperTest }),
    })
    expect(createStore(mixed).get()).toEqual({ lang: 'en', visited: [], paperTest })
  })

  it('drops a paper test with a level of 0 or below, or a missing field', () => {
    const at = (paperTest: unknown) =>
      createStore(fakeStorage({ [STORAGE_KEY]: JSON.stringify({ paperTest }) })).get().paperTest
    expect(at({ level: 0, brighterThanScreen: true, takenAt: 't' })).toBeUndefined()
    expect(at({ level: -0.5, brighterThanScreen: true, takenAt: 't' })).toBeUndefined()
    expect(at({ level: 1, brighterThanScreen: 'yes', takenAt: 't' })).toBeUndefined()
    expect(at({ level: 1, brighterThanScreen: true })).toBeUndefined()
    expect(at({ level: 1, brighterThanScreen: true, takenAt: 't' })).toEqual({
      level: 1,
      brighterThanScreen: true,
      takenAt: 't',
    })
  })

  it('drops a paper test with a NaN level', () => {
    // JSON cannot hold NaN, so it can only arrive through an update.
    const s = createStore(null)
    s.update({ paperTest: { level: NaN, brighterThanScreen: true, takenAt: 't' } })
    expect(s.get().paperTest).toBeUndefined()
  })

  it('logs nothing on the ordinary paths', () => {
    createStore(null).update({ lang: 'sv' })
    const empty = fakeStorage()
    createStore(empty).markVisited('a')
    createStore(empty).update({ lastStep: 'a' })
    expect(createStore(empty).get()).toEqual({ visited: ['a'], lastStep: 'a' })
    expect(warn).not.toHaveBeenCalled()
  })

  it('treats a stored value that is not an object as empty', () => {
    for (const raw of ['null', '[]', '42', '"text"']) {
      expect(createStore(fakeStorage({ [STORAGE_KEY]: raw })).get()).toEqual({ visited: [] })
    }
  })

  it('records a step visited twice only once', () => {
    const v = createStore(fakeStorage())
    v.markVisited('a')
    v.markVisited('a')
    expect(v.get().visited).toEqual(['a'])
  })

  describe('without an argument', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    afterEach(() => {
      if (original) Object.defineProperty(globalThis, 'localStorage', original)
      else delete (globalThis as { localStorage?: unknown }).localStorage
    })
    const setLocalStorage = (get: () => unknown) =>
      Object.defineProperty(globalThis, 'localStorage', { get, configurable: true })

    it('uses the browser storage when it can be reached', () => {
      const mem = fakeStorage()
      setLocalStorage(() => mem)
      createStore().update({ lang: 'en' })
      expect(JSON.parse(mem.data[STORAGE_KEY]!)).toEqual({ lang: 'en', visited: [] })
    })

    it('falls back to memory when reaching the browser storage throws', () => {
      setLocalStorage(() => {
        throw new Error('storage blocked')
      })
      const s = createStore()
      s.update({ lang: 'sv' })
      expect(s.get().lang).toBe('sv')
      // Blocked storage is expected in some browsers and is not reported.
      expect(warn).not.toHaveBeenCalled()
    })

    it('falls back to memory when there is no browser storage', () => {
      setLocalStorage(() => undefined)
      const s = createStore()
      s.markVisited('a')
      expect(s.get().visited).toEqual(['a'])
    })
  })

  it('does not let a caller change the state through the object it got', () => {
    const s = createStore(null)
    s.get().visited.push('a')
    expect(s.get().visited).toEqual([])
  })
})

describe('learnerStore', () => {
  it('returns the same store on every call, so that every part of a page shares it', () => {
    const store = learnerStore()
    expect(learnerStore()).toBe(store)
    store.markVisited('intro')
    expect(learnerStore().get().visited).toEqual(['intro'])
  })
})
