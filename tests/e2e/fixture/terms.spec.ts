import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'

type Bilingual = { sv: string; en: string }
const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
const term = parse(readFileSync('tests/fixtures/content/terms/sample-term.yaml', 'utf8')) as {
  term: Bilingual
  definition: Bilingual
  introducedIn: string
}

const base = '/from-screen-to-paper/'
// Fixture step `one` marks exactly one term, `sample-term`, in its body.
const visibleTerm = (page: Page) => page.locator('button.term:visible')
const explanation = (page: Page) => page.locator('[data-term-explanation="sample-term"]')
const langButton = (page: Page, lang: 'sv' | 'en') =>
  page.getByRole('button', { name: ui['lang.name']![lang], exact: true })

/** Collects the uncaught errors of the page, for a test to expect none. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

test.use({ locale: 'sv-SE' })

test.beforeEach(async ({ page }) => {
  await page.goto('./step/one/')
})

test('opens on click, not on hover, and closes on Escape with focus back on the term', async ({ page }) => {
  const errors = collectErrors(page)
  await expect(visibleTerm(page)).toHaveCount(1)
  const button = visibleTerm(page)
  await expect(button).toHaveText(term.term.sv)
  await expect(button).toHaveAttribute('aria-expanded', 'false')

  await button.hover()
  await page.waitForTimeout(300)
  await expect(explanation(page)).toBeHidden()

  await button.click()
  const panel = explanation(page)
  await expect(panel).toBeVisible()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toContainText(term.term.sv)
  await expect(panel).toContainText(term.term.en)
  await expect(panel).toContainText(term.definition.sv)
  await expect(panel.getByRole('link')).toHaveAttribute('href', `${base}step/${term.introducedIn}/`)
  await expect(panel).toContainText(ui['term.introduced-in']!.sv)

  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(button).toBeFocused()
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(errors).toEqual([])
})

test('opens by keyboard and closes with its close button', async ({ page }) => {
  const button = visibleTerm(page)
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(explanation(page)).toBeVisible()
  await explanation(page).getByRole('button', { name: ui['nav.close']!.sv }).click()
  await expect(explanation(page)).toBeHidden()
  await expect(button).toBeFocused()
})

test('a second tap on the term closes it', async ({ page }) => {
  await visibleTerm(page).click()
  await expect(explanation(page)).toBeVisible()
  await visibleTerm(page).click()
  await expect(explanation(page)).toBeHidden()
})

test('is a sheet at the bottom of a phone, and next to the term on a wider window', async ({ page }, info) => {
  await visibleTerm(page).click()
  const box = (await explanation(page).boundingBox())!
  const viewport = page.viewportSize()!
  if (info.project.name === 'phone-fixture') {
    expect(Math.abs(box.y + box.height - viewport.height)).toBeLessThanOrEqual(1)
    expect(box.x).toBeLessThanOrEqual(1)
    expect(box.width).toBeGreaterThanOrEqual(viewport.width - 1)
  } else {
    const anchor = (await visibleTerm(page).boundingBox())!
    expect(box.y + box.height < anchor.y || box.y > anchor.y + anchor.height - 1).toBe(true)
    expect(Math.abs(box.y - (anchor.y + anchor.height))).toBeLessThanOrEqual(16)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
  }
})

for (const way of ['pointer', 'keyboard'] as const) {
  test(`stays open when the language is switched by ${way}, and Escape then focuses the term in the new language`, async ({
    page,
  }) => {
    await visibleTerm(page).click()
    const panel = explanation(page)
    await expect(panel).toBeVisible()
    if (way === 'pointer') {
      await langButton(page, 'en').click()
    } else {
      await langButton(page, 'en').focus()
      await page.keyboard.press('Enter')
    }
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(panel).toBeVisible()
    await expect(panel.getByText(term.definition.en)).toBeVisible()
    await expect(panel.getByText(term.definition.sv)).toBeHidden()
    await expect(panel.getByText(ui['term.introduced-in']!.en)).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    const english = page.locator('button.term[data-l-term="en"]')
    await expect(english).toBeVisible()
    await expect(english).toBeFocused()
  })
}

test('a tap outside closes it', async ({ page, isMobile }) => {
  await visibleTerm(page).click()
  await expect(explanation(page)).toBeVisible()
  const outside = page.locator('article h1')
  if (isMobile) await outside.tap()
  else await outside.click()
  await expect(explanation(page)).toBeHidden()
})
