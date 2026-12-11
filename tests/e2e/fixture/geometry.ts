// Geometry checks shared by the layout tests of the fixture site and the real site.
import type { Page } from '@playwright/test'

/**
 * The least size a target of 44 px may be measured at. Firefox lays out in
 * sixtieths of a pixel, so a box placed between pixels can measure just under
 * 44 (on Linux it gave a 44 px link as 43.99994 px).
 */
export const minTarget = 44 - 1 / 60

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
 * of the module's title shown, so that it never starts a line by itself: both
 * its first box (the dot) and the first box of its numbers.
 */
export function positionKeepsToTitle(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    // The title in the language shown; the position is its last child.
    const title = [...document.querySelectorAll<HTMLElement>('.place [data-l]')].find((element) => element.checkVisibility())
    const position = title?.querySelector<HTMLElement>('.position')
    const text = title?.firstChild
    if (!title || !position || !text || text.nodeType !== Node.TEXT_NODE) return false
    const boxOf = (node: Node, start: number, end: number): DOMRect => {
      const range = document.createRange()
      range.setStart(node, start)
      range.setEnd(node, end)
      return range.getClientRects()[0] ?? range.getBoundingClientRect()
    }
    const length = text.textContent!.trimEnd().length
    const last = boxOf(text, length - 1, length)
    const walker = document.createTreeWalker(position, NodeFilter.SHOW_TEXT)
    let digits: DOMRect | undefined
    for (let node = walker.nextNode(); node && !digits; node = walker.nextNode()) {
      const at = (node.textContent ?? '').search(/\d/)
      if (at >= 0) digits = boxOf(node, at, at + 1)
    }
    if (!digits) return false
    // On one line when two boxes overlap vertically by more than half the smaller one.
    const sameLine = (a: DOMRect, b: DOMRect) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2
    return sameLine(last, position.getClientRects()[0]!) && sameLine(last, digits)
  })
}

/**
 * Every word of the visible texts inside the elements matching `selector`
 * that lies on more than one line: a word, or a number such as `4.1`, broken
 * inside itself. A word is measured against the content box of the matched
 * element itself, never against an inner box that may have shrunk below the
 * word; only a word wider than that whole content box, which cannot fit on a
 * line of its own there, is left out.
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
          const style = getComputedStyle(element)
          const line = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
          if (lines > 1 && width <= line) found.push(`"${match[0]}" in ${element.outerHTML.slice(0, 60)}: ${lines} lines`)
        }
      }
    }
    return found
  }, selector)
}

/**
 * On a page scrolled part-way down, moves focus with `key` (`'Tab'`, or
 * `'Alt+Tab'` in WebKit) into and through every control of each bar that is
 * sticky, and back again with Shift: the top bar from the skip link, and the
 * bottom bar (sticky below 64em on a window high enough) from the control
 * before it. A bar that is not sticky is left out. Returns every move into a bar's control that scrolled
 * the page, with where it was and where it went. A position is read once it
 * has stayed the same for a quarter of a second, since a browser may scroll a
 * moment after the key press (WebKit on Linux does).
 */
