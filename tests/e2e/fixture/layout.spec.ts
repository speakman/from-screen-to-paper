// The layout of a step: the order of its parts on a phone, the columns on a
// desktop, the sticky bars, the marks of the module's steps, the map, the
// stage and its label, the sizes of targets, and that nothing is wider than
// the window or than its own box.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { greyProblems } from './colours'
import { untaggedTexts } from './languages'
import { barFocusScrolls, focusOutOfView, focusUnderBars, minTarget, positionKeepsToTitle, sliderHidden } from './geometry'
import { overflowProblems, widerGlyphs, widestGlyphs } from './overflow'
import { pixelProblems } from './pixels'

type Bilingual = { sv: string; en: string }
type Lang = 'sv' | 'en'
const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
const messages = parse(readFileSync('tests/fixtures/content/steps/one.yaml', 'utf8')).demo.messages as Record<string, Bilingual>

const base = '/from-screen-to-paper/'
// `room-light` shows the simulation label from the start; `contrast-range` once a paper is chosen, `soft-proof` once the print is.
const steps = ['intro', 'one', 'two', 'three', 'room-light', 'contrast-range', 'soft-proof'] as const
// The steps of module `alpha`, the module of step `one`.
const alpha = ['one', 'two', 'three']
const step = (id: string, lang?: Lang) => `./step/${id}/${lang ? `?lang=${lang}` : ''}`

const controls = (page: Page) => page.locator('[data-demo-controls]')
const range = (page: Page) => controls(page).locator('input[type="range"]')
const surround = (page: Page) => page.locator('.surround')
const label = (page: Page) => page.locator('.work .simulation-label')
const topBar = (page: Page) => page.locator('.top-bar')
const bottomBar = (page: Page) => page.locator('.step-nav')
const langButton = (page: Page, lang: Lang) => page.getByRole('button', { name: ui['lang.accessible']![lang], exact: true })
const mapButton = (page: Page) => page.getByRole('button', { name: ui['nav.map']!.sv })
const term = (page: Page) => page.locator('button.term:visible')
const openExplanation = (page: Page) => page.locator('[data-term-explanation]:popover-open')
const partHeading = (letter: 'A' | 'B' | 'C', lang: Lang) =>
  `${ui['part.label']![lang].replace('{letter}', letter)} · ${ui[`part.${letter.toLowerCase()}`]![lang]}`

/** Opens step `one` and waits until the probe has mounted. */
async function openProbe(page: Page, lang?: Lang): Promise<void> {
  await page.goto(step('one', lang))
  await expect(range(page)).toHaveCount(1)
}

/** On `contrast-range`, chooses matte paper and waits for the simulation label. */
async function choosePaper(page: Page): Promise<void> {
  await controls(page).locator('[data-option="matte"]').click()
  await expect(label(page)).toBeVisible()
}

/** On `soft-proof`, chooses the print and waits for the simulation label. */
async function choosePrint(page: Page): Promise<void> {
  await controls(page).locator('[data-option="print"]').click()
  await expect(label(page)).toBeVisible()
}

async function showSimulation(page: Page): Promise<void> {
  await controls(page).getByRole('radio', { name: messages['view.simulated']!.sv }).click()
  await expect(label(page)).toBeVisible()
}

async function box(page: Page, selector: string) {
  const found = await page.locator(selector).first().boundingBox()
  if (!found) throw new Error(`${selector} has no box`)
  return found
}

/** Every visible link, button, summary and input in `scope` smaller than 44 × 44 px, terms in the text excepted. */
async function smallTargets(page: Page, scope: string): Promise<string[]> {
  const targets = page.locator(`${scope} :is(a, button, summary, input):not(button.term):visible`)
  const found: string[] = []
  for (const target of await targets.all()) {
    const size = await target.boundingBox()
    if (size && (size.width < minTarget || size.height < minTarget)) {
      found.push(`${(await target.evaluate((element) => element.outerHTML)).slice(0, 80)}: ${size.width} × ${size.height}`)
    }
  }
  return found
}

test.use({ locale: 'sv-SE' })

