import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { greyProblems } from './colours'

type Bilingual = { sv: string; en: string }
const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
const messages = parse(readFileSync('tests/fixtures/content/steps/one.yaml', 'utf8')).demo.messages as Record<string, Bilingual>

const base = '/from-screen-to-paper/'
const step = (id: string) => `./step/${id}/`
const host = (page: Page) => page.locator('demo-host')
const range = (page: Page) => host(page).locator('input[type="range"]')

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

/** The pixels of a screenshot of `target` whose red, green and blue differ by more than 2. */
async function chromaticPixels(page: Page, target: Locator): Promise<string[]> {
  const png = (await target.screenshot()).toString('base64')
  return page.evaluate(async (png) => {
    const blob = await (await fetch(`data:image/png;base64,${png}`)).blob()
    const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none' })
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')!
    context.drawImage(bitmap, 0, 0)
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height)
    const found: string[] = []
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
      if (Math.max(r, g, b) - Math.min(r, g, b) > 2) {
        const pixel = i / 4
        found.push(`(${pixel % bitmap.width}, ${Math.floor(pixel / bitmap.width)}): rgb(${r}, ${g}, ${b})`)
      }
    }
    return found
  }, png)
}

test.use({ locale: 'sv-SE' })

test('on step one the probe mounts with one slider and one readout, every control at least 44 px high', async ({ page }) => {
  const errors = collectErrors(page)
  await openProbe(page)
  await expect(range(page)).toHaveCount(1)
  await expect(host(page).locator('.readout')).toHaveCount(1)
  const controls = host(page).locator('input, button')
  expect(await controls.count()).toBeGreaterThan(1)
  for (const control of await controls.all()) {
    const box = await control.boundingBox()
    // Firefox lays out in sixtieths of a pixel, so a box placed between pixels can measure just under 44.
    expect(box?.height, await control.evaluate((element) => element.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44 - 1 / 60)
  }
  await expect(host(page).locator('[data-demo-failed]')).toBeHidden()
  expect(errors).toEqual([])
})

test('the probe is one file of its own, fetched from under the base path', async ({ page }) => {
  const scripts = collectScripts(page)
  await openProbe(page)
  const probe = scripts.filter((path) => path.split('/').at(-1)!.includes('probe'))
  expect(probe).toHaveLength(1)
  expect(probe[0]!.startsWith(`${base}`)).toBe(true)
})

test('a step without a demonstration requests no probe file', async ({ page }) => {
  const scripts = collectScripts(page)
  await page.goto(step('intro'))
  await page.waitForLoadState('networkidle')
  expect(scripts.length).toBeGreaterThan(0)
  expect(scripts.filter((path) => path.split('/').at(-1)!.includes('probe'))).toEqual([])
})

test('a language switch keeps the slider value and focus and relabels the readout', async ({ page }) => {
  await openProbe(page)
  const input = range(page)
  await input.focus()
  for (let i = 0; i < 5; i++) await input.press('ArrowRight')
  await expect(input).toHaveValue('0.3')
  await expect(host(page).locator('.readout-label')).toHaveText(messages['slider']!.sv)

  // A click from script, like an assistive technology's, switches the language without moving focus.
  await page.locator('button[data-set-lang="en"]').evaluate((button) => (button as HTMLButtonElement).click())
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(host(page).locator('.readout-label')).toHaveText(messages['slider']!.en)
  await expect(host(page).locator('.readout output')).toHaveText(messages['value']!.en.replace('{n}', '30'))
  await expect(input).toHaveValue('0.3')
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute('aria-label', messages['slider']!.en)
})

test('the simulated view shows the simulation label and the plain view hides it', async ({ page }) => {
  await openProbe(page)
  const label = page.locator('.surround .simulation-label')
  await expect(label).toBeHidden()
  await host(page).getByRole('radio', { name: messages['view.simulated']!.sv }).click()
  await expect(label).toBeVisible()
  await expect(label).toContainText(ui['simulation.label']!.sv)
  await host(page).getByRole('radio', { name: messages['view.plain']!.sv }).click()
  await expect(label).toBeHidden()
})

test('using a control reveals the notice', async ({ page }) => {
  await openProbe(page)
  await expect(page.locator('.notice')).toBeHidden()
  await host(page).locator('[data-step="up"]').click()
  await expect(page.locator('.notice')).toBeVisible()
})

for (const width of [390, 1280]) {
  test(`with the probe mounted, step one uses only greys and never pure white at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await openProbe(page)
    await host(page).getByRole('radio', { name: messages['view.simulated']!.sv }).click()
    expect(await greyProblems(page)).toEqual([])
  })
}

test('the slider is drawn in greys only: at rest, with keyboard focus and with the thumb mid-track', async ({ page }) => {
  await openProbe(page)
  const slider = host(page).locator('.slider')
  await page.mouse.move(0, 0)
  expect(await chromaticPixels(page, slider), 'at rest').toEqual([])

  // Tab from the "−" button gives the range input keyboard focus.
  await host(page).locator('[data-step="down"]').focus()
  await page.keyboard.press('Tab')
  await expect(range(page)).toBeFocused()
  expect(await chromaticPixels(page, slider), 'with keyboard focus').toEqual([])

  const box = (await range(page).boundingBox())!
  await range(page).click({ position: { x: box.width / 2, y: box.height / 2 } })
  const value = Number(await range(page).inputValue())
  expect(value).toBeGreaterThan(0.4)
  expect(value).toBeLessThan(0.6)
  expect(await chromaticPixels(page, slider), 'with the thumb mid-track').toEqual([])
})
