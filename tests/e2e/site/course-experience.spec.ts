import { expect, test } from '@playwright/test'
import { countLiveTexts } from '../fixture/live'
import { demoTexts } from '../fixture/languages'

for (const [locale, lang] of [['en-GB', 'sv'], ['sv-SE', 'en']] as const) {
  test.describe(`a shared ${lang} link in a ${locale} browser`, () => {
    test.use({ locale })

    test('keeps its language when starting the course and continuing to the next lesson', async ({ page }) => {
      await page.goto(`./?lang=${lang}`)
      await page.locator('.door-course').click()
      await expect(page).toHaveURL(new RegExp(`/step/before-you-start/\\?lang=${lang}$`))
      await page.locator('.step-nav a[rel="next"]').click()
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      expect(new URL(page.url()).searchParams.get('lang')).toBe(lang)
    })
  })
}

test('a practice link to another lesson on the same troubleshooting route continues the walk', async ({ page }) => {
  await page.goto('./step/paper-test/?via=too-dark&lang=en')
  await page.locator('.practice a').click()
  await expect(page).toHaveURL(/\/step\/room-light\/\?/)
  expect(new URL(page.url()).searchParams.get('via')).toBe('too-dark')
  expect(new URL(page.url()).searchParams.get('lang')).toBe('en')
  await expect(page.locator('.place')).toContainText('2 of 6')
  await page.locator('[data-route-links] a').first().click()
  await expect(page).toHaveURL(/\/troubleshooting\/too-dark\/\?lang=en$/)
})


for (const lang of ['', '&lang=en']) {
  test(`links continue a valid troubleshooting route${lang && ' opened with a shared language'}`, async ({ page }) => {
    await page.goto(`./step/room-light/?via=too-dark${lang}`)
    const hrefOf = /\/step\/paper-test\/\?/
    const noteLink = page.locator('[data-demo-controls] a').first()
    const sidebarLink = page.locator('#module-map [data-step-ref="paper-test"] a')
    for (const link of [noteLink, sidebarLink]) {
      await expect(link).toHaveAttribute('href', hrefOf)
      await expect.poll(async () => new URL((await link.getAttribute('href'))!, page.url()).searchParams.get('via')).toBe('too-dark')
    }
    const offRoute = page.locator('#module-map [data-step-ref="subpixels"] a')
    const leaveRoute = page.locator('[data-route-links] a').last()
    for (const link of [offRoute, leaveRoute]) {
      expect(new URL((await link.getAttribute('href'))!, page.url()).searchParams.has('via')).toBe(false)
    }
    await noteLink.click()
    expect(new URL(page.url()).searchParams.get('via')).toBe('too-dark')
    expect(new URL(page.url()).searchParams.get('lang')).toBe(lang ? 'en' : null)
    await expect(page.locator('.place [data-route-title]')).toBeVisible()
  })
}

