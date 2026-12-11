import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { STORAGE_KEY, type LearnerState } from '../../../src/lib/store'
import { greyProblems } from '../fixture/colours'
import { focusUnderBars, minTarget, positionKeepsToTitle, sliderHidden } from '../fixture/geometry'
import { otherLanguageTexts } from '../fixture/languages'
import { countLiveTexts } from '../fixture/live'
import { overflowProblems, widerGlyphs } from '../fixture/overflow'
import { pixelProblems } from '../fixture/pixels'

type Bilingual = { sv: string; en: string }
const messages = parse(readFileSync('src/content/steps/paper-test.yaml', 'utf8')).demo.messages as Record<string, Bilingual>

const stepPath = './step/paper-test/'
const controls = (page: Page) => page.locator('[data-demo-controls]')
const range = (page: Page) => controls(page).locator('input[type="range"]')
const patch = (page: Page) => page.locator('demo-host canvas')
const result = (page: Page) => controls(page).locator('.readout output')
const figure = (page: Page) => controls(page).locator('.readout-figure')
const brighter = (page: Page, lang: 'sv' | 'en' = 'sv') => controls(page).getByRole('button', { name: messages['brighter']![lang] })
const save = (page: Page, lang: 'sv' | 'en' = 'sv') => controls(page).getByRole('button', { name: messages['save']![lang] })
const savedPaperTest = (page: Page) => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '{}') as LearnerState).paperTest, STORAGE_KEY)
const text = (key: string, lang: 'sv' | 'en', vars: Record<string, number> = {}) =>
  messages[key]![lang].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name]))

/** Collects the uncaught errors of the page, for a test to expect none. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

/** Opens the step and waits until the demonstration has mounted. */
async function open(page: Page, query = ''): Promise<void> {
  await page.goto(`${stepPath}${query}`)
  await expect(range(page)).toHaveCount(1)
}

/** The red, green and blue of the pixel at the centre of the patch, read from the canvas itself. */
function centrePixel(page: Page): Promise<number[]> {
  return patch(page).evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1)
    return [data[0]!, data[1]!, data[2]!]
  })
}

/** Clicks the language button for `lang` from script, like an assistive technology, so that focus stays where it is. */
async function switchLanguage(page: Page, lang: 'sv' | 'en'): Promise<void> {
  await page.locator(`button[data-set-lang="${lang}"]`).evaluate((button) => (button as HTMLButtonElement).click())
  await expect(page.locator('html')).toHaveAttribute('lang', lang)
}

test.use({ locale: 'sv-SE' })

test('the patch is the slider value in all three channels', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page)
  for (const v of [1, 0.66, 0.2]) {
    await range(page).fill(String(v))
    const n = Math.round(v * 255)
    expect(await centrePixel(page), `at ${v}`).toEqual([n, n, n])
  }
  expect(errors).toEqual([])
})

