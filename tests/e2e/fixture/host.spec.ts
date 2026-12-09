import { readdirSync, readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { greyProblems } from './colours'
import { otherLanguageTexts } from './languages'
import { pixelProblems, pngProblems } from './pixels'

type Bilingual = { sv: string; en: string }
const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
const messages = parse(readFileSync('tests/fixtures/content/steps/one.yaml', 'utf8')).demo.messages as Record<string, Bilingual>

const base = '/from-screen-to-paper/'
const step = (id: string) => `./step/${id}/`
const host = (page: Page) => page.locator('demo-host')
const controls = (page: Page) => page.locator('[data-demo-controls]')
const range = (page: Page) => controls(page).locator('input[type="range"]')
const fileName = (path: string) => path.split('/').at(-1)!

/** Collects the uncaught errors of the page, for a test to expect none. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

/** The paths of the JavaScript files the page requests. */
function collectScripts(page: Page): string[] {
  const paths: string[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (pathname.endsWith('.js')) paths.push(pathname)
  })
  return paths
}

/** Opens step `one` and waits until the probe has mounted. */
async function openProbe(page: Page): Promise<void> {
  await page.goto(step('one'))
  await expect(range(page)).toHaveCount(1)
}

/** The grey level (red channel) of a screenshot of `target` at each point, in CSS pixels from its top left. */
async function levelsAt(page: Page, target: Locator, points: { x: number; y: number }[]): Promise<number[]> {
  const png = (await target.screenshot({ scale: 'css' })).toString('base64')
  return page.evaluate(
    async ({ png, points }) => {
      const blob = await (await fetch(`data:image/png;base64,${png}`)).blob()
      const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none' })
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const context = canvas.getContext('2d')!
      context.drawImage(bitmap, 0, 0)
      return points.map(({ x, y }) => context.getImageData(Math.round(x), Math.round(y), 1, 1).data[0]!)
    },
    { png, points },
  )
}

/** Clicks the language button for `lang` from script, like an assistive technology, so that focus stays where it is. */
async function switchLanguage(page: Page, lang: 'sv' | 'en'): Promise<void> {
  await page.locator(`button[data-set-lang="${lang}"]`).evaluate((button) => (button as HTMLButtonElement).click())
  await expect(page.locator('html')).toHaveAttribute('lang', lang)
}

test.use({ locale: 'sv-SE' })

