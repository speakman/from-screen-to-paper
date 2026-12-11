import { expect, test, type Page } from '@playwright/test'
import { greyProblems } from '../fixture/colours'
import { demoTexts, otherLanguageTexts } from '../fixture/languages'

const readout = (page: Page) => page.locator('[data-demo-controls] output')

test('the actual browser JPEG encoder introduces less error at 95 than at 20', async ({ page }) => {
  await page.goto('./step/file-format/?lang=en')
  const stage = page.locator('demo-host .demo-stage')
  await expect(stage).toHaveAttribute('data-quality', '95')
  const error = async () => parseFloat((await readout(page).textContent())!)
  const high = await error()
  await page.getByRole('slider', { name: 'JPEG quality' }).fill('20')
  await expect(stage).toHaveAttribute('data-quality', '20')
  await expect.poll(error).toBeGreaterThan(high)
})

test('the export advice covers all six input combinations', async ({ page }) => {
  await page.goto('./step/export-colour/?lang=en')
  const messages = demoTexts('src/content/steps/export-colour.yaml')
  for (const lab of ['srgb', 'adobe', 'unspecified']) {
    await page.locator(`[data-option="${lab}"]`).click()
    for (const source of ['camera', 'phone']) {
      await page.locator(`[data-option="${source}"]`).click()
      await expect(readout(page)).toHaveText(messages[`answer.${lab}.${source}`]!.en)
    }
  }
  expect(await otherLanguageTexts(page, messages)).toEqual([])
  expect(await greyProblems(page)).toEqual([])
})

test('automatic correction is visibly labelled as an illustration', async ({ page }) => {
  await page.goto('./step/auto-correction/?lang=en')
  const switcher = page.getByRole('switch', { name: 'Automatic correction' })
  await expect(switcher).toBeEnabled()
  const photo = page.locator('demo-host canvas')
  const original = await photo.evaluate((c: HTMLCanvasElement) => c.toDataURL())
  await switcher.click()
  expect(await photo.evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(original)
  await expect(page.locator('[data-stage-caption]')).toContainText('Illustration of automatic correction')
  await expect(page.locator('.simulation-label')).toBeHidden()
})

test('6000 pixels over 60 cm gives 254 ppi, below the close-viewing target', async ({ page }) => {
  await page.goto('./step/size-and-resolution/?lang=en')
  await page.locator('[data-option="6000"]').click()
  await page.getByRole('slider', { name: 'Long edge of the print' }).fill('60')
  await expect(readout(page)).toHaveText('254 ppi · Below the 300 ppi target')
})


for (const lang of ['sv', 'en'] as const) {
  test(`the lab profile leads to the same downloadable reference in the editor and test print in ${lang}`, async ({ page }) => {
    await page.goto(`./step/lab-profile/?lang=${lang}`)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await page.locator('article .practice a').click()
    await expect(page).toHaveURL(/\/step\/in-your-editor\//)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    const editorDownload = page.locator('article .download')
    const file = '/from-screen-to-paper/downloads/test-print.jpg'
    await expect(editorDownload).toHaveAttribute('href', file)
    await expect(editorDownload).toHaveAttribute('download', '')
    const response = await page.request.get(file)
    expect(response.ok()).toBe(true)
    expect(response.headers()['content-type']).toContain('image/jpeg')

    await page.locator('article .practice a').click()
    await expect(page).toHaveURL(/\/step\/test-print\//)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.locator('article .download')).toHaveAttribute('href', file)
  })
}