for (const [step, control] of [
  ['gamut-map', '[role="slider"], input[type="range"]'],
  ['and-vice-versa', '[role="slider"], input[type="range"]'],
  ['paper-types', '[role="radiogroup"]'],
] as const) {
  test(`${step} shows the complete plot and its main control together on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`./step/${step}/?lang=sv`)
    const plot = page.locator('canvas[data-hatched-pixels]')
    const input = page.locator('[data-demo-controls]').locator(control).first()
    await expect(input).toBeVisible()
    await plot.evaluate(el => el.scrollIntoView({ block: 'start' }))
    const chart = (await plot.boundingBox())!
    const controls = (await input.boundingBox())!
    const top = (await page.locator('.top-bar').boundingBox())!
    const bottom = (await page.locator('.step-nav').boundingBox())!
    expect(chart.width).toBeGreaterThanOrEqual(250)
    expect(chart.y).toBeGreaterThanOrEqual(top.y + top.height - 1)
    expect(chart.y + chart.height).toBeLessThan(controls.y)
    expect(controls.y + controls.height).toBeLessThanOrEqual(bottom.y)
    if (step === 'paper-types') {
      const wedge = (await page.locator('canvas.wedge').boundingBox())!
      expect(wedge.y).toBeGreaterThan(chart.y + chart.height)
      expect(wedge.y + wedge.height).toBeLessThan(controls.y)
    } else {
      const legend = page.locator('[data-stage-caption]')
      await expect(legend).toContainText('Heldragen')
      await expect(legend).toContainText('Streckad')
      const legendBox = (await legend.boundingBox())!
      const picture = (await page.getByRole('application').boundingBox())!
      expect(legendBox.y).toBeGreaterThan(chart.y + chart.height)
      expect(legendBox.y + legendBox.height).toBeLessThan(controls.y)
      expect(picture.y).toBeGreaterThan(controls.y + controls.height)
    }
  })
}

test('the simulated paper sample keeps its grey surround at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('./step/paper-types/?lang=en')
  const frame = page.locator('.surround')
  await expect(frame.locator('.photo-and-wedge canvas.wedge')).toBeVisible()
  await expect(frame).toHaveCSS('padding-left', '12px')
  await expect(frame).toHaveCSS('background-color', 'rgb(119, 119, 119)')
  await expect(page.locator('[data-stage-caption]')).toContainText('Simulated print')
  const { x, width } = (await frame.boundingBox())!
  expect(x).toBeGreaterThanOrEqual(0)
  expect(x + width).toBeLessThanOrEqual(320)
})

test('the 6.3 explanation follows the presence of hatching', async ({ page }) => {
  const messages = demoTexts('src/content/steps/and-vice-versa.yaml')
  await page.goto('./step/and-vice-versa/?lang=en')
  const plot = page.locator('canvas[data-hatched-pixels]')
  const slider = page.getByRole('slider')
  const panel = page.locator('[data-demo-controls]')
  const marked = panel.getByText(messages.unshown!.en, { exact: true })
  await expect(marked).toBeVisible()
  await slider.fill('90')
  await expect(plot).toHaveAttribute('data-hatched-pixels', '0')
  await expect(marked).toBeHidden()
  await expect(panel.getByText(messages['unshown.none']!.en, { exact: true })).toBeVisible()
  await slider.fill('65')
  await expect(marked).toBeVisible()
})

test('the active lesson is within the sidebar viewport on direct entry', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 720 })
  await page.goto('./step/test-print/?lang=en')
  const link = page.locator('#module-map [aria-current="page"]')
  await expect(link).toBeInViewport({ ratio: 1 })
  expect(await link.evaluate((el) => {
    const link = el.getBoundingClientRect()
    const map = el.closest('nav')!.getBoundingClientRect()
    return link.top >= map.top && link.bottom <= map.bottom
  })).toBe(true)
})

for (const step of ['almost-all', 'colour-space']) {
  test(`${step} keeps its desktop diagram inside the available pinned stage`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 720 })
    await page.goto(`./step/${step}/?lang=en`)
    const canvas = page.locator('demo-host canvas')
    await expect(canvas).toBeVisible()
    const work = page.locator('.work')
    const pinnedTop = await work.evaluate(el => {
      const top = Number.parseFloat(getComputedStyle(el).top)
      const enter = scrollY + el.getBoundingClientRect().top - top
      scrollTo(0, Math.ceil(enter) + 32)
      return top
    })
    await expect.poll(() => work.evaluate(el => el.getBoundingClientRect().top)).toBeCloseTo(pinnedTop, 0)
    const chart = (await canvas.boundingBox())!
    const header = (await page.locator('.top-bar').boundingBox())!
    expect(chart.y).toBeGreaterThanOrEqual(header.y + header.height)
    expect(chart.y + chart.height).toBeLessThanOrEqual(720)
  })
}

for (const [step, initial, action, result] of [
  ['subpixels', '[data-option="full"]', 'ArrowRight', 'result.crop'],
  ['paper-types', '[data-option="glossy"]', 'ArrowLeft', 'result.screen'],
  ['rendering-intents', '[data-option="relative"]', 'ArrowRight', 'result.perceptual'],
  ['auto-correction', '[role="switch"]', 'Space', 'result.on'],
] as const) {
  for (const lang of ['sv', 'en'] as const) {
    test(`${step} announces the visible choice result once in ${lang}`, async ({ page }) => {
      const messages = demoTexts(`src/content/steps/${step}.yaml`)
      const count = await countLiveTexts(page)
      await page.goto(`./step/${step}/?lang=${lang}`)
      const orig = page.locator('[data-demo-controls]').locator(initial)
      await expect(orig).toBeEnabled()
      const live = page.locator('demo-host [aria-live="polite"]')
      await expect(live).toBeEmpty()
      expect(await count()).toBe(0)
      await orig.press(action)
      await expect(live).toHaveText(messages[result]![lang])
      await expect.poll(count).toBe(1)
    })
  }
}

test('the colour map announces a changed slice result only once per committed outcome', async ({ page }) => {
  const count = await countLiveTexts(page)
  const messages = demoTexts('src/content/steps/and-vice-versa.yaml')
  await page.goto('./step/and-vice-versa/?lang=en')
  const slider = page.getByRole('slider')
  const live = page.locator('demo-host [aria-live="polite"]')
  await expect(live).toBeEmpty()
  await slider.press('ArrowRight')
  await expect(live).toHaveText(messages.unshown!.en)
  await expect.poll(count).toBe(1)
  await slider.press('End')
  await expect(live).toHaveText(messages['unshown.none']!.en)
  await expect.poll(count).toBe(2)
  await slider.press('ArrowLeft')
  expect(await count()).toBe(2)
})