test('on step one the probe mounts its controls under the stage, every control at least 44 px high', async ({ page }) => {
  const errors = collectErrors(page)
  await openProbe(page)
  await expect(range(page)).toHaveCount(1)
  await expect(controls(page).locator('.readout')).toHaveCount(1)
  await expect(page.locator('.surround input, .surround button, .surround .readout')).toHaveCount(0)
  const all = controls(page).locator('input, button')
  expect(await all.count()).toBeGreaterThan(1)
  for (const control of await all.all()) {
    const box = await control.boundingBox()
    // Firefox lays out in sixtieths of a pixel, so a box placed between pixels can measure just under 44.
    expect(box?.height, await control.evaluate((element) => element.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44 - 1 / 60)
  }
  await expect(host(page).locator('[data-demo-failed]')).toBeHidden()

  // The controls stack one under the other with the same gap between each.
  const gaps = await controls(page).evaluate((area) => {
    const boxes = [...area.children].map((child) => child.getBoundingClientRect())
    return boxes.slice(1).map((box, i) => Math.round(box.top - boxes[i]!.bottom))
  })
  expect(gaps.length).toBeGreaterThan(1)
  expect(new Set(gaps).size, gaps.join(', ')).toBe(1)
  expect(gaps[0]).toBeGreaterThan(0)
  expect(errors).toEqual([])
})

test('step one fetches the probe chunk, and only it, from under the base path', async ({ page }) => {
  const built = readdirSync('dist-fixture/_astro').filter((name) => /^demo-probe\.[\w-]+\.js$/.test(name))
  expect(built).toHaveLength(1)
  const scripts = collectScripts(page)
  await openProbe(page)
  expect(scripts.filter((path) => fileName(path).startsWith('demo-'))).toEqual([`${base}_astro/${built[0]}`])
})

test('a step without a demonstration fetches no demonstration chunk', async ({ page }) => {
  const scripts = collectScripts(page)
  await page.goto(step('intro'))
  await page.waitForLoadState('networkidle')
  expect(scripts.length).toBeGreaterThan(0)
  expect(scripts.filter((path) => fileName(path).startsWith('demo-'))).toEqual([])
})

test('a language switch keeps the slider value and focus and relabels the readout', async ({ page }) => {
  await openProbe(page)
  const input = range(page)
  await input.focus()
  for (let i = 0; i < 5; i++) await input.press('ArrowRight')
  await expect(input).toHaveValue('0.3')
  await expect(controls(page).locator('.readout-label')).toHaveText(messages['slider']!.sv)

  expect(await otherLanguageTexts(page, messages)).toEqual([])

  await switchLanguage(page, 'en')
  await expect(controls(page).locator('.readout-label')).toHaveText(messages['slider']!.en)
  await expect(controls(page).locator('.readout output')).toHaveText(messages['value']!.en.replace('{n}', '30'))
  await expect(input).toHaveValue('0.3')
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute('aria-label', messages['slider']!.en)
  expect(await otherLanguageTexts(page, messages)).toEqual([])

  await switchLanguage(page, 'sv')
  await expect(input).toBeFocused()
  expect(await otherLanguageTexts(page, messages)).toEqual([])
})

test('the simulated view shows the simulation label and the plain view hides it', async ({ page }) => {
  await openProbe(page)
  const label = page.locator('.surround .simulation-label')
  await expect(label).toBeHidden()
  await controls(page).getByRole('radio', { name: messages['view.simulated']!.sv }).click()
  await expect(label).toBeVisible()
  await expect(label).toContainText(ui['simulation.label']!.sv)
  await controls(page).getByRole('radio', { name: messages['view.plain']!.sv }).click()
  await expect(label).toBeHidden()
})

test('using a control reveals the notice', async ({ page }) => {
  await openProbe(page)
  await expect(page.locator('.notice')).toBeHidden()
  await controls(page).locator('[data-step="up"]').click()
  await expect(page.locator('.notice')).toBeVisible()
})

for (const width of [390, 1280]) {
  test(`with the probe mounted, step one uses only greys, none lighter than #f2f2f2, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await openProbe(page)
    await controls(page).getByRole('radio', { name: messages['view.simulated']!.sv }).click()
    expect(await greyProblems(page)).toEqual([])
  })
}

test('the slider is drawn in greys no lighter than the paper and its track stands out: at rest, with keyboard focus and with the thumb mid-track', async ({
  page,
}) => {
  await openProbe(page)
  const slider = controls(page).locator('.slider')
  const sliderProblems = async () => pngProblems(page, await slider.screenshot())
  await page.mouse.move(0, 0)
  expect(await sliderProblems(), 'at rest').toEqual([])

  // The track, right of the thumb at a quarter, against the page just above it.
  const box = (await range(page).boundingBox())!
  const [track, background] = await levelsAt(page, range(page), [
    { x: box.width * 0.85, y: box.height / 2 },
    { x: box.width * 0.85, y: 2 },
  ])
  expect(Math.abs(track! - background!), `track ${track}, background ${background}`).toBeGreaterThanOrEqual(60)

  // Tab from the "−" button gives the range input keyboard focus.
  await controls(page).locator('[data-step="down"]').focus()
  await page.keyboard.press('Tab')
  await expect(range(page)).toBeFocused()
  expect(await sliderProblems(), 'with keyboard focus').toEqual([])

  // After a key press the track is filled up to the thumb and empty after it.
  await page.keyboard.press('ArrowRight')
  await expect(range(page)).toHaveValue('0.26')
  const thumb = 36
  const thumbLeft = 0.26 * (box.width - thumb)
  const [filled, empty] = await levelsAt(page, range(page), [
    { x: thumbLeft / 2, y: box.height / 2 },
    { x: (thumbLeft + thumb + box.width) / 2, y: box.height / 2 },
  ])
  expect([filled, empty], 'left and right of the thumb').toEqual([0x1a, 0x77])

  await range(page).click({ position: { x: box.width / 2, y: box.height / 2 } })
  const value = Number(await range(page).inputValue())
  expect(value).toBeGreaterThan(0.4)
  expect(value).toBeLessThan(0.6)
  expect(await sliderProblems(), 'with the thumb mid-track').toEqual([])
})

for (const width of [390, 1280]) {
  test(`step one paints only greys no lighter than the paper outside the stage, at ${width} px`, async ({ page }, testInfo) => {
    // Chromium is launched with grey text antialiasing; other engines may fringe glyph edges with colour.
    test.skip(testInfo.project.name !== 'chromium-fixture', 'runs in Chromium only')
    await page.setViewportSize({ width, height: 800 })
    await openProbe(page)
    await page.mouse.move(0, 0)
    expect(await pixelProblems(page, [page.locator('.surround')]), 'at the top').toEqual([])
    await controls(page).locator('.readout').scrollIntoViewIfNeeded()
    expect(await pixelProblems(page, [page.locator('.surround')]), 'at the controls').toEqual([])
  })
}