for (const width of [390, 1280]) {
  test(`the patch is no wider than 40 % of the stage, on its grey surround, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    const stage = (await page.locator('[data-stage]').boundingBox())!
    const box = (await patch(page).boundingBox())!
    expect(box.width).toBeGreaterThan(0)
    expect(box.width).toBeLessThanOrEqual(stage.width * 0.4 + 0.5)
    await expect(page.locator('.surround [data-stage] canvas')).toHaveCount(1)
  })

  test(`outside the patch the page shows only greys at ${width} px, with a result shown`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    await range(page).fill('0.66')
    await save(page).click()
    await expect(result(page)).toHaveText(text('result.times', 'sv', { times: 3 }))
    expect(await greyProblems(page)).toEqual([])
  })
}

for (const width of [390, 1280]) {
  test(`the page paints only greys no lighter than the paper outside the stage, with a result shown, at ${width} px`, async ({ page }, testInfo) => {
    // Chromium is launched with grey text antialiasing; other engines may fringe glyph edges with colour.
    test.skip(testInfo.project.name !== 'chromium', 'runs in Chromium only')
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    await range(page).fill('0.66')
    await save(page).click()
    await expect(figure(page)).toBeVisible()
    await page.mouse.move(0, 0)
    expect(await pixelProblems(page, [page.locator('.surround')]), 'at the top').toEqual([])
    await controls(page).locator('.readout').scrollIntoViewIfNeeded()
    expect(await pixelProblems(page, [page.locator('.surround')]), 'at the result').toEqual([])
  })
}

test('a match shows its number as a large figure, which assistive technology does not read twice', async ({ page }) => {
  await open(page)
  await range(page).fill('0.66')
  await save(page).click()
  await expect(figure(page)).toBeVisible()
  await expect(figure(page)).toHaveText(text('result.figure', 'sv', { times: 3 }))
  await expect(figure(page)).toHaveText('≈3×')
  await expect(figure(page)).toHaveAttribute('aria-hidden', 'true')
  expect(await controls(page).ariaSnapshot()).not.toContain('≈3×')

  await range(page).fill('0.2')
  await save(page).click()
  await expect(result(page)).toHaveText(messages['result.many-times']!.sv)
  await expect(figure(page)).toBeHidden()
})

/** Each word of the result's sentence with the number of lines it lies on and its widest part, in CSS pixels. */
function sentenceWords(page: Page): Promise<{ word: string; lines: number; width: number }[]> {
  return result(page).evaluate((output) => {
    const node = output.firstChild!
    return [...(node.textContent ?? '').matchAll(/\S+/g)].map((match) => {
      const range = document.createRange()
      range.setStart(node, match.index)
      range.setEnd(node, match.index + match[0].length)
      const rects = [...range.getClientRects()].filter((rect) => rect.width > 0)
      return {
        word: match[0],
        lines: new Set(rects.map((rect) => Math.round(rect.top))).size,
        width: Math.max(0, ...rects.map((rect) => rect.width)),
      }
    })
  })
}

for (const { width, fontSize } of [
  { width: 320, fontSize: '' },
  { width: 390, fontSize: '200%' },
]) {
  test(`with a figure, the result's sentence breaks only between words at ${width} px${fontSize ? ' with the root font size doubled' : ''}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    if (fontSize) await page.addStyleTag({ content: `html { font-size: ${fontSize} }` })
    await range(page).fill('0.66')
    await save(page).click()
    await expect(figure(page)).toBeVisible()
    await expect(result(page)).toHaveText(text('result.times', 'sv', { times: 3 }))
    const words = await sentenceWords(page)
    expect(words.filter(({ lines }) => lines > 1).map(({ word }) => word), 'words broken across lines').toEqual([])
    // The sentence's box is at least as wide as its longest word.
    const box = (await result(page).boundingBox())!
    const longest = Math.max(...words.map(({ width }) => width))
    expect(box.width, `longest word ${longest} px`).toBeGreaterThanOrEqual(longest)
  })
}

test('nothing is announced when the step opens, with or without a stored result; the first result taken is', async ({ page }) => {
  const said = await countLiveTexts(page)
  await open(page)
  await expect(result(page)).toBeHidden()
  expect(await said()).toBe(0)
  await brighter(page).click()
  await expect(result(page)).toHaveText(text('result.screen-dimmer', 'sv'))
  await expect.poll(said).toBe(1)
  // Opened again, the stored result is shown at once and not said.
  await page.reload()
  await expect(range(page)).toHaveCount(1)
  await expect(result(page)).toHaveText(text('result.screen-dimmer', 'sv'))
  expect(await said()).toBe(0)
})

for (const lang of ['sv', 'en'] as const) {
  test(`saves the unchanged white patch and preserves that match during a screen adjustment in ${lang}`, async ({ page }) => {
    await open(page, `?lang=${lang}`)
    await expect.poll(() => centrePixel(page)).toEqual([255, 255, 255])
    await expect.poll(() => savedPaperTest(page)).toBeUndefined()
    await save(page, lang).press('Enter')
    await expect(result(page)).toHaveText(messages['result.close']![lang])
    expect(await savedPaperTest(page)).toMatchObject({ level: 1, brighterThanScreen: false })

    await range(page).fill('0.66')
    await save(page, lang).click()
    const previous = await savedPaperTest(page)
    expect(previous?.level).toBeCloseTo(0.3931, 4)

    await page.goto(`./step/brightness-for-print/?lang=${lang}`)
    await expect(range(page)).toHaveValue('1')
    await expect.poll(() => centrePixel(page)).toEqual([255, 255, 255])
    await expect(result(page)).toHaveText(text('result.times', lang, { times: 3 }))
    await range(page).fill('0.9')
    await range(page).press('End')
    expect(await savedPaperTest(page)).toEqual(previous)
    await brighter(page, lang).press('Enter')
    await expect(result(page)).toHaveText(messages['result.screen-dimmer']![lang])
    expect(await savedPaperTest(page)).toMatchObject({ level: 1, brighterThanScreen: true })
  })
}

