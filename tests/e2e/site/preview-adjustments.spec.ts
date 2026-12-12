import { expect, test, type Page } from '@playwright/test'
import { countLiveTexts } from '../fixture/live'

const stage = (page: Page) => page.locator('demo-host .demo-stage')
const controls = (page: Page) => page.locator('[data-demo-controls]')

test('paper choice changes the shape and lifts the darkest wedge patch on matte', async ({ page }) => {
  await page.goto('./step/paper-types/')
  await expect(stage(page)).toHaveAttribute('data-paper', 'glossy')
  const wedge = page.locator('article canvas.wedge')
  const darkest = () => wedge.evaluate((canvas: HTMLCanvasElement) =>
    Array.from(canvas.getContext('2d')!.getImageData(10, 10, 1, 1).data.slice(0, 3)))
  const plot = stage(page).locator('canvas[data-hatched-pixels]')
  const glossyOutline = await plot.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  const glossy = await darkest()
  await controls(page).locator('[data-option="matte"]').click()
  await expect(stage(page)).toHaveAttribute('data-paper', 'matte')
  expect((await darkest()).every((value, i) => value > glossy[i]!)).toBe(true)
  expect(await plot.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(glossyOutline)
})

test('the print exercise passes with lifted shadows and fails with clipped highlights', async ({ page }) => {
  const said = await countLiveTexts(page)
  await page.goto('./step/adjust-for-print/')
  await expect(stage(page)).toHaveAttribute('data-pass', 'false')
  const result = controls(page).locator('output')
  await expect(result).toBeEmpty()
  expect(await said()).toBe(0)
  const sliders = controls(page).getByRole('slider')
  await sliders.nth(0).fill('1')
  await expect(stage(page)).toHaveAttribute('data-pass', 'true')
  await expect(result).not.toBeEmpty()
  await expect.poll(said).toBe(1)
  await sliders.nth(1).fill('2')
  await expect(stage(page)).toHaveAttribute('data-pass', 'false')
  await expect.poll(said).toBe(2)
})

for (const [step, paper] of [['paper-types', 'glossy'], ['adjust-for-print', 'print']] as const) {
  test(`${step} switches between the screen and the labelled print`, async ({ page }) => {
    await page.goto(`./step/${step}/?lang=en`)
    const label = page.locator('.simulation-label')
    await expect(label).toBeVisible()
    await controls(page).locator('[data-option="screen"]').click()
    await expect(stage(page)).toHaveAttribute('data-view', 'screen')
    await expect(label).toBeHidden()
    await controls(page).locator(`[data-option="${paper}"]`).click()
    await expect(stage(page)).toHaveAttribute('data-view', paper)
    await expect(label).toBeVisible()
  })
}

test('each editor has one disclosure marker and opens its own instructions', async ({ page }) => {
  await page.goto('./step/in-your-editor/?lang=sv')
  const editors = page.locator('.editor-table details')
  await expect(editors).toHaveCount(4)
  for (const editor of await editors.all()) {
    const summary = editor.locator('summary')
    await expect(summary).toHaveCSS('display', 'flex')
    await expect(summary.locator('.disc')).toHaveCount(1)
    await summary.click()
    await expect(editor.locator('li').first()).toBeVisible()
  }
  await expect(editors.filter({ hasText: 'Photoshop' })).toContainText('Korrekturfärger')
})