test('on a phone, title, task, stage, controls, notice and body come in that order', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openProbe(page)
  await controls(page).locator('[data-step="up"]').click()
  await expect(page.locator('.notice')).toBeVisible()
  const order = ['article h1', 'article .task', '.surround', '[data-demo-controls]', '.notice', 'article .text > [data-l]:visible']
  const tops: number[] = []
  for (const selector of order) tops.push((await box(page, selector)).y)
  for (let i = 1; i < tops.length; i++) {
    expect(tops[i]!, `${order[i]} below ${order[i - 1]}`).toBeGreaterThan(tops[i - 1]!)
  }
})

test('at 1280 × 720 the task runs above the stage, panel and text stand right of it, and the slider is in view without scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await openProbe(page)
  const task = await box(page, 'article .task')
  const stage = await box(page, '.surround')
  const panel = await box(page, '[data-demo-controls]')
  const text = await box(page, 'article .text')
  expect(task.y + task.height).toBeLessThan(stage.y)
  expect(panel.x).toBeGreaterThan(stage.x + stage.width)
  expect(text.x).toBeGreaterThan(stage.x + stage.width)
  expect(await sliderHidden(page)).toEqual([])
})

test('at 1100 × 800 the map is a sidebar and the step is one column, the panel under the stage', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 })
  await openProbe(page)
  await expect(page.locator('#module-map')).toBeVisible()
  const stage = await box(page, '.surround')
  const panel = await box(page, '[data-demo-controls]')
  const text = await box(page, 'article .text')
  expect(panel.y).toBeGreaterThan(stage.y + stage.height)
  expect(text.y).toBeGreaterThan(panel.y + panel.height)
})

/** Scrolls to the end of the page and waits until the window is there. */
async function scrollToEnd(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(() => page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight)).toBe(true)
}

async function expectBarsAfterScrolling(page: Page, width: number, height: number): Promise<void> {
  expect((await topBar(page).boundingBox())!.y, 'the top bar').toBeCloseTo(0, 0)
  for (const lang of ['sv', 'en'] as const) {
    const button = (await langButton(page, lang).boundingBox())!
    expect(button.y, lang).toBeGreaterThanOrEqual(0)
    expect(button.y + button.height, lang).toBeLessThanOrEqual(height)
    expect(button.x + button.width, lang).toBeLessThanOrEqual(width)
  }
}

test('on a phone the bottom bar stays at the foot of the window, before and after scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openProbe(page)
  let bar = (await bottomBar(page).boundingBox())!
  expect(bar.y + bar.height, 'before scrolling').toBeCloseTo(844, 0)
  await scrollToEnd(page)
  bar = (await bottomBar(page).boundingBox())!
  expect(bar.y + bar.height, 'after scrolling').toBeCloseTo(844, 0)
  await expectBarsAfterScrolling(page, 390, 844)
})

test('on a desktop the bottom bar ends the main column instead of staying in the window', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await openProbe(page)
  await page.locator('details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
  expect((await bottomBar(page).boundingBox())!.y, 'before scrolling').toBeGreaterThanOrEqual(720)
  await scrollToEnd(page)
  const bar = (await bottomBar(page).boundingBox())!
  const main = (await page.locator('main').boundingBox())!
  expect(bar.y + bar.height).toBeCloseTo(main.y + main.height, 0)
  await expectBarsAfterScrolling(page, 1280, 720)
})

test('on a low window the bottom bar is not sticky; the top bar is', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await openProbe(page)
  expect((await bottomBar(page).boundingBox())!.y, 'before scrolling').toBeGreaterThanOrEqual(390)
  await scrollToEnd(page)
  await expectBarsAfterScrolling(page, 844, 390)
})

test('at 320 px the position keeps to the last word of the module title, in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const lang of ['sv', 'en'] as const) {
    await page.goto(step('one', lang))
    expect(await positionKeepsToTitle(page), lang).toBe(true)
    for (const spacing of ['', widerGlyphs, widestGlyphs]) {
      const style = await page.addStyleTag({ content: `html { font-size: 200% } ${spacing}` })
      const lines = await page.locator('.position:visible').evaluate(element => {
        const range = document.createRange()
        range.selectNodeContents(element)
        return new Set([...range.getClientRects()].map(box => Math.round(box.top))).size
      })
      expect(lines, lang).toBe(1)
      await expect(page.locator('.position:visible')).toHaveCSS('white-space', 'nowrap')
      expect(await overflowProblems(page), lang).toEqual([])
      await style.evaluate(node => { node.parentNode?.removeChild(node) })
    }
  }
})

