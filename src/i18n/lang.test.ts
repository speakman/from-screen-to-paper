import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEY } from '../lib/store'
import { getLang, onLangChange, resolveInitialLang, setLang } from './lang'

describe('resolveInitialLang', () => {
  it('prefers a valid query parameter', () => {
    expect(resolveInitialLang({ query: 'en', stored: 'sv', navigator: ['sv-SE'] })).toBe('en')
  })

  it('ignores an unknown query parameter and uses the stored choice', () => {
    expect(resolveInitialLang({ query: 'xx', stored: 'sv', navigator: ['en'] })).toBe('sv')
  })

  it('ignores an unknown stored value and uses the browser languages', () => {
    expect(resolveInitialLang({ query: null, stored: 'zz', navigator: ['sv'] })).toBe('sv')
  })

  it('chooses Swedish when any browser language is Swedish', () => {
    expect(resolveInitialLang({ query: null, stored: null, navigator: ['en-GB', 'sv-SE'] })).toBe('sv')
  })

  it('falls back to English', () => {
    expect(resolveInitialLang({ query: null, stored: null, navigator: ['de-DE'] })).toBe('en')
    expect(resolveInitialLang({ query: null, stored: null, navigator: [] })).toBe('en')
  })
})

describe('setLang', () => {
  beforeEach(() => {
    document.documentElement.lang = 'sv'
    document.documentElement.dataset.titleSv = 'Titel'
    document.documentElement.dataset.titleEn = 'Title'
    document.body.innerHTML = '<button data-label-sv="Språk" data-label-en="Language"></button>'
    localStorage.clear()
  })

  afterEach(() => {
    history.replaceState(null, '', '/')
  })

  it('keeps every other parameter and the fragment when it replaces the lang parameter', () => {
    history.replaceState(null, '', '/step/one/?via=sample&lang=en#x')
    setLang('sv')
    expect(location.pathname + location.search + location.hash).toBe('/step/one/?via=sample&lang=sv#x')
  })

  it('leaves a URL without a lang parameter unchanged', () => {
    history.replaceState(null, '', '/step/one/?via=sample#x')
    setLang('en')
    expect(location.pathname + location.search + location.hash).toBe('/step/one/?via=sample#x')
  })

  it('sets the page language, title and labels', () => {
    setLang('en')
    expect(document.documentElement.lang).toBe('en')
    expect(getLang()).toBe('en')
    expect(document.title).toBe('Title')
    expect(document.querySelector('button')?.getAttribute('aria-label')).toBe('Language')
  })

  it('stores the choice', () => {
    setLang('en')
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').lang).toBe('en')
  })

  it('keeps working in memory when storage refuses to save', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    try {
      setLang('en')
      expect(getLang()).toBe('en')
      expect(warn).toHaveBeenCalled()
    } finally {
      setItem.mockRestore()
      warn.mockRestore()
    }
  })

  it('tells listeners about the change until their signal aborts', () => {
    const seen: string[] = []
    const controller = new AbortController()
    onLangChange((lang) => seen.push(lang), controller.signal)
    setLang('en')
    controller.abort()
    setLang('sv')
    expect(seen).toEqual(['en'])
  })
})
