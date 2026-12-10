// The checks of the start page that hold on both sites: colours, widths, the
// order of the contents on a phone, the sizes of targets, the sticky language
// switch, both languages, the page without JavaScript and the
// work-in-progress note. Each site's spec calls `startPageChecks()` once.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { greyProblems } from './colours'
import { splitWords } from './geometry'
import { untaggedTexts } from './languages'
import { overflowProblems, widerGlyphs } from './overflow'
import { pixelProblems } from './pixels'

type Bilingual = { sv: string; en: string }
type Lang = 'sv' | 'en'
export const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>

export const langButton = (page: Page, lang: Lang) => page.getByRole('button', { name: ui['lang.name']![lang], exact: true })
export const courseDoor = (page: Page) => page.locator('.door-course')
export const continueLink = (page: Page) => page.locator('a[data-continue]')
export const heroPhoto = (page: Page) => page.locator('.hero img')

/** The visible text of `key` in `lang`, exactly as `ui.yaml` has it. */
export const shown = (page: Page, key: string, lang: Lang) => page.getByText(ui[key]![lang], { exact: true })

/** Every visible link and button smaller than 44 × 44 px. */
export async function smallTargets(page: Page): Promise<string[]> {
  const found: string[] = []
  for (const target of await page.locator('a:visible, button:visible').all()) {
    const size = await target.boundingBox()
    // A box 44 px high can be reported a few hundred-thousandths short (Firefox on Linux gave 43.99994).
    if (size && (size.width < 43.99 || size.height < 43.99)) {
      found.push(`${(await target.evaluate((element) => element.outerHTML)).slice(0, 80)}: ${size.width} × ${size.height}`)
    }
  }
  return found
}