test("the top bar holds one mark per step of the module, the current one marked, a visited one so marked", async ({ page }) => {
  await page.goto(step('three'))
  await page.goto(step('one'))
  const marks = topBar(page).locator('[data-step-ref]')
  await expect(marks).toHaveCount(alpha.length)
  expect(await marks.evaluateAll((all) => all.map((mark) => (mark as HTMLElement).dataset.stepRef))).toEqual(alpha)
  await expect(topBar(page).locator('[aria-current="step"]')).toHaveCount(1)
  await expect(topBar(page).locator('[data-step-ref="one"]')).toHaveAttribute('aria-current', 'step')
  await expect(topBar(page).locator('[data-step-ref="three"]')).toHaveAttribute('data-visited', '')
  await expect(topBar(page).locator('[data-step-ref="two"]')).not.toHaveAttribute('data-visited')
})

test('the first link of the map leads to the start page, and the map names parts A and B in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(step('one'))
  const first = page.locator('#module-map a').first()
  await expect(first).toHaveAttribute('href', base)
  expect((await page.request.get(base)).status()).toBe(200)
  // Module alpha is in part A, module demos in part B.
  await expect(page.locator('#module-map h2')).toHaveCount(2)
  // The text in the language shown, as written (the heading is set in capitals).
  const heading = page.locator('#module-map h2 [data-l]:visible')
  await expect(heading).toHaveText([partHeading('A', 'sv'), partHeading('B', 'sv')])
  await langButton(page, 'en').click()
  await expect(heading).toHaveText([partHeading('A', 'en'), partHeading('B', 'en')])
})

test('the surround is the mid-grey with 12 px of padding, without controls or text, and the label lies under it', async ({ page }) => {
  await openProbe(page)
  await expect(surround(page)).toHaveCSS('background-color', 'rgb(119, 119, 119)')
  await expect(surround(page).locator('a, button, input, select, textarea, summary, [role="slider"], [role="radio"]')).toHaveCount(0)
  const padding = await surround(page).evaluate((element) => {
    const style = getComputedStyle(element)
    return ['top', 'right', 'bottom', 'left'].map((side) => parseFloat(style.getPropertyValue(`padding-${side}`)))
  })
  for (const side of padding) expect(side).toBeGreaterThanOrEqual(12)

  await showSimulation(page)
  // The failure texts stand in for the picture on their own light background; they are hidden while the demonstration runs.
  const texts = await surround(page).evaluate((element) => {
    const found: string[] = []
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement
      if (!parent || !parent.checkVisibility() || (node.textContent ?? '').trim() === '') continue
      if (parent.closest('[data-demo-failed], .photo-failed, script')) continue
      found.push(node.textContent!.trim())
    }
    return found
  })
  expect(texts).toEqual([])
  const stage = (await surround(page).boundingBox())!
  const tab = (await label(page).boundingBox())!
  expect(tab.y).toBeGreaterThanOrEqual(stage.y + stage.height)
  await expect(label(page)).toContainText(ui['simulation.label']!.sv)
})

test('with the simulation label showing, nothing is wider than the window at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await openProbe(page)
  await showSimulation(page)
  expect(await overflowProblems(page)).toEqual([])
})

