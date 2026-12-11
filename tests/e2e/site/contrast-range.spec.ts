// The contrast-range step on the real site: the photograph with the wedge
// under it, the choice of screen, glossy and matte, the readout, the notes,
// the simulation label and both languages. Its pixels are asserted on the
// fixture site's test blocks.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { STORAGE_KEY } from '../../../src/lib/store'
import { greyProblems } from '../fixture/colours'
import { barFocusScrolls, focusUnderBars, minTarget, splitWords } from '../fixture/geometry'
import { demoTexts, otherLanguageTexts } from '../fixture/languages'
import { countLiveTexts } from '../fixture/live'
import { overflowProblems, widerGlyphs, widestGlyphs } from '../fixture/overflow'
import { pixelProblems } from '../fixture/pixels'

type Bilingual = { sv: string; en: string }
type Lang = 'sv' | 'en'
const messages = demoTexts('src/content/steps/contrast-range.yaml')
const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
const paperTestTitle = (parse(readFileSync('src/content/steps/paper-test.yaml', 'utf8')) as { title: Bilingual }).title

const base = '/from-screen-to-paper/'
const stepPath = './step/contrast-range/'
const views = ['screen', 'glossy', 'matte'] as const
const controls = (page: Page) => page.locator('[data-demo-controls]')
const photo = (page: Page) => page.locator('demo-host .photo-view canvas')
const wedge = (page: Page) => page.locator('demo-host canvas.wedge')
const option = (page: Page, id: string) => controls(page).locator(`[data-option="${id}"]`)
const readout = (page: Page) => controls(page).locator('.readout output')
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

/** Opens the step and waits until the picture has drawn the full photograph. */
async function open(page: Page, query = ''): Promise<void> {
  await page.goto(`${stepPath}${query}`)
  await expect(photo(page)).toHaveCount(1)
  await expect.poll(() => photo(page).evaluate((c: HTMLCanvasElement) => c.width)).toBe(1600)
}

async function choose(page: Page, id: string): Promise<void> {
  await option(page, id).click()
  await expect(option(page, id)).toHaveAttribute('aria-checked', 'true')
}

/** The pixel at the middle of the wedge's darkest patch, as bytes. */
function darkestPatch(page: Page): Promise<number[]> {
  return wedge(page).evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(Math.floor(c.width / 22), Math.floor(c.height / 2), 1, 1)
    return [data[0]!, data[1]!, data[2]!]
  })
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

test('shows the photograph with the wedge under it on the surround, the screen first chosen, without the simulation label', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page)
  await expect(page.locator('.surround [data-stage] canvas')).toHaveCount(2)
  await expect(photo(page)).toHaveAttribute('aria-label', messages['photo.screen.alt']!.sv)
  await expect(wedge(page)).toHaveAttribute('role', 'img')
  await expect(wedge(page)).toHaveAttribute('aria-label', messages['wedge']!.sv)
  await expect(page.locator('[data-stage-caption] > *')).toHaveCount(0)
  await expect(option(page, 'screen')).toHaveAttribute('aria-checked', 'true')
  await expect(label(page)).toBeHidden()
  expect(errors).toEqual([])
})

test('the choice offers screen, glossy and matte in that order, first in the panel, the readout after it', async ({ page }) => {
  await open(page)
  const group = controls(page).getByRole('radiogroup', { name: messages['choice']!.sv })
  await expect(group).toHaveCount(1)
  await expect(group.getByRole('radio')).toHaveText(views.map((id) => messages[`choice.${id}`]!.sv))
  expect(await controls(page).evaluate((panel) => panel.firstElementChild?.classList.contains('segmented'))).toBe(true)
  expect(await controls(page).evaluate((panel) => panel.children[1]?.classList.contains('readout'))).toBe(true)
})

test('the simulation label shows for both papers and not for the screen', async ({ page }) => {
  await open(page)
  for (const id of ['glossy', 'matte', 'screen'] as const) {
    await choose(page, id)
    if (id === 'screen') await expect(label(page)).toBeHidden()
    else {
      await expect(label(page), id).toBeVisible()
      await expect(label(page), id).toContainText(ui['simulation.label']!.sv)
    }
  }
})