export function startPageChecks(): void {
  test.describe('the start page on either site', () => {
    test.use({ locale: 'sv-SE' })

    for (const width of [320, 390, 1280]) {
      test(`uses only greys, none lighter than #f2f2f2, at ${width} px`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto('./')
        expect(await greyProblems(page)).toEqual([])
        if (!testInfo.project.name.startsWith('chromium')) return
        // Each window's height of the page in turn, the photograph left out.
        const height = await page.evaluate(() => document.documentElement.scrollHeight)
        for (let y = 0; y < height; y += 800) {
          await page.evaluate((top) => window.scrollTo(0, top), y)
          await page.mouse.move(0, 0)
          expect(await pixelProblems(page, [heroPhoto(page)]), `at ${y}`).toEqual([])
        }
      })
    }

    // Phones, the band between phone and desktop, desktops, and doubled text where columns are tightest.
    const sizes = [
      { width: 320, fontSize: '' },
      { width: 390, fontSize: '' },
      { width: 600, fontSize: '' },
      { width: 768, fontSize: '' },
      { width: 900, fontSize: '' },
      { width: 1000, fontSize: '' },
      { width: 1100, fontSize: '' },
      { width: 1280, fontSize: '' },
      { width: 1600, fontSize: '' },
      { width: 320, fontSize: '200%' },
      { width: 390, fontSize: '200%' },
      { width: 900, fontSize: '200%' },
      { width: 1000, fontSize: '200%' },
    ]
    for (const { width, fontSize } of sizes) {
      test(`fits the window at ${width} px${fontSize ? ' with the root font size doubled' : ''}: no element wider than its box, no word broken, every target 44 px, with a continue link shown`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto('./')
        await page.goto((await courseDoor(page).getAttribute('href'))!)
        for (const lang of ['sv', 'en'] as const) {
          await page.goto(`./?lang=${lang}`)
          if (fontSize) await page.addStyleTag({ content: `html { font-size: ${fontSize} }` })
          await expect(continueLink(page)).toBeVisible()
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), lang).toBe(true)
          expect(await overflowProblems(page), lang).toEqual([])
          expect(await splitWords(page, '.module-steps a, .chip, .module h4, .part-head h3'), lang).toEqual([])
          expect(await smallTargets(page), lang).toEqual([])
        }
      })
    }

    for (const { width, fontSize } of sizes.filter((size) => size.fontSize)) {
      test(`fits the window at ${width} px with the root font size doubled and every glyph widened: no element wider than its box`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto('./')
        await page.goto((await courseDoor(page).getAttribute('href'))!)
        for (const lang of ['sv', 'en'] as const) {
          await page.goto(`./?lang=${lang}`)
          await page.addStyleTag({ content: `html { font-size: ${fontSize} } ${widerGlyphs}` })
          await expect(continueLink(page)).toBeVisible()
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), lang).toBe(true)
          expect(await overflowProblems(page), lang).toEqual([])
        }
      })
    }

    // The measure of the hero's texts: each as wide as its own cap at most, in the units of its own font.
    const caps = [
      { selector: '.hero-text .promise', cap: '30ch' },
      { selector: '.hero-text .audience', cap: '42ch' },
      { selector: '.hero-text .continue', cap: '26rem' },
    ]
    for (const width of [1000, 1280]) {
      test(`keeps the promise within 30ch, the audience within 42ch and the continue link within 26rem at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto('./')
        await page.goto((await courseDoor(page).getAttribute('href'))!)
        for (const lang of ['sv', 'en'] as const) {
          await page.goto(`./?lang=${lang}`)
          await expect(continueLink(page)).toBeVisible()
          for (const { selector, cap } of caps) {
            const { box, limit } = await page.locator(selector).evaluate((element, cap) => {
              const ruler = document.createElement('div')
              ruler.style.cssText = `position: absolute; visibility: hidden; width: ${cap}; height: 0`
              element.append(ruler)
              const limit = ruler.getBoundingClientRect().width
              ruler.remove()
              return { box: element.getBoundingClientRect().width, limit }
            }, cap)
            expect(box, `${selector} in ${lang}`).toBeLessThanOrEqual(limit + 0.5)
          }
        }
      })
    }

    for (const width of [320, 390]) {
      test(`lists the modules of a part one under the other at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto('./')
        const parts = page.locator('.contents .part')
        expect(await parts.count()).toBeGreaterThan(0)
        for (const part of await parts.all()) {
          const rows = await part.locator('.modules > li').all()
          for (let i = 1; i < rows.length; i++) {
            const above = (await rows[i - 1]!.boundingBox())!
            const row = (await rows[i]!.boundingBox())!
            expect(row.y, `row ${i + 1}`).toBeGreaterThanOrEqual(above.y + above.height)
          }
        }
      })
    }

    test('draws every chevron half as wide and high as its text, the size the disc offset is tuned for', async ({ page }) => {
      await page.goto('./')
      const sizes = await page.locator('.chevron').evaluateAll((chevrons) =>
        chevrons.map((chevron) => {
          const style = getComputedStyle(chevron)
          return { width: parseFloat(style.width), height: parseFloat(style.height), em: parseFloat(style.fontSize) }
        }),
      )
      expect(sizes.length).toBeGreaterThan(0)
      for (const { width, height, em } of sizes) {
        expect(width).toBeCloseTo(em / 2, 1)
        expect(height).toBeCloseTo(em / 2, 1)
      }
    })

    test('keeps both language buttons in the window after scrolling to the footer', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 700 })
      await page.goto('./')
      await page.locator('.site-foot').scrollIntoViewIfNeeded()
      await expect.poll(() => page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight)).toBe(true)
      for (const lang of ['sv', 'en'] as const) {
        const button = (await langButton(page, lang).boundingBox())!
        expect(button.y, lang).toBeGreaterThanOrEqual(0)
        expect(button.y + button.height, lang).toBeLessThanOrEqual(700)
      }
      await expect(page.locator('.lang-switch')).toHaveCount(1)
    })

    test('switches to English and back, every text from content', async ({ page }) => {
      await page.goto('./')
      expect(await untaggedTexts(page), 'in Swedish').toEqual([])
      await langButton(page, 'en').click()
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      for (const element of await page.locator('[data-l="sv"]').all()) await expect(element).toBeHidden()
      for (const key of ['start.kicker', 'start.promise', 'start.how.title']) await expect(shown(page, key, 'en'), key).toBeVisible()
      expect(await untaggedTexts(page), 'in English').toEqual([])
      await langButton(page, 'sv').click()
      await expect(page.locator('html')).toHaveAttribute('lang', 'sv')
      for (const key of ['start.kicker', 'start.promise', 'start.how.title']) await expect(shown(page, key, 'sv'), key).toBeVisible()
    })

    test('shows the work-in-progress note exactly once', async ({ page }) => {
      await page.goto('./')
      const note = page.getByText(ui['work-in-progress.note']!.sv)
      await expect(note).toHaveCount(1)
      await expect(note).toBeVisible()
    })
  })

  test.describe('the start page without JavaScript', () => {
    test.use({ locale: 'sv-SE', javaScriptEnabled: false })

    test('is readable in Swedish, the course door leads to the first step, and there is no continue link', async ({ page }) => {
      await page.goto('./')
      for (const key of ['start.kicker', 'start.promise', 'start.audience', 'start.learn']) await expect(shown(page, key, 'sv'), key).toBeVisible()
      const first = await courseDoor(page).getAttribute('href')
      expect(first).toMatch(/\/step\/[^/]+\/$/)
      expect((await page.request.get(first!)).status()).toBe(200)
      await expect(continueLink(page)).toBeHidden()
    })
  })
}
