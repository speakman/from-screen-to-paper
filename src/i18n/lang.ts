// The page language. Every page carries both languages; `<html lang>` decides
// which one is shown (see the CSS in `src/layouts/Base.astro`). Changing it never
// reloads the page, so controls and their state stay exactly as they were.
import { createStore, type LearnerStore } from '../lib/store'

export type Lang = 'sv' | 'en'

let store: LearnerStore | undefined

/** One store for the language, created on first use. */
function learnerStore(): LearnerStore {
  store ??= createStore()
  return store
}

function isLang(value: unknown): value is Lang {
  return value === 'sv' || value === 'en'
}

/**
 * The language a page opens in: the `lang` query parameter, then the stored
 * choice, then Swedish if any browser language starts with `sv`, otherwise English.
 *
 * The inline head script in `src/layouts/Base.astro` repeats this rule, because
 * it runs before first paint and cannot import a module. Change both together.
 */
export function resolveInitialLang(i: { query: string | null; stored: string | null; navigator: readonly string[] }): Lang {
  if (isLang(i.query)) return i.query
  if (isLang(i.stored)) return i.stored
  return i.navigator.some((tag) => tag.toLowerCase().startsWith('sv')) ? 'sv' : 'en'
}

/** The language currently shown. */
export function getLang(): Lang {
  return document.documentElement.lang === 'en' ? 'en' : 'sv'
}

/**
 * Shows `lang` without storing it: sets `<html lang>`, the document title from
 * `<html data-title-sv data-title-en>` and the `aria-label` of every element
 * with `data-label-sv` and `data-label-en`.
 */
export function applyLang(lang: Lang): void {
  const html = document.documentElement
  html.lang = lang
  const title = html.getAttribute(`data-title-${lang}`)
  if (title !== null) document.title = title
  for (const element of document.querySelectorAll(`[data-label-sv][data-label-en]`)) {
    element.setAttribute('aria-label', element.getAttribute(`data-label-${lang}`) ?? '')
  }
}

/**
 * Switches the page to `lang`, stores the choice and, when the URL carries a
 * `lang` parameter, replaces its value so that a reload or a copied link keeps
 * the language. Every other parameter and the fragment stay as they are.
 */
export function setLang(lang: Lang): void {
  applyLang(lang)
  learnerStore().update({ lang })

  const { search } = location
  const replaced = search.replace(/([?&])lang=[^&]*/g, `$1lang=${lang}`)
  if (replaced !== search) {
    history.replaceState(history.state, '', `${location.pathname}${replaced}${location.hash}`)
  }

  document.dispatchEvent(new CustomEvent<Lang>('langchange', { detail: lang }))
}

/** Calls `cb` with the new language after every `setLang`, until `signal` aborts. */
export function onLangChange(cb: (lang: Lang) => void, signal?: AbortSignal): void {
  document.addEventListener(
    'langchange',
    (event) => {
      const lang = (event as CustomEvent<unknown>).detail
      if (isLang(lang)) cb(lang)
    },
    { signal },
  )
}