for (const width of [320, 390]) {
  test(`at ${width} px choosing a paper does not move the panel, also with doubled text and wider glyphs, in both languages`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    for (const lang of ['sv', 'en'] as const) {
      for (const style of ['', `html { font-size: 200% } ${widerGlyphs}`, `html { font-size: 200% } ${widestGlyphs}`]) {
        await open(page, `?lang=${lang}`)
        if (style) await page.addStyleTag({ content: style })
        // The panel's top in the page, whatever the window has scrolled to.
        const top = () => controls(page).evaluate((el) => el.getBoundingClientRect().top + scrollY)
        const before = await top()
        await expect(label(page)).toBeHidden()
        await choose(page, 'glossy')
        await expect(label(page)).toBeVisible()
        expect(await top(), `${lang}${style ? `, doubled, ${style.includes('0.16em') ? 'widest' : 'wider'}` : ''}`).toBeCloseTo(before, 0)
      }
    }
  })
}

test("choosing matte makes the wedge's darkest patch lighter than choosing glossy", async ({ page }) => {
  await open(page)
  await choose(page, 'glossy')
  const glossy = await darkestPatch(page)
  await choose(page, 'matte')
  const matte = await darkestPatch(page)
  for (let c = 0; c < 3; c++) expect(matte[c]!, `channel ${c}: ${matte} against ${glossy}`).toBeGreaterThan(glossy[c]!)
  await expect(photo(page)).toHaveAttribute('aria-label', messages['photo.matte.alt']!.sv)
})

test('the readout names the view and gives its count, a new sentence for every choice, and the first choice reveals the notice', async ({ page }) => {
  await open(page)
  const texts: string[] = []
  for (const id of views) {
    if (id !== 'screen') await choose(page, id)
    const text = (await readout(page).textContent())!
    expect(text, id).toContain(messages[`choice.${id}`]!.sv)
    expect(text, id).toMatch(/\d+ av 10\.$/)
    texts.push(text)
  }
  expect(new Set(texts).size).toBe(3)
  // The screen's wedge has all ten steps; matte has fewer.
  expect(texts[0]).toMatch(/ 10 av 10\.$/)
  expect(Number(/(\d+) av 10\.$/.exec(texts[2]!)![1])).toBeLessThan(10)
  await expect(page.locator('article .notice')).toBeVisible()
})

test('the count is not announced when the step opens; the count of a newly chosen view is', async ({ page }) => {
  const said = await countLiveTexts(page)
  await open(page)
  await expect(readout(page)).not.toHaveText('')
  expect(await said()).toBe(0)
  await choose(page, 'matte')
  await expect.poll(said).toBe(1)
})

test('without a stored paper test a paper notes the assumed level with a link to the paper test; the screen does not', async ({ page }) => {
  await open(page)
  await expect(note(page, 'print.assumed')).toBeHidden()
  await choose(page, 'glossy')
  await expect(note(page, 'print.assumed')).toBeVisible()
  await expect(note(page, 'print.lower-bound')).toBeHidden()
  await expect(note(page, 'print.too-bright')).toBeHidden()
  const link = note(page, 'print.assumed').getByRole('link', { name: messages['paper-test.link']!.sv })
  await expect(link).toHaveAttribute('href', `${base}step/paper-test/`)
  await link.click()
  await expect(page).toHaveURL(new RegExp(`${base}step/paper-test/$`))
  await expect(page.locator('article h1')).toContainText(paperTestTitle.sv)
})

test('with paper brighter than the screen a paper notes the lower bound and is not too bright', async ({ page }) => {
  await storePaperTest(page, 1, true)
  await open(page)
  await expect(note(page, 'print.lower-bound')).toBeHidden()
  await choose(page, 'matte')
  await expect(note(page, 'print.lower-bound')).toBeVisible()
  await expect(note(page, 'print.assumed')).toBeHidden()
  await expect(page.locator('demo-host .demo-stage')).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'print.too-bright')).toBeHidden()
})