export async function barFocusScrolls(page: Page, key: 'Tab' | 'Alt+Tab'): Promise<string[]> {
  const y = await page.evaluate(() => {
    scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) / 2))
    return scrollY
  })
  if (y < 40) return [`the page scrolls only ${y} px`]
  const backToY = () => page.evaluate((y) => scrollTo(0, y), y)
  const settledY = async (): Promise<number> => {
    let last: number | undefined
    for (;;) {
      await page.waitForTimeout(250)
      const now = await page.evaluate(() => scrollY)
      if (now === last) return now
      last = now
    }
  }
  const found: string[] = []

  /** Moves into and through the controls of `bar`, focus resting just before it, then back with Shift. */
  const through = async (bar: string): Promise<void> => {
    const focused = () =>
      page.evaluate((bar) => {
        const element = document.activeElement
        return { inBar: !!element?.closest(bar), name: element?.outerHTML.slice(0, 60) ?? '' }
      }, bar)
    let last = ''
    // Tab from the page's last tab stop leaves the page: Firefox then still reports that control as focused.
    let leftPage = false
    const move = async (keys: string): Promise<boolean> => {
      await page.keyboard.press(keys)
      const now = await focused()
      if (now.name === last || now.name.startsWith('<body')) {
        leftPage = true
        return false
      }
      last = now.name
      if (now.inBar) {
        const after = await settledY()
        if (after !== y) found.push(`${keys} to ${now.name}: ${y} → ${after}`)
        await backToY()
      }
      return now.inBar
    }
    let controls = 0
    while (await move(key)) controls++
    if (controls === 0) {
      found.push(`no control of ${bar} was reached by Tab`)
      return
    }
    // Back with Shift from the first control after the bar (that Tab may have
    // scrolled the page); after the page's last tab stop, from the bar's last control.
    if (leftPage) {
      await page.evaluate((bar) => [...document.querySelectorAll<HTMLElement>(`${bar} a[href], ${bar} button`)].at(-1)!.focus({ preventScroll: true }), bar)
    }
    await backToY()
    for (let i = leftPage ? 1 : 0; i < controls; i++) {
      if (!(await move(`Shift+${key}`))) {
        found.push(`Shift+Tab left ${bar} early, to ${last}`)
        return
      }
    }
  }

  const sticky = (selector: string) =>
    page.evaluate((selector) => {
      const bar = document.querySelector<HTMLElement>(selector)
      return !!bar && getComputedStyle(bar).position === 'sticky'
    }, selector)
  // A bar that is not sticky scrolls with the page; a control in it may well scroll the page into view.
  if (await sticky('.top-bar')) {
    await page.evaluate(() => document.querySelector<HTMLElement>('.skip-link')!.focus({ preventScroll: true }))
    await through('.top-bar')
  }

  if (await sticky('.step-nav')) {
    // Rest focus on the control before the bottom bar: from its first control, one step back.
    await page.evaluate(() => document.querySelector<HTMLElement>('.step-nav a, .step-nav button')!.focus({ preventScroll: true }))
    await page.keyboard.press(`Shift+${key}`)
    await backToY()
    await through('.step-nav')
  }
  return found
}

/**
 * Tabs through every control of a step from the top of the page and returns
 * each focused control that the sticky top bar or the sticky bottom bar
 * covers: in part, or with `wholly` only when it lies wholly under a bar.
 * Controls inside the bars, and the skip link, which is drawn over the top
 * bar on purpose, are left out. The position read is the settled one.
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
    const read = () => page.evaluate((wholly) => {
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
    // A browser may scroll the focused control into view a moment after the
    // key press returns (WebKit on Linux does), so a covered control is read
    // again until it is clear; one that stays covered is still reported.
    let focused = await read()
    for (const end = Date.now() + 2000; focused?.problem && Date.now() < end; ) {
      await page.waitForTimeout(50)
      focused = await read()
    }
    if (!focused || focused.name === first) break
    first ??= focused.name
    if (focused.problem) found.push(focused.problem)
  }
  return found
}

/**
 * Tabs through every control of a page from its top with `key` and returns
 * each focused control outside the window, in part (the default) or wholly,
 * after the browser has scrolled it into view. The skip link is left out.
 */
export async function focusOutOfView(page: Page, key: 'Tab' | 'Alt+Tab', wholly = false): Promise<string[]> {
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    ;(document.activeElement as HTMLElement | null)?.blur()
  })
  const found: string[] = []
  let first: string | undefined
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press(key)
    const read = () =>
      page.evaluate((wholly) => {
        const element = document.activeElement
        if (!element || element === document.body) return null
        const name = element.outerHTML.slice(0, 70)
        if (element.matches('.skip-link')) return { name, problem: '' }
        const box = element.getBoundingClientRect()
        const inView = wholly
          ? box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth
          : box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth
        return { name, problem: inView ? '' : `${name}: ${Math.round(box.top)}–${Math.round(box.bottom)} in ${innerHeight}` }
      }, wholly)
    let focused = await read()
    for (const end = Date.now() + 2000; focused?.problem && Date.now() < end; ) {
      await page.waitForTimeout(50)
      focused = await read()
    }
    if (!focused || focused.name === first) break
    first ??= focused.name
    if (focused.problem) found.push(focused.problem)
  }
  return found
}
