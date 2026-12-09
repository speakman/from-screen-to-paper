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
