// The room-light step on the real site: its two pictures, their labels, the
// slider with its stops, the notes, the simulation label and both languages.
// Its pixels are asserted on the fixture site's test blocks.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { STORAGE_KEY } from '../../../src/lib/store'
import { greyProblems } from '../fixture/colours'
import { focusUnderBars, minTarget, sliderHidden, splitWords } from '../fixture/geometry'
import { demoTexts, otherLanguageTexts } from '../fixture/languages'
import { countLiveTexts } from '../fixture/live'
import { overflowProblems, widerGlyphs } from '../fixture/overflow'
import { pixelProblems } from '../fixture/pixels'

type Bilingual = { sv: string; en: string }
type Lang = 'sv' | 'en'
const messages = demoTexts('src/content/steps/room-light.yaml')
const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
const paperTestTitle = (parse(readFileSync('src/content/steps/paper-test.yaml', 'utf8')) as { title: Bilingual }).title

const base = '/from-screen-to-paper/'
const stepPath = './step/room-light/'
const controls = (page: Page) => page.locator('[data-demo-controls]')
const range = (page: Page) => controls(page).locator('input[type="range"]')
const canvases = (page: Page) => page.locator('demo-host .photo-view canvas')
const note = (page: Page, key: string, lang: Lang = 'sv') => controls(page).locator('p.note', { hasText: messages[key]![lang] })
const label = (page: Page) => page.locator('.work .simulation-label')

/** Collects the uncaught errors of the page, for a test to expect none. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

async function storePaperTest(page: Page, level: number, brighterThanScreen: boolean): Promise<void> {
  const state = { visited: [], paperTest: { level, brighterThanScreen, takenAt: '2026-12-09T00:00:00.000Z' } }
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, JSON.stringify(state)] as const)
}

/** Opens the step and waits until both pictures have drawn the photograph. */
async function open(page: Page, query = ''): Promise<void> {
  await page.goto(`${stepPath}${query}`)
  await expect(range(page)).toHaveCount(1)
  await expect(canvases(page)).toHaveCount(2)
  for (const canvas of await canvases(page).all()) {
    await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width)).toBe(1600)
  }
}

async function switchLanguage(page: Page, lang: Lang): Promise<void> {
  await page.locator(`button[data-set-lang="${lang}"]`).evaluate((button) => (button as HTMLButtonElement).click())
  await expect(page.locator('html')).toHaveAttribute('lang', lang)
}

test.use({ locale: 'sv-SE' })

test('when the photograph cannot be loaded, the picture says so in the language shown', async ({ page }) => {
  await page.route('**/photos/forest-path.jpg', (route) => route.fulfill({ status: 404 }))
  await page.goto(stepPath)
  const failed = page.locator('demo-host .photo-failed')
  await expect(failed.first()).toHaveText(messages['photo.failed']!.sv)
  await switchLanguage(page, 'en')
  await expect(failed.first()).toHaveText(messages['photo.failed']!.en)
})

test('shows the photograph twice, fetched once, labelled screen and print under the stage, with the simulation label', async ({ page }) => {
  const errors = collectErrors(page)
  const photoRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('/photos/forest-path.jpg')) photoRequests.push(request.url())
  })
  await open(page)
  expect(photoRequests).toHaveLength(1)
  await expect(page.locator('.surround [data-stage] canvas')).toHaveCount(2)
  await expect(canvases(page).nth(0)).toHaveAttribute('aria-label', messages['frame.screen.alt']!.sv)
  await expect(canvases(page).nth(1)).toHaveAttribute('aria-label', messages['frame.print.alt']!.sv)
  await expect(page.locator('[data-stage-caption] > *')).toHaveText([messages['frame.screen']!.sv, messages['frame.print']!.sv])
  await expect(label(page)).toBeVisible()
  await expect(label(page)).toContainText(ui['simulation.label']!.sv)
  expect(errors).toEqual([])
})

for (const stored of [undefined, { level: 0.4, brighter: false }, { level: 1, brighter: true }]) {
  test(`nothing is announced when the step opens, ${stored ? (stored.brighter ? 'with paper brighter than the screen' : `with a stored level of ${stored.level}`) : 'without a paper test'}`, async ({ page }) => {
    if (stored) await storePaperTest(page, stored.level, stored.brighter)
    const said = await countLiveTexts(page)
    await open(page)
    expect(await said()).toBe(0)
  })
}

test('the slider runs from −2 to +3 stops in quarters, starting at the reference level, with its six labelled stops', async ({ page }) => {
  await open(page)
  await expect(range(page)).toHaveAttribute('min', '-2')
  await expect(range(page)).toHaveAttribute('max', '3')
  await expect(range(page)).toHaveAttribute('step', '0.25')
  await expect(range(page)).toHaveValue('0')
  await expect(range(page)).toHaveAccessibleName(messages['slider']!.sv)
  await expect(range(page)).toHaveAttribute('aria-valuetext', messages['value.base']!.sv)
  const stops = controls(page).locator('[data-stop]')
  await expect(stops).toHaveText(['stop.quarter', 'stop.half', 'stop.base', 'stop.double', 'stop.four', 'stop.eight'].map((key) => messages[key]!.sv))
  expect(await stops.evaluateAll((all) => all.map((b) => (b as HTMLElement).dataset.stop))).toEqual(['-2', '-1', '0', '1', '2', '3'])
  await expect(controls(page).locator('[data-stop="0"]')).toHaveAttribute('aria-pressed', 'true')
  await controls(page).locator('[data-stop="1"]').click()
  await expect(range(page)).toHaveValue('1')
  await expect(page.locator('article .notice')).toBeVisible()
})

