// The language guard shared by the demonstration tests: after a language
// switch, nothing a demonstration shows or names may still be in the other
// language. Every demonstration's spec calls it with its step's messages.
import type { Page } from '@playwright/test'

type Bilingual = { sv: string; en: string }

/**
 * Every `aria-label`, `aria-valuetext`, `alt`, `title` and visible text inside the demonstration
 * host, the controls area and the caption under the stage that equals one of `messages` in the language not
 * shown. A placeholder such as `{n}` matches any text. Messages that read the
 * same in both languages are left out.
 */
export function otherLanguageTexts(page: Page, messages: Record<string, Bilingual>): Promise<string[]> {
  return page.evaluate((messages) => {
    const other = document.documentElement.lang === 'en' ? 'sv' : 'en'
    const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const patterns = Object.entries(messages)
      .filter(([, text]) => text.sv !== text.en)
      .map(([key, text]) => {
        const literals = text[other].split(/\{[^{}\s]+\}/)
        return { key, literal: literals.join('').trim(), pattern: new RegExp(`^${literals.map(escape).join('.+')}$`) }
      })
      .filter(({ literal }) => literal !== '')

    const found: string[] = []
    const check = (element: Element, where: string, value: string) => {
      const text = value.replace(/\s+/g, ' ').trim()
      for (const { key, pattern } of patterns) {
        if (pattern.test(text)) found.push(`${element.outerHTML.slice(0, 60)} ${where} "${text}" is "${key}" in ${other}`)
      }
    }
    for (const scope of document.querySelectorAll('demo-host, [data-demo-controls], [data-stage-caption]')) {
      for (const element of [scope, ...scope.querySelectorAll('*')]) {
        for (const attribute of ['aria-label', 'aria-valuetext', 'alt', 'title']) {
          const value = element.getAttribute(attribute)
          if (value !== null) check(element, attribute, value)
        }
        if (!element.checkVisibility()) continue
        const own = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent)
        if (own.join('').trim() !== '') check(element, 'text', own.join(''))
      }
    }
    return found
  }, messages)
}

/**
 * Every visible text node holding two or more letters in a row that has no
 * ancestor with `data-l` and is not inside the language switch, a
 * demonstration host or a controls area (whose texts the demonstrations set
 * per language): text written into a template instead of coming from content.
 */
export function untaggedTexts(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? ''
      if (!/\p{L}{2}/u.test(text)) continue
      const parent = node.parentElement
      if (!parent || !parent.checkVisibility()) continue
      if (parent.closest('[data-l], [data-set-lang], demo-host, [data-demo-controls]')) continue
      found.push(`${parent.outerHTML.slice(0, 60)}: "${text.trim()}"`)
    }
    return found
  })
}
