// The glossary of the fixture site, whose terms are chosen so that the Swedish
// and the English order differ, and so that å, ä and ö come after z in Swedish
// (a collation of another language would put them among a and o); one of them
// is a stub and one has an English menu label.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { belowBar, entryAtTop, expectKeptAfterSwitch, settled } from './glossary-place'
import { langButton, ui } from './start-checks'

const order = (page: Page) => page.locator('.glossary-terms > li').evaluateAll((all) => all.map((item) => item.id))
const swedish = ['sample-term', 'draft', 'zone', 'age', 'change', 'island']
const english = ['age', 'change', 'draft', 'island', 'sample-term', 'zone']

test.use({ locale: 'sv-SE' })

test('lists the terms in the Swedish order, å, ä and ö after z, and in the English order after a switch and back', async ({ page }) => {
  await page.goto('./glossary/')
  await expect.poll(() => order(page)).toEqual(swedish)
  await langButton(page, 'en').click()
  await expect.poll(() => order(page)).toEqual(english)
  await langButton(page, 'sv').click()
  await expect.poll(() => order(page)).toEqual(swedish)
})

test('opened in English, lists the terms in the English order', async ({ page }) => {
  await page.goto('./glossary/?lang=en')
  await expect.poll(() => order(page)).toEqual(english)
})

test('marks a term not written yet as the steps mark it, without a definition, and shows a menu label where the term has one', async ({ page }) => {
  await page.goto('./glossary/')
  const draft = page.locator('[id="draft"]')
  await expect(draft.locator('.stub-note')).toHaveText(ui['glossary.stub']!.sv, { useInnerText: true })
  await expect(draft.getByRole('link')).toHaveAttribute('href', '/from-screen-to-paper/step/two/')
  const zone = parse(readFileSync('tests/fixtures/content/terms/zone.yaml', 'utf8')) as { menuLabel: string }
  await expect(page.locator('[id="zone"]')).toContainText(`${ui['term.menu-label']!.sv}: ${zone.menuLabel}`, { useInnerText: true })
  await expect(page.locator('[id="zone"] .stub-note')).toHaveCount(0)
})

test.describe('a language switch keeps the reader\'s place', () => {
  test.use({ viewport: { width: 390, height: 600 } })

  test('a term addressed by its fragment stays where it was, though it moves from fifth to second', async ({ page }) => {
    await page.goto('./glossary/?lang=sv#change')
    await expect.poll(() => order(page)).toEqual(swedish)
    await settled(page)
    const below = await belowBar(page, 'change')
    await expectKeptAfterSwitch(page, ui['lang.accessible']!.en, 'en', 'change', below, () => order(page), english)
  })

  test('on a page scrolled without a fragment, the term at the top of the view stays where it was', async ({ page }) => {
    await page.goto('./glossary/?lang=sv')
    await page.evaluate(() => window.scrollTo(0, 400))
    await settled(page)
    const { id, below } = await entryAtTop(page)
    expect(english.indexOf(id), id).not.toBe(swedish.indexOf(id))
    await expectKeptAfterSwitch(page, ui['lang.accessible']!.en, 'en', id, below, () => order(page), english)
  })

  test('at the top of the page, the page stays at the top', async ({ page }) => {
    await page.goto('./glossary/?lang=sv')
    expect(await settled(page)).toBe(0)
    await langButton(page, 'en').click()
    await expect.poll(() => order(page)).toEqual(english)
    expect(await settled(page)).toBe(0)
  })
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('lists the terms in the Swedish order', async ({ page }) => {
    await page.goto('./glossary/')
    expect(await order(page)).toEqual(swedish)
  })
})
