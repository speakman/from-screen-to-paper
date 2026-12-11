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
