// The head script in `src/layouts/Base.astro` repeats the rule of
// `resolveInitialLang`, because it runs before first paint and cannot import a
// module. This test runs that script against the same cases as the function,
// so that the two cannot drift apart unnoticed.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { STORAGE_KEY } from '../lib/store'
import { resolveInitialLang, type Lang } from './lang'

const layout = readFileSync('src/layouts/Base.astro', 'utf8') // relative to the repository root, where the tests run

function headScript(): string {
  const match = /<script is:inline define:vars=\{\{ storageKey: STORAGE_KEY \}\}>([\s\S]*?)<\/script>/.exec(layout)
  if (!match?.[1]) throw new Error('the inline head script was not found in Base.astro')
  return match[1]
}

const THROWS = Symbol('storage throws')
const UNREACHABLE = Symbol('storage cannot be reached')

interface Case {
  query: string | null
  /** The raw stored text, or a storage failure. */
  storage: string | null | typeof THROWS | typeof UNREACHABLE
  /** What `resolveInitialLang` receives for that storage: the stored `lang` when it is a string. */
  stored: string | null
  navigator: string[]
  expected: Lang
}

const cases: Case[] = [
  { query: 'en', storage: '{"lang":"sv"}', stored: 'sv', navigator: ['sv-SE'], expected: 'en' },
  { query: 'xx', storage: '{"lang":"sv"}', stored: 'sv', navigator: ['en'], expected: 'sv' },
  { query: null, storage: '{"lang":"zz"}', stored: 'zz', navigator: ['sv'], expected: 'sv' },
  { query: null, storage: null, stored: null, navigator: ['en-GB', 'sv-SE'], expected: 'sv' },
  { query: null, storage: null, stored: null, navigator: ['de-DE'], expected: 'en' },
  { query: null, storage: null, stored: null, navigator: [], expected: 'en' },
  { query: 'EN', storage: '{"lang":"sv"}', stored: 'sv', navigator: ['en'], expected: 'sv' },
  { query: null, storage: '{"lang":"en"}', stored: 'en', navigator: ['sv-SE'], expected: 'en' },
  { query: null, storage: 'null', stored: null, navigator: ['sv-SE'], expected: 'sv' },
  { query: null, storage: '"en"', stored: null, navigator: ['sv-SE'], expected: 'sv' },
  { query: null, storage: '42', stored: null, navigator: ['sv-SE'], expected: 'sv' },
  { query: null, storage: '["en"]', stored: null, navigator: ['sv-SE'], expected: 'sv' },
  { query: null, storage: '{"lang":["en"]}', stored: null, navigator: ['sv-SE'], expected: 'sv' },
  { query: null, storage: '{not json', stored: null, navigator: ['en-GB'], expected: 'en' },
  { query: null, storage: THROWS, stored: null, navigator: ['en-GB'], expected: 'en' },
  { query: null, storage: UNREACHABLE, stored: null, navigator: ['en-GB'], expected: 'en' },
  { query: 'sv', storage: THROWS, stored: null, navigator: ['en-GB'], expected: 'sv' },
]

/** Runs the head script in a page stub and returns the language it set. */
function runHeadScript(c: Case): string {
  const html = {
    lang: 'sv',
    getAttribute: (name: string) => (name === 'data-title-en' ? 'Title' : 'Titel'),
  }
  const context: Record<string, unknown> = {
    storageKey: STORAGE_KEY,
    location: { search: c.query === null ? '' : `?lang=${c.query}` },
    navigator: { languages: c.navigator, language: c.navigator[0] ?? '' },
    document: { documentElement: html, title: '' },
    URLSearchParams,
  }
  const { storage } = c
  if (storage === UNREACHABLE) {
    Object.defineProperty(context, 'localStorage', {
      get() {
        throw new Error('storage blocked')
      },
    })
  } else {
    context.localStorage = {
      getItem(key: string) {
        if (storage === THROWS) throw new Error('storage blocked')
        return key === STORAGE_KEY ? storage : null
      },
    }
  }
  runInNewContext(headScript(), context)
  return html.lang
}

describe('the inline head script', () => {
  it('is found in Base.astro', () => {
    expect(headScript()).toContain('localStorage')
  })

  it.each(cases.map((c) => [describeCase(c), c] as const))('chooses as resolveInitialLang does: %s', (_, c) => {
    const expected = resolveInitialLang({ query: c.query, stored: c.stored, navigator: c.navigator })
    expect(expected).toBe(c.expected)
    expect(runHeadScript(c)).toBe(expected)
  })
})

function describeCase(c: Case): string {
  const storage = c.storage === THROWS ? 'throws' : c.storage === UNREACHABLE ? 'unreachable' : String(c.storage)
  return `query ${String(c.query)}, storage ${storage}, navigator [${c.navigator.join(', ')}]`
}