test('with a match near the screen white only a few hundred scattered pixels of this photograph are beyond the screen, too few to note', async ({ page }) => {
  // At a stored 0.99 about 760 of its 1 812 800 pixels are beyond on either paper, below one in a thousand; the test blocks of the fixture drive the state that is noted.
  await storePaperTest(page, 0.99, false)
  await open(page)
  for (const id of ['glossy', 'matte'] as const) {
    await choose(page, id)
    await expect(page.locator('demo-host .demo-stage'), id).toHaveAttribute('data-over-range', 'false')
    await expect(note(page, 'print.too-bright'), id).toBeHidden()
  }
})

test('the room-light step leads on to this step', async ({ page }) => {
  await page.goto('./step/room-light/')
  await expect(page.locator('.step-nav a[rel="next"]')).toHaveAttribute('href', `${base}step/contrast-range/`)
})

test('a language switch keeps focus and choice and leaves no text of the other language', async ({ page }) => {
  await open(page)
  await option(page, 'screen').focus()
  await page.keyboard.press('ArrowRight')
  await expect(option(page, 'glossy')).toHaveAttribute('aria-checked', 'true')
  await expect(option(page, 'glossy')).toBeFocused()
  expect(await otherLanguageTexts(page, messages)).toEqual([])

  await switchLanguage(page, 'en')
  await expect(option(page, 'glossy')).toBeFocused()
  await expect(option(page, 'glossy')).toHaveAttribute('aria-checked', 'true')
  await expect(controls(page).getByRole('radiogroup', { name: messages['choice']!.en })).toHaveCount(1)
  await expect(readout(page)).toContainText(messages['choice.glossy']!.en)
  await expect(note(page, 'print.assumed', 'en')).toBeVisible()
  await expect(photo(page)).toHaveAttribute('aria-label', messages['photo.glossy.alt']!.en)
  await expect(wedge(page)).toHaveAttribute('aria-label', messages['wedge']!.en)
  expect(await otherLanguageTexts(page, messages)).toEqual([])

  await switchLanguage(page, 'sv')
  await expect(option(page, 'glossy')).toBeFocused()
  expect(await otherLanguageTexts(page, messages)).toEqual([])
})

test('in English the step opens with the English texts', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page, '?lang=en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(readout(page)).toContainText(messages['choice.screen']!.en)
  expect(await otherLanguageTexts(page, messages)).toEqual([])
  expect(errors).toEqual([])
})

test('every control is at least 44 px each way and sits under the stage, the choice first', async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    await choose(page, 'glossy')
    await expect(page.locator('.surround input, .surround button, .surround a')).toHaveCount(0)
    for (const control of await controls(page).locator('input, button, a').all()) {
      const box = (await control.boundingBox())!
      expect(box.height, `${width}`).toBeGreaterThanOrEqual(minTarget)
      expect(box.width, `${width}`).toBeGreaterThanOrEqual(minTarget)
    }
  }
})

test('no choice breaks inside a word or sticks out, at 320, 390 and 1280 px in both languages, with glyphs widened', async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    for (const lang of ['sv', 'en'] as const) {
      await page.setViewportSize({ width, height: 900 })
      await open(page, `?lang=${lang}`)
      await page.addStyleTag({ content: widerGlyphs })
      expect(await splitWords(page, '[data-demo-controls] .segmented button'), `${width} ${lang}`).toEqual([])
      const panel = (await controls(page).boundingBox())!
      for (const button of await option(page, 'screen').locator('xpath=..').locator('button').all()) {
        const box = (await button.boundingBox())!
        expect(box.x + box.width, `${width} ${lang}`).toBeLessThanOrEqual(panel.x + panel.width + 0.5)
        expect(await button.evaluate((b) => b.scrollWidth <= b.clientWidth), `${width} ${lang}`).toBe(true)
      }
    }
  }
})

for (const width of [390, 1280]) {
  test(`outside the stage the page shows only greys at ${width} px, with a paper chosen`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    await choose(page, 'matte')
    await expect(note(page, 'print.assumed')).toBeVisible()
    expect(await greyProblems(page)).toEqual([])
    if (testInfo.project.name !== 'chromium') return
    await page.mouse.move(0, 0)
    expect(await pixelProblems(page, [page.locator('.surround')])).toEqual([])
  })
}

/** The stage, which from 75em wide and 40rem high stays in view below the bars while the page scrolls. */
const work = (page: Page) => page.locator('.step > .work')

