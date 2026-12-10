// The reader's place in the glossary, shared by the glossary specs of both
// sites: a language switch sorts the list again, and the term being read must
// stay where it was on the screen.
import { expect, type Page } from '@playwright/test'

type Lang = 'sv' | 'en'

/** The id and top of the first entry whose bottom lies below the sticky bar: the term being read. */
export function entryAtTop(page: Page): Promise<{ id: string; top: number }> {
  return page.evaluate(() => {
    const ceiling = document.querySelector('.site-header')!.getBoundingClientRect().bottom
    const item = [...document.querySelectorAll<HTMLElement>('.glossary-terms > li')].find((entry) => entry.getBoundingClientRect().bottom > ceiling)!
    return { id: item.id, top: item.getBoundingClientRect().top }
  })
}

/** The top of the entry with `id`, relative to the window. */
export function topOf(page: Page, id: string): Promise<number> {
  return page.locator(`[id="${id}"]`).evaluate((element) => element.getBoundingClientRect().top)
}

/**
 * Switches to `to` with the language button named `name` and expects the
 * entry `id` to come back to `top` once the list is in the new order, within
 * two pixels. The position is polled: a browser may scroll a moment late.
 */
export async function expectKeptAfterSwitch(page: Page, name: string, to: Lang, id: string, top: number, order: () => Promise<string[]>, expected: string[]): Promise<void> {
  await page.getByRole('button', { name, exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', to)
  await expect.poll(order).toEqual(expected)
  await expect.poll(async () => Math.abs((await topOf(page, id)) - top), { message: `top of ${id}, was ${top}` }).toBeLessThanOrEqual(2)
}

/** Waits until the window has stopped scrolling: the same scroll position twice, 100 ms apart. */
export async function settled(page: Page): Promise<number> {
  let last = -1
  await expect
    .poll(async () => {
      const now = await page.evaluate(() => scrollY)
      const same = now === last
      last = now
      return same
    }, { intervals: [100] })
    .toBe(true)
  return last
}