test('the paper test shows no simulated print and keeps no room for the simulation label', async ({ page }) => {
  await open(page)
  await expect(page.locator('.work .simulation-label')).toHaveCSS('display', 'none')
})

test('the conditions are visible before any interaction, and the notice is not', async ({ page }) => {
  await open(page)
  await expect(controls(page).getByText(messages['conditions']!.sv)).toBeVisible()
  await expect(controls(page).locator('p.note')).toHaveText(messages['conditions']!.sv)
  await expect(page.locator('article .notice')).toBeHidden()
  await expect(controls(page).locator('.readout')).toBeHidden()
})

test('every control of the test is at least 44 px high and sits under the stage', async ({ page }) => {
  await open(page)
  await expect(page.locator('.surround input, .surround button')).toHaveCount(0)
  for (const control of await controls(page).locator('input, button').all()) {
    const box = await control.boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(minTarget)
  }
})

test('a match is worded as a rounded estimate and reveals the notice', async ({ page }) => {
  await open(page)
  await range(page).fill('0.66')
  await save(page).click()
  await expect(result(page)).toHaveText(text('result.times', 'sv', { times: 3 }))
  await expect(controls(page).locator('.readout')).toBeVisible()
  await expect(page.locator('article .notice')).toBeVisible()
})

test('a match at the bottom of the slider says many times, without a number', async ({ page }) => {
  await open(page)
  await range(page).fill('0.2')
  await save(page).click()
  await expect(result(page)).toHaveText(messages['result.many-times']!.sv)
  await expect(result(page)).not.toHaveText(/\d/)
})

test('paper brighter than full white is stored at screen white and given its own message', async ({ page }) => {
  await open(page)
  await range(page).fill('0.5')
  await brighter(page).click()
  await expect(result(page)).toHaveText(messages['result.screen-dimmer']!.sv)
  await expect(range(page)).toHaveValue('1')
  expect(await centrePixel(page)).toEqual([255, 255, 255])

  await page.reload()
  await expect(result(page)).toHaveText(messages['result.screen-dimmer']!.sv)
  await expect(range(page)).toHaveValue('1')
})

test('the button for brighter paper is in the keyboard order and works from the keyboard', async ({ page }) => {
  await open(page)
  const button = brighter(page)
  expect(await button.evaluate((el) => (el as HTMLButtonElement).tabIndex)).toBe(0)
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(result(page)).toHaveText(messages['result.screen-dimmer']!.sv)
  await expect(button).toBeFocused()
})

test('after a reload the stored result is shown again, in the current language, and a new match replaces it', async ({ page }) => {
  await open(page)
  await range(page).fill('0.66')
  await save(page).click()
  await expect(result(page)).toHaveText(text('result.times', 'sv', { times: 3 }))

  await page.reload()
  await expect(controls(page).locator('.readout')).toBeVisible()
  await expect(range(page)).toHaveValue('0.66')
  await expect(result(page)).toHaveText(text('result.times', 'sv', { times: 3 }))
  expect(await centrePixel(page)).toEqual([168, 168, 168])

  await switchLanguage(page, 'en')
  await page.reload()
  await expect(result(page)).toHaveText(text('result.times', 'en', { times: 3 }))

  await range(page).fill('0.9')
  await save(page, 'en').click()
  await expect(result(page)).toHaveText(messages['result.close']!.en)
  await page.reload()
  await expect(result(page)).toHaveText(messages['result.close']!.en)
})

