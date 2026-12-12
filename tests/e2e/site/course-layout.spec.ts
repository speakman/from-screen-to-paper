import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { parse } from 'yaml'
import { greyProblems } from '../fixture/colours'
import { focusUnderBars, minTarget, splitWords } from '../fixture/geometry'
import { demoTexts, otherLanguageTexts } from '../fixture/languages'
import { overflowProblems, widerGlyphs, widestGlyphs } from '../fixture/overflow'
import { pixelProblems } from '../fixture/pixels'

const files = (collection: string) => readdirSync(`src/content/${collection}`).filter(name => name.endsWith('.yaml'))
const steps = files('steps').flatMap(file => {
  const source = `src/content/steps/${file}`
  const step = parse(readFileSync(source, 'utf8')) as {
    status: string
    demo?: { kind: string; params?: { photo?: string } }
  }
  return step.status === 'ready' ? [{ path: `./step/${file.slice(0, -5)}/`, source, demo: step.demo }] : []
})
const troubleshooting = ['', ...files('symptoms').map(file => file.slice(0, -5) + '/')].map(slug => ({
  path: `./troubleshooting/${slug}`, source: '', demo: undefined,
}))

for (const { path, source, demo } of [...steps, ...troubleshooting]) {
  test(`course layout and language at ${path}`, async ({ page, browserName }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(path + '?lang=sv')
    if (demo) await expect(page.locator('[data-demo-controls] > *').first()).toBeVisible()

    // The only colour samples in lesson text are the two red swatches in 7.1.
    const colours = await greyProblems(page)
    expect(colours.filter(issue => path !== './step/same-numbers/' || !/class="(srgb|p3)"/.test(issue))).toEqual([])
    if (browserName === 'chromium') {
      expect(await pixelProblems(page, [page.locator('.surround, .slice-sample-frame')])).toEqual([])
    }

    const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    if (source) expect(await focusUnderBars(page, key)).toEqual([])
    for (const lang of ['sv', 'en']) {
      if (lang === 'en') {
        await page.locator('[data-set-lang=en]').click()
        await expect(page.locator('html')).toHaveAttribute('lang', lang)
        if (demo) expect(await otherLanguageTexts(page, demoTexts(source))).toEqual([])
      }
      const targets = page.locator('button:not(.term):visible, a:visible, summary:visible, input[type=range]:visible')
      const tooSmall = await targets.evaluateAll((elements, min) => elements.flatMap(element => {
        const { width, height } = element.getBoundingClientRect()
        return width < min || height < min ? [element.outerHTML.slice(0, 100)] : []
      }), minTarget)
      expect(tooSmall, lang).toEqual([])
      const style = await page.addStyleTag({ content: 'html { font-size: 200% }' })
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: width === 320 ? 700 : 844 })
        await style.evaluate((node, spacing) => {
          node.textContent = 'html { font-size: 200% } ' + spacing
        }, width === 320 ? widestGlyphs : widerGlyphs)
        expect(await overflowProblems(page), `${lang} ${width}`).toEqual([])
        expect(await splitWords(page, '.position, .readout-label, .readout output, .segmented button, .slider-stops button, .step-nav a [data-l]'), lang).toEqual([])
      }
      if (demo && lang === 'sv') {
        expect(await focusUnderBars(page, key)).toEqual([])
      }
      await style.evaluate(node => { node.parentNode?.removeChild(node) })
    }
    expect(errors).toEqual([])
  })

  const photo = demo?.params?.photo
  if (demo && photo) {
    test(`missing photo gives a translated explanation at ${path}`, async ({ page }) => {
      await page.route(`**/photos/${photo}.jpg`, route => route.fulfill({ status: 404 }))
      await page.goto(path + '?lang=sv')
      const messages = demoTexts(source)
      const failure = page.locator('.photo-failed:visible, [data-demo-failed]:visible').first()
      const key = demo.kind === 'out-of-gamut' ? 'failed' : 'photo.failed'
      await expect(failure).toHaveText(messages[key]!.sv, { useInnerText: true })
      await page.locator('[data-set-lang=en]').click()
      await expect(failure).toHaveText(messages[key]!.en, { useInnerText: true })
    })
  }
}
