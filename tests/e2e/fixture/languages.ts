// The language guard shared by the demonstration tests: after a language
// switch, nothing a demonstration shows or names may still be in the other
// language. Every demonstration's spec calls it with its step's texts.
import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { parse } from 'yaml'

type Bilingual = { sv: string; en: string }

/**
 * Every text a step's demonstration can show: the shared texts of ui.yaml
 * (`demo.<key>`, under `<key>`, as `env.shared` reads them) and the step's own
 * messages (as `env.t` reads them), from the step file `stepFile`.
 */
export function demoTexts(stepFile: string): Record<string, Bilingual> {
  const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
  const shared = Object.entries(ui).filter(([key]) => key.startsWith('demo.')).map(([key, text]) => [key.slice('demo.'.length), text])
  const step = parse(readFileSync(stepFile, 'utf8')) as { demo: { messages: Record<string, Bilingual> } }
  return { ...Object.fromEntries(shared), ...step.demo.messages }
}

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
 * demonstration host, a controls area or the caption under a stage (whose
 * texts the demonstrations set in the language shown): text written into a
 * template instead of coming from content.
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
      if (parent.closest('[data-l], [data-set-lang], demo-host, [data-demo-controls], [data-stage-caption]')) continue
      found.push(`${parent.outerHTML.slice(0, 60)}: "${text.trim()}"`)
    }
    return found
  })
}