test('a language switch keeps focus and value on the slider and leaves no text of the other language', async ({ page }) => {
  await open(page)
  await save(page).click()
  const input = range(page)
  await input.focus()
  for (let i = 0; i < 3; i++) await input.press('ArrowLeft')
  await expect(input).toHaveValue('0.97')
  await expect(result(page)).toHaveText(messages['result.close']!.sv)
  expect(await otherLanguageTexts(page, messages)).toEqual([])

  await switchLanguage(page, 'en')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('0.97')
  await expect(result(page)).toHaveText(messages['result.close']!.en)
  await expect(controls(page).getByText(messages['conditions']!.en)).toBeVisible()
  await expect(brighter(page, 'en')).toBeVisible()
  expect(await otherLanguageTexts(page, messages)).toEqual([])

  await switchLanguage(page, 'sv')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('0.97')
  expect(await otherLanguageTexts(page, messages)).toEqual([])
})

test('in English the step opens with the English texts', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page, '?lang=en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(controls(page).getByText(messages['conditions']!.en)).toBeVisible()
  await expect(brighter(page, 'en')).toBeVisible()
  expect(await otherLanguageTexts(page, messages)).toEqual([])
  expect(errors).toEqual([])
})

test('the map carries the three parts under their headings, in Swedish and in English', async ({ page }) => {
  const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
  const heading = (letter: 'A' | 'B' | 'C', lang: 'sv' | 'en') =>
    `${ui['part.label']![lang].replace('{letter}', letter)} · ${ui[`part.${letter.toLowerCase()}`]![lang]}`
  await page.setViewportSize({ width: 1280, height: 900 })
  await open(page)
  // The texts in the language shown, as written (the headings are set in capitals).
  const headings = page.locator('#module-map h2 [data-l]:visible')
  await expect(headings).toHaveText([heading('A', 'sv'), heading('B', 'sv'), heading('C', 'sv')])
  await switchLanguage(page, 'en')
  await expect(headings).toHaveText([heading('A', 'en'), heading('B', 'en'), heading('C', 'en')])
})

test('at 1280 × 720 the task runs above the stage, panel and text stand right of it, and the slider is in view without scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await open(page)
  const task = (await page.locator('article .task').boundingBox())!
  const stage = (await page.locator('.surround').boundingBox())!
  const panel = (await controls(page).boundingBox())!
  const text = (await page.locator('article .text').boundingBox())!
  expect(task.y + task.height).toBeLessThan(stage.y)
  expect(panel.x).toBeGreaterThan(stage.x + stage.width)
  expect(text.x).toBeGreaterThan(stage.x + stage.width)
  expect(await sliderHidden(page)).toEqual([])
})

test('on a desktop at least 40rem high the stage stays in view while the page scrolls; on a lower one it scrolls away', async ({ page }) => {
  for (const height of [720, 560]) {
    await page.setViewportSize({ width: 1280, height })
    await open(page)
    await page.locator('details.more').evaluate((details) => ((details as HTMLDetailsElement).open = true))
    await page.evaluate(() => window.scrollTo(0, 300))
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(300)
    const stage = (await page.locator('.surround').boundingBox())!
    const bar = (await page.locator('.top-bar').boundingBox())!
    if (height === 720) {
      expect(stage.y, 'pinned under the top bar').toBeGreaterThanOrEqual(bar.y + bar.height)
      expect(stage.y + stage.height, 'pinned inside the window').toBeLessThanOrEqual(height)
    } else {
      expect(stage.y, 'scrolled away with the page').toBeLessThan(bar.y + bar.height)
    }
  }
})

test('on a phone the slider stands directly under the stage, and the conditions note under the button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  const stage = (await page.locator('.surround').boundingBox())!
  const slider = (await range(page).boundingBox())!
  const label = page.locator('.work .simulation-label')
  const labelHeight = (await label.isVisible()) ? (await label.boundingBox())!.height : 0
  expect(slider.y - (stage.y + stage.height)).toBeLessThan(48 + labelHeight)
  const note = controls(page).locator('p.note')
  await expect(note).toBeVisible()
  const button = (await brighter(page).boundingBox())!
  expect((await note.boundingBox())!.y).toBeGreaterThan(button.y + button.height)
})

test('at 320 px the position keeps to the last word of the module title, in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const lang of ['sv', 'en'] as const) {
    await page.goto(`${stepPath}?lang=${lang}`)
    expect(await positionKeepsToTitle(page), lang).toBe(true)
  }
})

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 1000, height: 800 },
]) {
  test(`at ${width} × ${height} no control focused by Tab lies under a sticky bar`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    await page.locator('details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
    // Firefox leaves a control that is already partly in view where it is; there only none may be wholly hidden.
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
