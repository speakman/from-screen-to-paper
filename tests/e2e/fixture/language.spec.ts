import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { STORAGE_KEY } from '../../../src/lib/store'
import { minTarget } from './geometry'

const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, { sv: string; en: string }>
const title = ui['site.name']!
const name = ui['lang.accessible']!

const html = (page: Page) => page.locator('html')
const button = (page: Page, lang: 'sv' | 'en') => page.getByRole('button', { name: name[lang], exact: true })

/** Collects the uncaught errors of the page, for a test to expect none. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

/** Marks the current document; the mark is gone after any navigation or reload. */
async function mark(page: Page) {
  await page.evaluate(() => {
    ;(window as unknown as { marked: boolean }).marked = true
  })
}
const isMarked = (page: Page) => page.evaluate(() => (window as unknown as { marked?: boolean }).marked === true)

test.describe('a Swedish browser', () => {
  test.use({ locale: 'sv-SE' })

  test('opens in Swedish', async ({ page }) => {
    await page.goto('./')
    await expect(html(page)).toHaveAttribute('lang', 'sv')
    expect(await page.title()).toBe(title.sv)
  })

  test('opens in English with ?lang=en and shows no Swedish text', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('./?lang=en')
    await expect(html(page)).toHaveAttribute('lang', 'en')
    const swedish = page.locator('[data-l="sv"]')
    expect(await swedish.count()).toBeGreaterThan(0)
    for (const element of await swedish.all()) await expect(element).toBeHidden()
    await expect(page.locator('[data-l="en"]').first()).toBeVisible()
    expect(await page.title()).toBe(title.en)
    await expect(page.getByRole('group')).toHaveAttribute('aria-label', ui['lang.label']!.en)
    expect(errors).toEqual([])
  })

  test('lets ?lang= win over a stored choice', async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ lang: 'sv', visited: [] })), STORAGE_KEY)
    await page.goto('./?lang=en')
    await expect(html(page)).toHaveAttribute('lang', 'en')
  })

  test('does not store the language of a ?lang= link', async ({ page }) => {
    await page.goto('./?lang=en')
    await expect(html(page)).toHaveAttribute('lang', 'en')
    const stored = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)
    expect(stored === null ? undefined : JSON.parse(stored).lang).toBeUndefined()
    await page.goto('./')
    await expect(html(page)).toHaveAttribute('lang', 'sv')
  })

  test('treats an unknown ?lang= like no parameter', async ({ page }) => {
    await page.goto('./?lang=xx')
    await expect(html(page)).toHaveAttribute('lang', 'sv')
  })
})

test.describe('an English browser', () => {
  test.use({ locale: 'en-GB' })

  test('opens in English, and ?lang=xx does the same', async ({ page }) => {
    await page.goto('./')
    await expect(html(page)).toHaveAttribute('lang', 'en')
    await page.goto('./?lang=xx')
    await expect(html(page)).toHaveAttribute('lang', 'en')
  })

  test('opens in Swedish when any of the browser languages is Swedish', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'languages', { get: () => ['en-GB', 'sv-SE'] })
    })
    await page.goto('./')
    await expect(html(page)).toHaveAttribute('lang', 'sv')
  })

  test('opens in Swedish with ?lang=sv', async ({ page }) => {
    await page.goto('./?lang=sv')
    await expect(html(page)).toHaveAttribute('lang', 'sv')
    expect(await page.title()).toBe(title.sv)
  })
})

test.describe('the switch', () => {
  test.use({ locale: 'sv-SE' })

  test('changes the language without a navigation, and the choice survives a reload', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('./')
    const url = page.url()
    await mark(page)

    await button(page, 'en').click()
    await expect(html(page)).toHaveAttribute('lang', 'en')
    expect(await page.title()).toBe(title.en)
    expect(await isMarked(page)).toBe(true)
    expect(page.url()).toBe(url)

    await page.reload()
    await expect(html(page)).toHaveAttribute('lang', 'en')
    expect(errors).toEqual([])
  })

  test('rewrites ?lang= so that a reload keeps the new language', async ({ page }) => {
    await page.goto('./?lang=en#top')
    await button(page, 'sv').click()
    await expect(html(page)).toHaveAttribute('lang', 'sv')
    expect(new URL(page.url()).search).toBe('?lang=sv')
    expect(new URL(page.url()).hash).toBe('#top')

    await page.reload()
    await expect(html(page)).toHaveAttribute('lang', 'sv')
  })

  test('tells assistive technology which language is shown', async ({ page }) => {
    await page.goto('./')
    await expect(button(page, 'sv')).toHaveAttribute('aria-pressed', 'true')
    await expect(button(page, 'en')).toHaveAttribute('aria-pressed', 'false')
    await button(page, 'en').click()
    await expect(button(page, 'sv')).toHaveAttribute('aria-pressed', 'false')
    await expect(button(page, 'en')).toHaveAttribute('aria-pressed', 'true')
  })

  test('works by keyboard', async ({ page }) => {
    await page.goto('./')
    await button(page, 'en').focus()
    await page.keyboard.press('Enter')
    await expect(html(page)).toHaveAttribute('lang', 'en')
    await button(page, 'sv').focus()
    await page.keyboard.press('Space')
    await expect(html(page)).toHaveAttribute('lang', 'sv')
  })

  test('has targets of at least 44 px', async ({ page }) => {
    await page.goto('./')
    for (const lang of ['sv', 'en'] as const) {
      const box = await button(page, lang).boundingBox()
      expect(box?.width).toBeGreaterThanOrEqual(minTarget)
      expect(box?.height).toBeGreaterThanOrEqual(minTarget)
    }
  })

  test('keeps working for the page when storage refuses to save', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('Storage is blocked', 'SecurityError')
      }
    })
    const errors = collectErrors(page)
    await page.goto('./')
    await button(page, 'en').click()
    await expect(html(page)).toHaveAttribute('lang', 'en')
    await button(page, 'sv').click()
    await expect(html(page)).toHaveAttribute('lang', 'sv')
    await button(page, 'en').click()
    await expect(html(page)).toHaveAttribute('lang', 'en')
    expect(errors).toEqual([])
  })
})

test.describe('an English browser with unusable storage', () => {
  test.use({ locale: 'en-GB' })

  test('opens in the browser language and switches when storage cannot even be reached', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage is blocked', 'SecurityError')
        },
      })
    })
    const errors = collectErrors(page)
    await page.goto('./')
    await expect(html(page)).toHaveAttribute('lang', 'en')
    await button(page, 'sv').click()
    await expect(html(page)).toHaveAttribute('lang', 'sv')
    expect(errors).toEqual([])
  })

  test('opens in the browser language and switches when the stored state is malformed', async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, '{not json'), STORAGE_KEY)
    const errors = collectErrors(page)
    await page.goto('./')
    await expect(html(page)).toHaveAttribute('lang', 'en')
    await button(page, 'sv').click()
    await expect(html(page)).toHaveAttribute('lang', 'sv')
    expect(errors).toEqual([])
  })
})
