// The soft-proof step on the real site: one photograph, the choice of screen
// and print, the switch that simulates the paper's white, the notes, the
// simulation label, the layout and both languages. Its pixels are asserted on
// the fixture site's test blocks.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { STORAGE_KEY } from '../../../src/lib/store'
import { greyProblems } from '../fixture/colours'
import { focusUnderBars, minTarget, splitWords } from '../fixture/geometry'
import { demoTexts, otherLanguageTexts } from '../fixture/languages'
import { overflowProblems, widerGlyphs, widestGlyphs } from '../fixture/overflow'
import { pixelProblems } from '../fixture/pixels'

type Bilingual = { sv: string; en: string }
type Lang = 'sv' | 'en'
const messages = demoTexts('src/content/steps/soft-proof.yaml')
const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
const paperTestTitle = (parse(readFileSync('src/content/steps/paper-test.yaml', 'utf8')) as { title: Bilingual }).title

const base = '/from-screen-to-paper/'
const stepPath = './step/soft-proof/'
const controls = (page: Page) => page.locator('[data-demo-controls]')
const photo = (page: Page) => page.locator('demo-host .photo-view canvas')
const option = (page: Page, id: string) => controls(page).locator(`[data-option="${id}"]`)
const toggle = (page: Page, lang: Lang = 'sv') => controls(page).getByRole('switch', { name: messages['paper-white']![lang] })
const note = (page: Page, key: string, lang: Lang = 'sv') => controls(page).locator('p.note', { hasText: messages[key]![lang] })
const label = (page: Page) => page.locator('.work .simulation-label')
const stage = (page: Page) => page.locator('demo-host .demo-stage')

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

test('shows one photograph on the surround, the screen first chosen, without the simulation label', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page)
  await expect(page.locator('.surround [data-stage] canvas')).toHaveCount(1)
  await expect(photo(page)).toHaveAttribute('aria-label', messages['photo.screen.alt']!.sv)
  await expect(page.locator('[data-stage-caption] > *')).toHaveCount(0)
  await expect(option(page, 'screen')).toHaveAttribute('aria-checked', 'true')
  await expect(label(page)).toBeHidden()
  expect(errors).toEqual([])
})

for (const width of [320, 390]) {
  test(`at ${width} px choosing the print does not move the panel, also with doubled text and wider glyphs, in both languages`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    for (const lang of ['sv', 'en'] as const) {
      for (const style of ['', `html { font-size: 200% } ${widerGlyphs}`, `html { font-size: 200% } ${widestGlyphs}`]) {
        await open(page, `?lang=${lang}`)
        if (style) await page.addStyleTag({ content: style })
        // The panel's top in the page, whatever the window has scrolled to.
        const top = () => controls(page).evaluate((el) => el.getBoundingClientRect().top + scrollY)
        const before = await top()
        await expect(label(page)).toBeHidden()
        await choose(page, 'print')
        await expect(label(page)).toBeVisible()
        expect(await top(), `${lang}${style ? `, doubled, ${style.includes('0.16em') ? 'widest' : 'wider'}` : ''}`).toBeCloseTo(before, 0)
      }
    }
  })
}

test('the panel holds the choice of screen and print, then the switch, then the notes', async ({ page }) => {
  await open(page)
  const group = controls(page).getByRole('radiogroup', { name: messages['view']!.sv })
  await expect(group).toHaveCount(1)
  await expect(group.getByRole('radio')).toHaveText(['screen', 'print'].map((id) => messages[`view.${id}`]!.sv))
  await expect(toggle(page)).toHaveCount(1)
  const order = await controls(page).evaluate((panel) =>
    [...panel.children].filter((child) => !(child as HTMLElement).hidden).map((child) => child.getAttribute('role') ?? child.className),
  )
  expect(order).toEqual(['radiogroup', 'switch'])
  await choose(page, 'print')
  const shown = await controls(page).evaluate((panel) =>
    [...panel.children].filter((child) => !(child as HTMLElement).hidden).map((child) => child.getAttribute('role') ?? child.className),
  )
  expect(shown).toEqual(['radiogroup', 'switch', 'note'])
})

test('the switch is on, and disabled while the screen is on view; it keeps its state and works by click and by key on the print', async ({ page }) => {
  await open(page)
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'true')
  await expect(toggle(page)).toBeDisabled()
  await choose(page, 'print')
  await expect(toggle(page)).toBeEnabled()
  await toggle(page).click()
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'false')
  await expect(photo(page)).toHaveAttribute('aria-label', messages['photo.print-screen-white.alt']!.sv)
  await choose(page, 'screen')
  await expect(toggle(page)).toBeDisabled()
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'false')
  await choose(page, 'print')
  await expect(photo(page)).toHaveAttribute('aria-label', messages['photo.print-screen-white.alt']!.sv)
  await toggle(page).focus()
  await page.keyboard.press('Space')
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('Enter')
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'false')
  await expect(page.locator('article .notice')).toBeVisible()
})