const sizes = [
  { width: 320, fontSize: '' },
  { width: 390, fontSize: '' },
  { width: 1280, fontSize: '' },
  { width: 1600, fontSize: '' },
  { width: 390, fontSize: '200%' },
]
for (const { width, fontSize } of sizes) {
  test(`no step is wider than the window, nor any element than its box, at ${width} px${fontSize ? ' with the root font size doubled' : ''}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const lang of ['sv', 'en'] as const) {
      for (const id of steps) {
        await page.goto(step(id, lang))
        if (fontSize) await page.addStyleTag({ content: `html { font-size: ${fontSize} }` })
        if (id === 'one' || id === 'room-light') await expect(range(page)).toHaveCount(1)
        if (id === 'room-light') await expect(label(page)).toBeVisible()
        if (id === 'contrast-range') await choosePaper(page)
        if (id === 'soft-proof') await choosePrint(page)
        expect(await overflowProblems(page), `${id} in ${lang}`).toEqual([])
      }
    }
  })
}

for (const width of [320, 390]) {
  test(`no step is wider than the window, nor any element than its box, at ${width} px with the root font size doubled and every glyph widened`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const lang of ['sv', 'en'] as const) {
      for (const id of steps) {
        await page.goto(step(id, lang))
        await page.addStyleTag({ content: `html { font-size: 200% } ${widerGlyphs}` })
        if (id === 'one' || id === 'room-light') await expect(range(page)).toHaveCount(1)
        if (id === 'room-light') await expect(label(page)).toBeVisible()
        if (id === 'contrast-range') await choosePaper(page)
        if (id === 'soft-proof') await choosePrint(page)
        expect(await overflowProblems(page), `${id} in ${lang}`).toEqual([])
      }
    }
  })
}

test('no step is wider than the window, nor any element than its box, at 320 px with the root font size doubled and every glyph widened twice as much', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  for (const lang of ['sv', 'en'] as const) {
    for (const id of steps) {
      await page.goto(step(id, lang))
      await page.addStyleTag({ content: `html { font-size: 200% } ${widestGlyphs}` })
      if (id === 'one' || id === 'room-light') await expect(range(page)).toHaveCount(1)
      if (id === 'room-light') await expect(label(page)).toBeVisible()
      if (id === 'contrast-range') await choosePaper(page)
      if (id === 'soft-proof') await choosePrint(page)
      expect(await overflowProblems(page), `${id} in ${lang}`).toEqual([])
    }
  }
})

for (const width of [390, 1280]) {
  test(`every target on intro and one is at least 44 px each way, at ${width} px, with the map and a term explanation open`, async ({
    page,
    hasTouch,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(step('intro'))
    await page.locator('.checklist details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
    expect(await smallTargets(page, 'body'), 'intro').toEqual([])

    await openProbe(page)
    await page.locator('details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
    expect(await smallTargets(page, 'body'), 'one').toEqual([])

    if (width < 1024) {
      await (hasTouch ? mapButton(page).tap() : mapButton(page).click())
      await expect(page.locator('#module-map')).toBeVisible()
    }
    expect(await smallTargets(page, '#module-map'), 'the map').toEqual([])
    expect(await page.locator('#module-map a:visible').count()).toBeGreaterThan(0)
    if (width < 1024) await page.keyboard.press('Escape')

    await term(page).click()
    await expect(openExplanation(page)).toHaveCount(1)
    expect(await smallTargets(page, '[data-term-explanation]:popover-open'), 'the term explanation').toEqual([])
  })
}

test('the language buttons are at least 44 px at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto(step('one'))
  for (const lang of ['sv', 'en'] as const) {
    const size = (await langButton(page, lang).boundingBox())!
    expect(size.width, lang).toBeGreaterThanOrEqual(minTarget)
    expect(size.height, lang).toBeGreaterThanOrEqual(minTarget)
  }
})

test('the language buttons are named by the full language name, and show the short one on a phone', async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(step('one'))
    await expect(langButton(page, 'sv')).toBeVisible()
    await expect(langButton(page, 'en')).toBeVisible()
    if (width === 320) {
      await expect(langButton(page, 'sv')).toHaveText(ui['lang.short']!.sv, { useInnerText: true })
      await expect(langButton(page, 'en')).toHaveText(ui['lang.short']!.en, { useInnerText: true })
    } else {
      await expect(langButton(page, 'sv')).toHaveText(ui['lang.name']!.sv, { useInnerText: true })
      await expect(langButton(page, 'en')).toHaveText(ui['lang.name']!.en, { useInnerText: true })
    }
  }
})

test('the work-in-progress note is shown exactly once on a ready step, on a stub and on the start page', async ({ page }) => {
  for (const path of [step('one'), step('two'), './']) {
    await page.goto(path)
    const note = page.getByText(ui['work-in-progress.note']!.sv)
    await expect(note, path).toHaveCount(1)
    await expect(note, path).toBeVisible()
  }
})

test('every text on intro, one, two and room-light comes from content, in Swedish and in English', async ({ page }) => {
  // room-light has labels in the caption under its stage, which the demonstration sets in the language shown.
  for (const id of ['intro', 'one', 'two', 'room-light']) {
    await page.goto(step(id))
    if (id === 'one' || id === 'room-light') await expect(range(page)).toHaveCount(1)
    if (id === 'room-light') await expect(page.locator('[data-stage-caption] > *')).toHaveCount(2)
    expect(await untaggedTexts(page), `${id} in Swedish`).toEqual([])
    await langButton(page, 'en').click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    expect(await untaggedTexts(page), `${id} in English`).toEqual([])
    await langButton(page, 'sv').click()
  }
})

for (const width of [390, 1280]) {
  test(`uses only greys, none lighter than #f2f2f2, with the map shown and with a term explanation open, at ${width} px`, async ({
    page,
    hasTouch,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 800 })
    await openProbe(page)
    const pixels = testInfo.project.name.startsWith('chromium')
    const sheet = width < 1024
    if (sheet) await (hasTouch ? mapButton(page).tap() : mapButton(page).click())
    await expect(page.locator('#module-map')).toBeVisible()
    await page.mouse.move(0, 0)
    expect(await greyProblems(page, sheet ? '#module-map' : undefined), 'with the map').toEqual([])
    if (pixels) expect(await pixelProblems(page, [surround(page)]), 'with the map').toEqual([])
    if (sheet) {
      await page.keyboard.press('Escape')
      await expect(page.locator('#module-map')).toBeHidden()
    }

    await term(page).click()
    await expect(openExplanation(page)).toHaveCount(1)
    await page.mouse.move(0, 0)
    expect(await greyProblems(page), 'with a term explanation').toEqual([])
    if (pixels) expect(await pixelProblems(page, [surround(page)]), 'with a term explanation').toEqual([])
  })
}

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 1000, height: 800 },
]) {
  test(`at ${width} × ${height} no control focused by Tab lies under a sticky bar`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height })
    await openProbe(page)
    await page.locator('details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
    // Firefox leaves a control that is already partly in view where it is; there only none may be wholly hidden.
    const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    expect(await focusUnderBars(page, key, browserName === 'firefox')).toEqual([])
  })
}

