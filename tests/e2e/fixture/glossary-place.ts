// The reader's place in the glossary, shared by the glossary specs of both
// sites: a language switch sorts the list again, and the term being read must
// stay where it was below the sticky bar, whose height may differ between the
// languages.
import { expect, type Page } from '@playwright/test'

type Lang = 'sv' | 'en'

/** The id of the first entry whose bottom lies below the sticky bar, the term being read, and its top's distance below the bar. */
export function entryAtTop(page: Page): Promise<{ id: string; below: number }> {
  return page.evaluate(() => {
    const ceiling = document.querySelector('.site-header')!.getBoundingClientRect().bottom
    const item = [...document.querySelectorAll<HTMLElement>('.glossary-terms > li')].find((entry) => entry.getBoundingClientRect().bottom > ceiling)!
    return { id: item.id, below: item.getBoundingClientRect().top - ceiling }
  })
}

/** The distance of the top of the entry with `id` below the bottom of the sticky bar; negative when the bar hides part of it. */
export function belowBar(page: Page, id: string): Promise<number> {
  return page.evaluate((id) => {
    const ceiling = document.querySelector('.site-header')!.getBoundingClientRect().bottom
    return document.getElementById(id)!.getBoundingClientRect().top - ceiling
  }, id)
}

/** Scrolls so that the entry with `id` stands 4 px below the sticky bar. */
export function scrollUnderBar(page: Page, id: string): Promise<void> {
  return page.evaluate((id) => {
    const ceiling = document.querySelector('.site-header')!.getBoundingClientRect().bottom
    window.scrollTo(0, scrollY + document.getElementById(id)!.getBoundingClientRect().top - ceiling - 4)
  }, id)
}

/**
 * Switches to `to` with the language button named `name` and expects the
 * entry `id` to come back to `below` px under the sticky bar once the list is
 * in the new order, within two pixels, and to stay there: each poll reads the
 * position twice, 100 ms apart, so that a browser's late scroll is caught.
 */
export async function expectKeptAfterSwitch(page: Page, name: string, to: Lang, id: string, below: number, order: () => Promise<string[]>, expected: string[]): Promise<void> {
  await page.getByRole('button', { name, exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', to)
  await expect.poll(order).toEqual(expected)
  await expect
    .poll(
      async () => {
        const first = await belowBar(page, id)
        await page.waitForTimeout(100)
        const second = await belowBar(page, id)
        return Math.max(Math.abs(first - below), Math.abs(second - below))
      },
      { message: `distance of ${id} below the bar after the switch to ${to}, was ${below}` },
    )
    .toBeLessThanOrEqual(2)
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