test('the simulation label shows for the print, with paper white simulated or not, and not for the screen', async ({ page }) => {
  await open(page)
  await choose(page, 'print')
  await expect(label(page)).toBeVisible()
  await expect(label(page)).toContainText(ui['simulation.label']!.sv)
  await expect(photo(page)).toHaveAttribute('aria-label', messages['photo.print.alt']!.sv)
  await toggle(page).click()
  await expect(label(page)).toBeVisible()
  await choose(page, 'screen')
  await expect(label(page)).toBeHidden()
})

test('without a stored paper test the print notes the assumed level with a link to the paper test; the screen does not', async ({ page }) => {
  await open(page)
  await expect(note(page, 'assumed')).toBeHidden()
  await choose(page, 'print')
  await expect(note(page, 'assumed')).toBeVisible()
  await expect(note(page, 'lower-bound')).toBeHidden()
  await expect(note(page, 'too-bright')).toBeHidden()
  await toggle(page).click()
  await expect(note(page, 'assumed')).toBeHidden()
  await toggle(page).click()
  const link = note(page, 'assumed').getByRole('link', { name: messages['paper-test.link']!.sv })
  await expect(link).toHaveAttribute('href', `${base}step/paper-test/`)
  await link.click()
  await expect(page).toHaveURL(new RegExp(`${base}step/paper-test/$`))
  await expect(page.locator('article h1')).toContainText(paperTestTitle.sv)
})

test('with paper brighter than the screen the print notes the lower bound and is not too bright', async ({ page }) => {
  await storePaperTest(page, 1, true)
  await open(page)
  await expect(note(page, 'lower-bound')).toBeHidden()
  await choose(page, 'print')
  await expect(note(page, 'lower-bound')).toBeVisible()
  await expect(note(page, 'assumed')).toBeHidden()
  await expect(stage(page)).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'too-bright')).toBeHidden()
  await toggle(page).click()
  await expect(note(page, 'lower-bound')).toBeHidden()
})

/** Counts from now on what the host's live region is given to say. */
async function countAnnouncements(page: Page): Promise<() => Promise<number>> {
  await page.evaluate(() => {
    const region = document.querySelector('demo-host [aria-live="polite"]')!
    const w = window as unknown as { announced: number }
    w.announced = 0
    new MutationObserver((records) => {
      for (const record of records) if (record.addedNodes.length > 0) w.announced++
    }).observe(region, { childList: true })
  })
  return () => page.evaluate(() => (window as unknown as { announced: number }).announced)
}

// Without paper white about 520 of the photograph's 1 812 800 pixels, light yellows, are beyond the
// screen; at a stored 0.99 with it about 760 are. Both are below one in a thousand: they are capped and
// hatched, and not noted. The test blocks of the fixture drive the state that is noted.
for (const level of [0.4, 0.99]) {
  test(`with a stored level of ${level}, the print with paper white or without announces each view change without a clipping warning`, async ({
    page,
  }) => {
    await storePaperTest(page, level, false)
    await open(page)
    const announced = await countAnnouncements(page)
    await choose(page, 'print')
    for (const on of [true, false, true, false]) {
      await expect(toggle(page)).toHaveAttribute('aria-checked', String(on))
      await expect(stage(page), `paper white ${on}`).toHaveAttribute('data-over-range', 'false')
      await expect(note(page, 'too-bright'), `paper white ${on}`).toBeHidden()
      await toggle(page).click()
    }
    const live = page.locator('demo-host [aria-live="polite"]')
    await expect(live).toHaveText(messages['result.saved']!.sv)
    expect(await announced()).toBe(5)
  })
}

test('the last screen setup step leads on to soft proofing', async ({ page }) => {
  await page.goto('./step/phones-and-hdr/')
  await expect(page.locator('.step-nav a[rel="next"]')).toHaveAttribute('href', `${base}step/soft-proof/`)
})

