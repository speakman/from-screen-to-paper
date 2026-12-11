// The overflow guard shared by the layout tests: the page never scrolls
// sideways, and no element is wider inside than its own box.
import type { Page } from '@playwright/test'

/**
 * "document" if the page is wider than the window, and every element whose
 * content is wider than its box (`scrollWidth > clientWidth + 1`), which is
 * how text cut off or a box pushed out of its parent shows. Inline elements
 * are measured through the box that holds them: their own `clientWidth` is 0
 * by definition. Text meant for screen readers only (`.visually-hidden`) is
 * left out: it is clipped to a 1 px box on purpose.
 */
export function overflowProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    const root = document.documentElement
    if (root.scrollWidth > window.innerWidth) found.push(`document: ${root.scrollWidth} > ${window.innerWidth}`)
    for (const element of document.body.querySelectorAll('*')) {
      if (element.closest('.visually-hidden')) continue
      const display = getComputedStyle(element).display
      if (display === 'inline' || display === 'contents' || display === 'none') continue
      if (element.scrollWidth > element.clientWidth + 1) {
        found.push(`${element.outerHTML.slice(0, 80)}: ${element.scrollWidth} > ${element.clientWidth}`)
      }
    }
    return found
  })
}

/**
 * A style that widens every glyph, as a system font a little wider than this
 * machine's would. A layout that fits only because the font is narrow enough
 * overflows with it, so the overflow tests do not depend on the font
 * installed where they run.
 */
export const widerGlyphs = '* { letter-spacing: 0.08em !important }'

/**
 * Glyphs widened twice as much, as text drawn wider still (GitHub's Linux
 * runner draws it wider than macOS): for the tightest layouts, at 320 px
 * with the root font size doubled.
 */
export const widestGlyphs = '* { letter-spacing: 0.16em !important }'