for (const { width, height } of [
  { width: 390, height: 600 },
  { width: 1280, height: 720 },
]) {
  test(`at ${width} × ${height} Tab and Shift+Tab to each control of a sticky bar leave a step scrolled part-way where it is`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height })
    const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    for (const id of ['one', 'contrast-range']) {
      await page.goto(step(id))
      await expect(controls(page).locator(':scope > *').first()).toBeAttached()
      expect(await barFocusScrolls(page, key), id).toEqual([])
    }
  })
}

/** The top and bottom bars' heights, and whether each is sticky. */
const bars = (page: Page) =>
  page.evaluate(() => {
    const read = (selector: string) => {
      const bar = document.querySelector<HTMLElement>(selector)!
      return { height: bar.offsetHeight, sticky: getComputedStyle(bar).position === 'sticky' }
    }
    return { top: read('.top-bar'), bottom: read('.step-nav') }
  })
/** Waits until the page's script has placed the bars after a change of style or window. */
const settledBars = async (page: Page) => {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  return bars(page)
}
const keyFor = (browserName: string) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab')

test('at 320 × 700 with large, wide text, navigation scrolls away so controls stay reachable by click and Tab', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto(step('contrast-range', 'sv'))
  await expect(controls(page).locator(':scope > *').first()).toBeAttached()
  await page.addStyleTag({ content: `html { font-size: 200% } ${widestGlyphs}` })
  const { top, bottom } = await settledBars(page)
  expect(top.height + bottom.height).toBeGreaterThan(350)
  expect([top.sticky, bottom.sticky]).toEqual([false, false])
  await choosePaper(page)
  await expect(controls(page).locator('[data-option="matte"]')).toHaveAttribute('aria-checked', 'true')
  expect(await focusOutOfView(page, keyFor(browserName), browserName === 'firefox')).toEqual([])
})

