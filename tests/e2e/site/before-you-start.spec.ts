import { expect, test, type Page } from '@playwright/test'
import { greyProblems } from '../fixture/colours'
import { overflowProblems } from '../fixture/overflow'

const stepPath = './step/before-you-start/'
const systems = ['macos', 'windows', 'ios', 'android']
const groupTitles = ['macOS', 'Windows', 'iOS', 'Android']

/** Collects the uncaught errors of the page, for a test to expect none. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

const groups = (page: Page) => page.locator('.checklist details')
// The body is the text block directly in the step's text column, in the language shown.
const body = (page: Page) => page.locator('article .text > [data-l]:visible')

test.describe('the preliminary step in Swedish', () => {
  test.use({ locale: 'sv-SE' })

  test('shows one checklist group per system, in order, each with at least two items', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto(stepPath)
    await expect(page.locator('html')).toHaveAttribute('lang', 'sv')
    await expect(groups(page)).toHaveCount(systems.length)
    expect(await groups(page).evaluateAll((all) => all.map((d) => (d as HTMLElement).dataset.group))).toEqual(systems)

    for (const [i, title] of groupTitles.entries()) {
      const group = groups(page).nth(i)
      await expect(group.locator('summary')).toHaveText(title, { useInnerText: true })
      await expect(group.locator('li').first()).toBeHidden()
      await group.locator('summary').click()
      const items = group.locator('li:visible')
      expect(await items.count(), title).toBeGreaterThanOrEqual(2)
    }
    expect(errors).toEqual([])
  })

  test('says in the body that every print shown is a simulation', async ({ page }) => {
    await page.goto(stepPath)
    await expect(body(page)).toContainText(/varje utskrift som visas i kursen är en simulering/i)
  })

  test('has a task and no demonstration', async ({ page }) => {
    await page.goto(stepPath)
    await expect(page.locator('article .task')).toBeVisible()
    await expect(page.locator('demo-host')).toHaveCount(0)
    await expect(page.locator('article .surround, [data-stage]')).toHaveCount(0)
  })

  for (const width of [390, 1280]) {
    test(`uses only greys, none lighter than #f2f2f2, at ${width} px with every group open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(stepPath)
      await groups(page).evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
      expect(await greyProblems(page)).toEqual([])
    })
  }
})

test.describe('the preliminary step in English', () => {
  test.use({ locale: 'en-GB' })

  test('shows the same groups and the simulation statement in English', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto(`${stepPath}?lang=en`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(groups(page).locator('summary')).toHaveText(groupTitles, { useInnerText: true })
    await expect(body(page)).toContainText(/every print shown in this course is a simulation/i)
    await groups(page).first().locator('summary').click()
    expect(await groups(page).first().locator('li:visible').count()).toBeGreaterThanOrEqual(2)
    expect(errors).toEqual([])
  })
})

test.describe('the preliminary step with every group open', () => {
  test.use({ locale: 'sv-SE' })

  const sizes = [
    { width: 320, fontSize: '' },
    { width: 390, fontSize: '' },
    { width: 1280, fontSize: '' },
    { width: 1600, fontSize: '' },
    { width: 390, fontSize: '200%' },
  ]
  for (const { width, fontSize } of sizes) {
    test(`is no wider than the window, nor any element than its box, at ${width} px${fontSize ? ' with the root font size doubled' : ''}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const lang of ['sv', 'en'] as const) {
        await page.goto(`${stepPath}?lang=${lang}`)
        if (fontSize) await page.addStyleTag({ content: `html { font-size: ${fontSize} }` })
        await groups(page).evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
        expect(await overflowProblems(page), lang).toEqual([])
      }
    })
  }
})