test('without a stored paper test the assumed level is noted with a link to the paper test', async ({ page }) => {
  await open(page)
  await expect(note(page, 'print.assumed')).toBeVisible()
  await expect(note(page, 'print.lower-bound')).toBeHidden()
  await expect(note(page, 'print.too-bright')).toBeHidden()
  const link = note(page, 'print.assumed').getByRole('link', { name: messages['paper-test.link']!.sv })
  await expect(link).toHaveAttribute('href', `${base}step/paper-test/`)
  await link.click()
  await expect(page).toHaveURL(new RegExp(`${base}step/paper-test/$`))
  await expect(page.locator('article h1')).toContainText(paperTestTitle.sv)
})

test('with a stored match, no assumption is noted; at eight times the light the print is too bright and so noted', async ({ page }) => {
  await storePaperTest(page, 0.4, false)
  await open(page)
  await expect(note(page, 'print.assumed')).toBeHidden()
  await expect(note(page, 'baseline.saved')).toBeVisible()
  await expect(note(page, 'print.lower-bound')).toBeHidden()
  await controls(page).locator('[data-stop="3"]').click()
  await expect(page.locator('demo-host .demo-stage')).toHaveAttribute('data-over-range', 'true')
  await expect(note(page, 'print.too-bright')).toBeVisible()
  // What was announced is not left behind in Swedish after a switch to English.
  await switchLanguage(page, 'en')
  expect(await otherLanguageTexts(page, messages)).toEqual([])
})

test('with a stored match, the note beyond the screen does not change while the slider is dragged across +1.25 to +1.75, and is right after release', async ({ page }) => {
  await storePaperTest(page, 0.4, false)
  await open(page)
  const stage = page.locator('demo-host .demo-stage')
  // At +1.5 the full file has several pixels in a thousand beyond the screen; the 480 px copy has fewer than one.
  await range(page).fill('1.5')
  await expect(stage).toHaveAttribute('data-over-range', 'true')
  await expect(note(page, 'print.too-bright')).toBeVisible()
  const seen = await note(page, 'print.too-bright').evaluate(async (note: HTMLElement) => {
    const input = document.querySelector<HTMLInputElement>('[data-demo-controls] input[type="range"]')!
    const print = document.querySelectorAll<HTMLCanvasElement>('demo-host .photo-view canvas')[1]!
    const stage = document.querySelector<HTMLElement>('demo-host .demo-stage')!
    // Every value the note's `hidden` and the stage's `data-over-range` take, also between frames.
    const records: MutationRecord[] = []
    const observer = new MutationObserver((batch) => records.push(...batch))
    observer.observe(note, { attributes: true, attributeOldValue: true, attributeFilter: ['hidden'] })
    observer.observe(stage, { attributes: true, attributeOldValue: true, attributeFilter: ['data-over-range'] })
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const drawn: string[] = []
    for (const value of ['1.25', '1.5', '1.75', '1.5', '1.25', '1.75']) {
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await frame()
      drawn.push(`${value} ${print.width} ${note.hidden ? 'hidden' : 'shown'} ${stage.dataset.overRange}`)
    }
    records.push(...observer.takeRecords())
    observer.disconnect()
    // A value set again unchanged is not a change.
    const changes = [note, stage].flatMap((target) => {
      const name = target === note ? 'hidden' : 'data-over-range'
      const values = [...records.filter((record) => record.target === target).map((record) => record.oldValue), target.getAttribute(name)]
      return values.slice(1).filter((value, i) => value !== values[i]).map((value) => `${name}: ${value}`)
    })
    return { drawn, changes }
  })
  expect(seen.drawn).toEqual(['1.25', '1.5', '1.75', '1.5', '1.25', '1.75'].map((value) => `${value} 480 shown true`))
  expect(seen.changes).toEqual([])
  // Released at +1.75: the full file's own report.
  await range(page).dispatchEvent('change')
  await expect.poll(() => page.locator('demo-host .photo-view canvas').nth(1).evaluate((c: HTMLCanvasElement) => c.width)).toBe(1600)
  await expect(stage).toHaveAttribute('data-over-range', 'true')
  await expect(note(page, 'print.too-bright')).toBeVisible()
})

test('with paper brighter than the screen, the lower bound is noted and at the reference level the print is not too bright', async ({ page }) => {
  await storePaperTest(page, 1, true)
  await open(page)
  await expect(note(page, 'print.lower-bound')).toBeVisible()
  await expect(note(page, 'print.assumed')).toBeHidden()
  await expect(page.locator('demo-host .demo-stage')).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'print.too-bright')).toBeHidden()
})