test('a language switch keeps focus, choice and switch, and leaves no text of the other language', async ({ page }) => {
  await open(page)
  await option(page, 'screen').focus()
  await page.keyboard.press('ArrowRight')
  await expect(option(page, 'print')).toHaveAttribute('aria-checked', 'true')
  const live = page.locator('demo-host [aria-live="polite"]')
  await expect(live).toHaveText(messages['result.assumed']!.sv)
  await toggle(page).click()
  await toggle(page).focus()
  expect(await otherLanguageTexts(page, messages)).toEqual([])

  await switchLanguage(page, 'en')
  await expect(toggle(page, 'en')).toBeFocused()
  await expect(toggle(page, 'en')).toHaveAttribute('aria-checked', 'false')
  await expect(option(page, 'print')).toHaveAttribute('aria-checked', 'true')
  await expect(controls(page).getByRole('radiogroup', { name: messages['view']!.en })).toHaveCount(1)
  await expect(photo(page)).toHaveAttribute('aria-label', messages['photo.print-screen-white.alt']!.en)
  expect(await otherLanguageTexts(page, messages)).toEqual([])

  // By key, since WebKit does not focus a button that is clicked.
  await page.keyboard.press('Space')
  await expect(toggle(page, 'en')).toHaveAttribute('aria-checked', 'true')
  await expect(note(page, 'assumed', 'en')).toBeVisible()
  await expect(live).toHaveText(messages['result.assumed']!.en)
  await switchLanguage(page, 'sv')
  await expect(toggle(page)).toBeFocused()
  expect(await otherLanguageTexts(page, messages)).toEqual([])
})

test('in English the step opens with the English texts', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page, '?lang=en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(toggle(page, 'en')).toHaveCount(1)
  expect(await otherLanguageTexts(page, messages)).toEqual([])
  expect(errors).toEqual([])
})

test('every control is at least 44 px each way and sits under the stage', async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    await choose(page, 'print')
    await expect(page.locator('.surround input, .surround button, .surround a')).toHaveCount(0)
    for (const control of await controls(page).locator('input, button, a').all()) {
      const box = (await control.boundingBox())!
      expect(box.height, `${width}`).toBeGreaterThanOrEqual(minTarget)
      expect(box.width, `${width}`).toBeGreaterThanOrEqual(minTarget)
    }
  }
})

test('no label breaks inside a word or sticks out, at 320, 390 and 1280 px in both languages, with glyphs widened', async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    for (const lang of ['sv', 'en'] as const) {
      await page.setViewportSize({ width, height: 900 })
      await open(page, `?lang=${lang}`)
      await page.addStyleTag({ content: widerGlyphs })
      expect(await splitWords(page, '[data-demo-controls] .segmented button, [data-demo-controls] .switch-label'), `${width} ${lang}`).toEqual([])
      const panel = (await controls(page).boundingBox())!
      for (const control of await controls(page).locator('.segmented button, .switch').all()) {
        const box = (await control.boundingBox())!
        expect(box.x + box.width, `${width} ${lang}`).toBeLessThanOrEqual(panel.x + panel.width + 0.5)
        expect(await control.evaluate((b) => b.scrollWidth <= b.clientWidth), `${width} ${lang}`).toBe(true)
      }
    }
  }
})

for (const width of [390, 1280]) {
  for (const view of ['screen', 'print'] as const) {
    test(`outside the stage the page shows only greys at ${width} px, with the ${view} on view`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 })
      await open(page)
      if (view === 'print') {
        await choose(page, 'print')
        await toggle(page).click()
        await expect(toggle(page)).toHaveAttribute('aria-checked', 'false')
      }
      expect(await greyProblems(page)).toEqual([])
      if (testInfo.project.name !== 'chromium') return
      await page.mouse.move(0, 0)
      expect(await pixelProblems(page, [page.locator('.surround')])).toEqual([])
    })
  }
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
    test(`at ${width} × ${height}${widened ? ' with every glyph widened' : ''} and the print on view, the stage's top and the choice are in view at first, and the stuck stage with its simulation label is wholly in view, in both languages`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      for (const lang of ['sv', 'en'] as const) {
        await open(page, `?lang=${lang}`)
        if (widened) await page.addStyleTag({ content: widerGlyphs })
        await choose(page, 'print')
        await expect(label(page)).toBeVisible()

        // At the top of the page: the stage beside the panel, its top and the whole choice in view.
        const surround = (await page.locator('.surround').boundingBox())!
        const panel = (await controls(page).boundingBox())!
        expect(panel.x, lang).toBeGreaterThan(surround.x + surround.width)
        expect(surround.y, `${lang}: the stage's top`).toBeGreaterThanOrEqual(0)
        expect(surround.y, `${lang}: the stage's top`).toBeLessThan(height)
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
    await choose(page, 'print')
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
      await choose(page, 'print')
      await page.addStyleTag({ content: `html { font-size: 200% } ${widerGlyphs}` })
      expect(await overflowProblems(page), lang).toEqual([])
    }
  })
}
