// The language guard shared by the demonstration tests: after a language
// switch, nothing a demonstration shows or names may still be in the other
// language. Every demonstration's spec calls it with its step's messages.
import type { Page } from '@playwright/test'

type Bilingual = { sv: string; en: string }

/**
 * Every `aria-label`, `aria-valuetext`, `alt`, `title` and visible text inside the demonstration
 * host and the controls area that equals one of `messages` in the language not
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
    for (const scope of document.querySelectorAll('demo-host, [data-demo-controls]')) {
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