for (const { width, height } of [
  { width: 1200, height: 700 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1600, height: 800 },
  // Wide and low: the column is at its widest and the picture tall, so the cap binds; for
  // a photograph alone, only on a window as low as the stage still stays in view in.
  { width: 1920, height: 720 },
  { width: 1920, height: 640 },
]) {
  for (const widened of [false, true]) {
    test(`at ${width} × ${height}${widened ? ' with every glyph widened' : ''} and a paper chosen, the stage's top and the choice are in view at first, and the stuck stage with its simulation label is wholly in view, in both languages`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      for (const lang of ['sv', 'en'] as const) {
        await open(page, `?lang=${lang}`)
        if (widened) await page.addStyleTag({ content: widerGlyphs })
        await choose(page, 'matte')
        await expect(label(page)).toBeVisible()

        // At the top of the page: the stage beside the panel, its top and the whole choice in view.
        const stage = (await page.locator('.surround').boundingBox())!
        const panel = (await controls(page).boundingBox())!
        expect(panel.x, lang).toBeGreaterThan(stage.x + stage.width)
        expect(stage.y, `${lang}: the stage's top`).toBeGreaterThanOrEqual(0)
        expect(stage.y, `${lang}: the stage's top`).toBeLessThan(height)
        const choice = (await controls(page).locator('.segmented').boundingBox())!
        expect(choice.y + choice.height, `${lang}: the choice`).toBeLessThanOrEqual(height)

        // Scrolled until the stage is stuck below the bars; the page is long enough for that.
        const { position, top, stuckAt } = await work(page).evaluate((el) => {
          const style = getComputedStyle(el)
          return { position: style.position, top: parseFloat(style.top), stuckAt: el.getBoundingClientRect().top + scrollY - parseFloat(style.top) }
        })
        expect(position, lang).toBe('sticky')
        const target = Math.ceil(stuckAt) + 40
        await page.evaluate((y) => window.scrollTo(0, y), target)
        await expect.poll(() => page.evaluate(() => scrollY), `${lang}: the page scrolls far enough`).toBeGreaterThanOrEqual(target - 1)
        const stuck = (await work(page).boundingBox())!
        expect(Math.abs(stuck.y - top), `${lang}: the stage is stuck at its sticky top`).toBeLessThan(1)
        const tab = (await label(page).boundingBox())!
        // Firefox lays out in sixtieths of a pixel.
        expect(tab.y, lang).toBeGreaterThanOrEqual(stuck.y + (await page.locator('.surround').boundingBox())!.height - 0.5)
        expect(tab.y + tab.height, `${lang}: the simulation label of the stuck stage`).toBeLessThanOrEqual(height)

        // The picture is as large as that allows: as wide as the surround holds, or the stuck stage reaches near the window's foot.
        const picture = (await photo(page).boundingBox())!
        const inner = await page.locator('.surround').evaluate((el) => el.clientWidth - 2 * parseFloat(getComputedStyle(el).paddingLeft))
        const roomLeft = height - (tab.y + tab.height)
        expect(picture.width >= inner - 1 || roomLeft <= 48, `${lang}: picture ${picture.width} of ${inner}, ${roomLeft} px left under the stuck stage`).toBe(true)
      }
    })
  }
}

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 1000, height: 800 },
]) {
  test(`at ${width} × ${height} no control focused by Tab lies under a sticky bar`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    await choose(page, 'glossy')
    await page.locator('details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
    const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    expect(await focusUnderBars(page, key, browserName === 'firefox')).toEqual([])
  })
}

test('at 390 × 600 Tab and Shift+Tab to each control of a sticky bar leave the step scrolled part-way where it is', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 600 })
  await open(page)
  expect(await barFocusScrolls(page, browserName === 'webkit' ? 'Alt+Tab' : 'Tab')).toEqual([])
})

for (const width of [320, 390]) {
  test(`no element is wider than its box at ${width} px with the root font size doubled and every glyph widened`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const lang of ['sv', 'en'] as const) {
      await open(page, `?lang=${lang}`)
      await choose(page, 'matte')
      await page.addStyleTag({ content: `html { font-size: 200% } ${widerGlyphs}` })
      expect(await overflowProblems(page), lang).toEqual([])
    }
  })
}