test('the paper test links forward to this step', async ({ page }) => {
  await page.goto('./step/paper-test/')
  await expect(page.locator('article .practice a')).toHaveAttribute('href', `${base}step/room-light/`)
})

test('a language switch keeps focus and value on the slider and leaves no text of the other language', async ({ page }) => {
  await open(page)
  const input = range(page)
  await input.focus()
  await input.press('ArrowRight')
  await expect(input).toHaveValue('0.25')
  const live = page.locator('demo-host [aria-live="polite"]')
  await expect(live).toHaveText(messages['result.brighter']!.sv.replace('{factor}', '1,19'))
  expect(await otherLanguageTexts(page, messages)).toEqual([])

  await switchLanguage(page, 'en')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('0.25')
  await expect(input).toHaveAccessibleName(messages['slider']!.en)
  await expect(page.locator('[data-stage-caption] > *')).toHaveText([messages['frame.screen']!.en, messages['frame.print']!.en])
  await expect(note(page, 'print.assumed', 'en')).toBeVisible()
  await expect(canvases(page).nth(1)).toHaveAttribute('aria-label', messages['frame.print.alt']!.en)
  await expect(live).toBeEmpty()
  await input.press('ArrowLeft')
  await expect(live).toHaveText(`${messages['result.base']!.en} ${messages['print.assumed']!.en}`)
  expect(await otherLanguageTexts(page, messages)).toEqual([])

  await switchLanguage(page, 'sv')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('0')
  expect(await otherLanguageTexts(page, messages)).toEqual([])
})

test('in English the step opens with the English texts', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page, '?lang=en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(note(page, 'print.assumed', 'en')).toBeVisible()
  expect(await otherLanguageTexts(page, messages)).toEqual([])
  expect(errors).toEqual([])
})

test('every control is at least 44 px each way and sits under the stage, the slider first', async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    await expect(page.locator('.surround input, .surround button, .surround a')).toHaveCount(0)
    for (const control of await controls(page).locator('input, button, a').all()) {
      const box = (await control.boundingBox())!
      expect(box.height, `${width}`).toBeGreaterThanOrEqual(minTarget)
      if (!(await control.evaluate((el) => el instanceof HTMLInputElement))) expect(box.width, `${width}`).toBeGreaterThanOrEqual(minTarget)
    }
    expect(await controls(page).evaluate((panel) => panel.firstElementChild?.classList.contains('slider'))).toBe(true)
  }
})

test('the six stops share one row where they fit, and otherwise two rows of three', async ({ page }) => {
  // The desktop panel is narrower than a phone's at 390 px.
  for (const [width, rows] of [
    [320, 2],
    [390, 1],
    [1280, 2],
  ] as const) {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    const tops = await controls(page)
      .locator('[data-stop]')
      .evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().top)))
    expect(new Set(tops).size, `${width}`).toBe(rows)
    if (rows === 2) expect(tops.filter((top) => top === tops[0]).length, `${width}`).toBe(3)
  }
})

test('no stop breaks inside its label, at 320, 390 and 1280 px in both languages', async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    for (const lang of ['sv', 'en'] as const) {
      await page.setViewportSize({ width, height: 900 })
      await open(page, `?lang=${lang}`)
      expect(await splitWords(page, '[data-demo-controls] .slider-stops'), `${width} ${lang}`).toEqual([])
    }
  }
})

for (const width of [390, 1280]) {
  test(`outside the stage the page shows only greys at ${width} px, with the print too bright`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 })
    await storePaperTest(page, 0.4, false)
    await open(page)
    await controls(page).locator('[data-stop="3"]').click()
    await expect(note(page, 'print.too-bright')).toBeVisible()
    expect(await greyProblems(page)).toEqual([])
    if (testInfo.project.name !== 'chromium') return
    await page.mouse.move(0, 0)
    expect(await pixelProblems(page, [page.locator('.surround')])).toEqual([])
  })
}

test('at 1280 × 720 the stage stands left of the panel and the slider is in view without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await open(page)
  const stage = (await page.locator('.surround').boundingBox())!
  const panel = (await controls(page).boundingBox())!
  expect(panel.x).toBeGreaterThan(stage.x + stage.width)
  expect(await sliderHidden(page)).toEqual([])
})

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 1000, height: 800 },
]) {
  test(`at ${width} × ${height} no control focused by Tab lies under a sticky bar`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    await page.locator('details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
    const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    expect(await focusUnderBars(page, key, browserName === 'firefox')).toEqual([])
  })
}

for (const width of [320, 390]) {
  test(`no element is wider than its box at ${width} px with the root font size doubled and every glyph widened`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const lang of ['sv', 'en'] as const) {
      await open(page, `?lang=${lang}`)
      await page.addStyleTag({ content: `html { font-size: 200% } ${widerGlyphs}` })
      expect(await overflowProblems(page), lang).toEqual([])
    }
  })
}
