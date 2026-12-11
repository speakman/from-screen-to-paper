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
  page.getByRole('button', { name: ui['lang.accessible']![lang], exact: true })

/** Collects the uncaught errors of the page, for a test to expect none. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

/** The bottom of the part of the window that the sticky bars leave free: the bottom bar's top while it is sticky, else the window's height. */
function freeBottom(page: Page): Promise<number> {
  return page.evaluate(() => {
    const bar = document.querySelector<HTMLElement>('.step-nav')
    return bar && getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect().top : innerHeight
  })
}

test.use({ locale: 'sv-SE' })

test.describe('on a step with one term', () => {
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
      const below = box.y > anchor.y + anchor.height - 1
      expect(box.y + box.height < anchor.y || below).toBe(true)
      // Below the term, or above it where the window has no room below.
      const gap = below ? box.y - (anchor.y + anchor.height) : anchor.y - (box.y + box.height)
      expect(gap).toBeLessThanOrEqual(16)
      if (!below) {
        // Above only where it would not have fitted below, with the script's 8 px gap, in the part of the window the bottom bar leaves free.
        expect(anchor.y + anchor.height + 8 + box.height).toBeGreaterThan(await freeBottom(page))
      }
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

  test('never starts under the top bar, even where it would fit above the term by the window alone', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('phone'), 'a sheet at the bottom of a phone')
    await page.setViewportSize({ width: 1280, height: 720 })
    // A tall explanation, and the term 420 px down the window: above it there are 412 px to the window's
    // top but fewer to the top bar's foot, and below it there is no room.
    await page.addStyleTag({ content: '[data-term-explanation] { min-height: 400px } article .text { padding-top: 1200px }' })
    await visibleTerm(page).evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + scrollY - 420))
    const anchor = (await visibleTerm(page).boundingBox())!
    expect(anchor.y).toBeCloseTo(420, 0)
    await visibleTerm(page).click()
    await expect(explanation(page)).toBeVisible()
    const box = (await explanation(page).boundingBox())!
    const bar = (await page.locator('.top-bar').boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(bar.y + bar.height)
  })

  test('opens below the term where there is room both below and above it', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('phone'), 'a sheet at the bottom of a phone')
    await page.setViewportSize({ width: 1280, height: 720 })
    // A 150 px explanation, and the term 300 px down the window: more than 150 px between the top bar's
    // foot and the term, and far more below it.
    await page.addStyleTag({ content: '[data-term-explanation] { height: 150px } article .text { padding-top: 1200px }' })
    await visibleTerm(page).evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + scrollY - 300))
    const anchor = (await visibleTerm(page).boundingBox())!
    expect(anchor.y).toBeCloseTo(300, 0)
    const bar = (await page.locator('.top-bar').boundingBox())!
    expect(anchor.y - 8 - 150).toBeGreaterThanOrEqual(bar.y + bar.height)
    await visibleTerm(page).click()
    await expect(explanation(page)).toBeVisible()
    const box = (await explanation(page).boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(anchor.y + anchor.height)
    expect(box.y + box.height).toBeLessThanOrEqual(await freeBottom(page))
  })

  test('fitting neither below nor above between the bars, stands on the side with more room, inside the bars', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('phone'), 'a sheet at the bottom of a phone')
    await page.setViewportSize({ width: 1000, height: 600 })
    // A 300 px explanation, and the term 300 px down the window: fewer than 300 px between the term and
    // either bar.
    await page.addStyleTag({ content: '[data-term-explanation] { height: 300px } article .text { padding-top: 1200px }' })
    await visibleTerm(page).evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + scrollY - 300))
    const anchor = (await visibleTerm(page).boundingBox())!
    const bar = (await page.locator('.top-bar').boundingBox())!
    const ceiling = bar.y + bar.height
    const floor = await freeBottom(page)
    const roomAbove = anchor.y - 8 - ceiling
    const roomBelow = floor - (anchor.y + anchor.height) - 8
    expect(Math.max(roomAbove, roomBelow)).toBeLessThan(300)
    await visibleTerm(page).click()
    await expect(explanation(page)).toBeVisible()
    const box = (await explanation(page).boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(ceiling)
    expect(box.y + box.height).toBeLessThanOrEqual(floor)
    if (roomAbove > roomBelow) expect(box.y + box.height).toBeLessThanOrEqual(anchor.y)
    else expect(box.y).toBeGreaterThanOrEqual(anchor.y + anchor.height)
  })

  test('a tap outside closes it', async ({ page, isMobile }) => {
    await visibleTerm(page).click()
    await expect(explanation(page)).toBeVisible()
    const outside = page.locator('article h1')
    if (isMobile) await outside.tap()
    else await outside.click()
    await expect(explanation(page)).toBeHidden()
  })

  test('a tap just above the word, within the line, opens it', async ({ page, isMobile }) => {
    const box = (await visibleTerm(page).boundingBox())!
    const point = { x: box.x + box.width / 2, y: box.y - 3 }
    if (isMobile) await page.touchscreen.tap(point.x, point.y)
    else await page.mouse.click(point.x, point.y)
    await expect(explanation(page)).toBeVisible()
  })
})

test.describe('on a step that marks the term twice', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./step/three/')
  })

  const occurrences = (page: Page, lang: 'sv' | 'en') => page.locator(`button.term[data-l-term="${lang}"]`)

  test('keeps its place at the second occurrence when the language changes', async ({ page, isMobile }) => {
    await expect(visibleTerm(page)).toHaveCount(2)
    await occurrences(page, 'sv').nth(1).click()
    await expect(explanation(page)).toBeVisible()
    await langButton(page, 'en').click()
    await expect(explanation(page)).toBeVisible()
    const second = occurrences(page, 'en').nth(1)
    if (!isMobile) {
      const box = (await explanation(page).boundingBox())!
      const anchor = (await second.boundingBox())!
      expect(Math.abs(box.x - anchor.x)).toBeLessThanOrEqual(1)
    }
    await page.keyboard.press('Escape')
    await expect(explanation(page)).toBeHidden()
    await expect(second).toBeFocused()
  })

  test('a tap on another occurrence moves it there instead of closing it', async ({ page, isMobile }) => {
    const [first, second] = [occurrences(page, 'sv').nth(0), occurrences(page, 'sv').nth(1)]
    await first.click()
    await expect(explanation(page)).toBeVisible()
    if (isMobile) await second.tap()
    else await second.click()
    await expect(explanation(page)).toBeVisible()
    if (!isMobile) {
      const box = (await explanation(page).boundingBox())!
      const anchor = (await second.boundingBox())!
      expect(Math.abs(box.x - anchor.x)).toBeLessThanOrEqual(1)
    }
    await page.keyboard.press('Escape')
    await expect(second).toBeFocused()
  })
})