test('with the root font size doubled at 320 px, in a window just high enough for the bars to take less than half of it, they are sticky and no control focused by Tab lies under them', async ({
  page,
  browserName,
}) => {
  for (const id of ['one', 'contrast-range']) {
    await page.setViewportSize({ width: 320, height: 3000 })
    await page.goto(step(id))
    await expect(controls(page).locator(':scope > *').first()).toBeAttached()
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    const tall = await settledBars(page)
    // Their heights depend on the width and the text, not on the window's height.
    await page.setViewportSize({ width: 320, height: Math.ceil(2 * (tall.top.height + tall.bottom.height)) + 16 })
    const { top, bottom } = await settledBars(page)
    expect([top.sticky, bottom.sticky], id).toEqual([true, true])
    await page.locator('details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
    expect(await focusUnderBars(page, keyFor(browserName), browserName === 'firefox'), id).toEqual([])
  }
})

test('with the root font size doubled at 320 px, the bars stop being sticky when the window becomes too low for them, and are sticky again when it grows, without moving the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 3000 })
  await page.goto(step('contrast-range'))
  await expect(controls(page).locator(':scope > *').first()).toBeAttached()
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  const tall = await settledBars(page)
  const limit = 2 * (tall.top.height + tall.bottom.height)
  const high = Math.ceil(limit) + 16
  const low = Math.floor(limit) - 16
  await page.setViewportSize({ width: 320, height: high })
  expect((await settledBars(page)).top.sticky, 'high').toBe(true)
  await page.evaluate(() => scrollTo(0, 400))
  const y = await page.evaluate(() => scrollY)
  await page.setViewportSize({ width: 320, height: low })
  const lowBars = await settledBars(page)
  expect([lowBars.top.sticky, lowBars.bottom.sticky], 'low').toEqual([false, false])
  expect(await page.evaluate(() => scrollY), 'the page stays where it was').toBe(y)
  await page.setViewportSize({ width: 320, height: high })
  const highAgain = await settledBars(page)
  expect([highAgain.top.sticky, highAgain.bottom.sticky], 'high again').toEqual([true, true])
  expect(await page.evaluate(() => scrollY), 'the page stays where it was').toBe(y)
})

test('at 320 × 700 with the root font size doubled and glyphs widened twice as much, no control focused by Tab lies under a sticky bar', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  for (const id of ['one', 'contrast-range']) {
    await page.goto(step(id))
    await expect(controls(page).locator(':scope > *').first()).toBeAttached()
    await page.addStyleTag({ content: `html { font-size: 200% } ${widestGlyphs}` })
    await page.locator('details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
    expect(await focusUnderBars(page, key, browserName === 'firefox'), id).toEqual([])
  }
})

for (const { width, height } of [
  { width: 390, height: 600 },
  { width: 1280, height: 720 },
]) {
  test(`at ${width} × ${height} the skip link, followed from the keyboard, leaves the step's title below the top bar, also from a page scrolled part-way`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height })
    const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    const titleBelowBar = () =>
      page.evaluate(() => {
        const title = document.querySelector('article h1')!.getBoundingClientRect()
        const bar = document.querySelector('.top-bar')!.getBoundingClientRect()
        return Math.round(title.top - bar.bottom)
      })
    for (const id of ['one', 'contrast-range']) {
      await page.goto(step(id))
      await expect(controls(page).locator(':scope > *').first()).toBeAttached()
      // From the top of the page: the skip link is the first tab stop.
      await page.keyboard.press(key)
      await expect(page.locator('.skip-link')).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.locator('main')).toBeFocused()
      await expect.poll(titleBelowBar, `${id}, from the top`).toBeGreaterThanOrEqual(0)
      // From a page scrolled part-way down.
      await page.evaluate(() => {
        scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) / 2))
        document.querySelector<HTMLElement>('.skip-link')!.focus({ preventScroll: true })
      })
      await page.keyboard.press('Enter')
      await expect(page.locator('main')).toBeFocused()
      await expect.poll(titleBelowBar, `${id}, scrolled part-way`).toBeGreaterThanOrEqual(0)
    }
  })
}

test('at 1280 × 720 with the root font size doubled, the stage keeps at least a third of the article', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await openProbe(page)
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  const stage = (await surround(page).boundingBox())!
  const article = (await page.locator('article').boundingBox())!
  expect(stage.width).toBeGreaterThanOrEqual(article.width / 3)
})
