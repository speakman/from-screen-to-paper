// Geometry checks shared by the layout tests of the fixture site and the real site.
import type { Page } from '@playwright/test'

/**
 * What keeps the demonstration's range input from being seen and used without
 * scrolling: any part of it outside the window, or another element on top of
 * its centre. Empty when it lies wholly in view and uncovered.
 */
export function sliderHidden(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>('[data-demo-controls] input[type="range"]')
    if (!input) return ['no range input']
    const box = input.getBoundingClientRect()
    const found: string[] = []
    if (box.top < 0 || box.left < 0 || box.bottom > innerHeight || box.right > innerWidth) {
      found.push(`outside the window: ${box.left}, ${box.top} – ${box.right}, ${box.bottom} in ${innerWidth} × ${innerHeight}`)
    }
    const atCentre = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    if (atCentre !== input) found.push(`covered by ${atCentre?.outerHTML.slice(0, 60)}`)
    return found
  })
}

/**
 * Whether the place's position (`· 2/5`) is on the same line as the last word
 * of the module's title shown, so that it never starts a line by itself.
 */
export function positionKeepsToTitle(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    // The title in the language shown; the position is its last child.
    const title = [...document.querySelectorAll<HTMLElement>('.place [data-l]')].find((element) => element.checkVisibility())
    const position = title?.querySelector<HTMLElement>('.position')
    const text = title?.firstChild
    if (!title || !position || !text || text.nodeType !== Node.TEXT_NODE) return false
    const range = document.createRange()
    const length = text.textContent!.trimEnd().length
    range.setStart(text, length - 1)
    range.setEnd(text, length)
    const last = range.getBoundingClientRect()
    const first = position.getClientRects()[0]!
    // On one line when the two boxes overlap vertically by more than half the smaller one.
    const overlap = Math.min(last.bottom, first.bottom) - Math.max(last.top, first.top)
    return overlap > Math.min(last.height, first.height) / 2
  })
}

/**
 * Every word of the visible texts inside the elements matching `selector`
 * that lies on more than one line: a word, or a number such as `4.1`, broken
 * inside itself. A word wider than the line it is set in (the content box of
 * the nearest box that is not inline), which cannot fit on a line of its own,
 * is left out.
 */
export function splitWords(page: Page, selector: string): Promise<string[]> {
  return page.evaluate((selector) => {
    const found: string[] = []
    for (const element of document.querySelectorAll<HTMLElement>(selector)) {
      if (!element.checkVisibility()) continue
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement?.checkVisibility()) continue
        for (const match of (node.textContent ?? '').matchAll(/\S+/g)) {
          const range = document.createRange()
          range.setStart(node, match.index)
          range.setEnd(node, match.index + match[0].length)
          const rects = [...range.getClientRects()].filter((rect) => rect.width > 0)
          const lines = new Set(rects.map((rect) => Math.round(rect.top))).size
          const width = rects.reduce((sum, rect) => sum + rect.width, 0)
          let box = node.parentElement!
          while (box !== element && getComputedStyle(box).display === 'inline') box = box.parentElement!
          const style = getComputedStyle(box)
          const line = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
          if (lines > 1 && width <= line) found.push(`"${match[0]}" in ${element.outerHTML.slice(0, 60)}: ${lines} lines`)
        }
      }
    }
    return found
  }, selector)
}

/**
 * Tabs through every control of a step from the top of the page and returns
 * each focused control that the sticky top bar or the sticky bottom bar
 * covers: in part, or with `wholly` only when it lies wholly under a bar.
 * Controls inside the bars, and the skip link, which is drawn over the top
 * bar on purpose, are left out.
 */
export async function focusUnderBars(page: Page, key: 'Tab' | 'Alt+Tab', wholly = false): Promise<string[]> {
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    ;(document.activeElement as HTMLElement | null)?.blur()
  })
  const found: string[] = []
  let first: string | undefined
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press(key)
    const focused = await page.evaluate((wholly) => {
      const element = document.activeElement
      if (!element || element === document.body) return null
      const name = element.outerHTML.slice(0, 70)
      const bars = [...document.querySelectorAll<HTMLElement>('.top-bar, .step-nav')].filter(
        (bar) => getComputedStyle(bar).position === 'sticky' && !bar.contains(element),
      )
      if (element.matches('.skip-link')) return { name, problem: '' }
      const box = element.getBoundingClientRect()
      for (const bar of bars) {
        const edge = bar.getBoundingClientRect()
        const covered = wholly
          ? box.top >= edge.top && box.bottom <= edge.bottom
          : box.top < edge.bottom && box.bottom > edge.top
        if (covered) return { name, problem: `${name}: ${Math.round(box.top)}–${Math.round(box.bottom)} under ${bar.className.split(' ')[0]} ${Math.round(edge.top)}–${Math.round(edge.bottom)}` }
      }
      return { name, problem: '' }
    }, wholly)
    if (!focused || focused.name === first) break
    first ??= focused.name
    if (focused.problem) found.push(focused.problem)
  }
  return found
}
