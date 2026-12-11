import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'
import { greyProblems } from '../fixture/colours'
import { demoTexts, otherLanguageTexts } from '../fixture/languages'

const picture = (page: Page) => page.locator('demo-host canvas')
const readout = (page: Page) => page.locator('[data-demo-controls] output')
const readPixel = (page: Page, x: number, y: number) => picture(page).evaluate((c: HTMLCanvasElement, [px, py]) => {
  const { data } = c.getContext('2d')!.getImageData(px!, py!, 1, 1)
  return [...data].slice(0, 3)
}, [x, y])

test('the full subpixel zoom draws separate channel bars with the file values', async ({ page }) => {
  const image = await sharp({ create: { width: 15, height: 9, channels: 3, background: '#c86432' } }).png().toBuffer()
  await page.route('**/photos/flowers.jpg', route => route.fulfill({ contentType: 'image/png', body: image }))
  await page.goto('./step/subpixels/?lang=en')
  await expect(page.getByRole('radio')).toHaveText(['Full image', 'Close-up', 'Pixels', 'Subpixels'])
  await page.getByRole('radio', { name: 'Subpixels' }).click()
  await expect.poll(() => readPixel(page, 15, 20)).toEqual([200, 0, 0])
  expect(await readPixel(page, 45, 20)).toEqual([0, 100, 0])
  expect(await readPixel(page, 75, 20)).toEqual([0, 0, 50])
})

test('the subpixel stage reports a failed photo in both languages', async ({ page }) => {
  await page.route('**/photos/flowers.jpg', route => route.fulfill({ status: 404 }))
  await page.goto('./step/subpixels/?lang=sv')
  const failure = page.locator('demo-host .photo-failed')
  const messages = demoTexts('src/content/steps/subpixels.yaml')
  await expect(failure).toHaveText(messages['photo.failed']!.sv)
  await page.locator('button[data-set-lang="en"]').evaluate((button: HTMLButtonElement) => button.click())
  await expect(failure).toHaveText(messages['photo.failed']!.en)
  expect(await otherLanguageTexts(page, messages)).toEqual([])
})

test('light discs add to yellow and white, with a message when they are off', async ({ page }) => {
  await page.goto('./step/light-mixing/?lang=en')
  const red = page.getByRole('slider', { name: 'Red (R)' })
  const green = page.getByRole('slider', { name: 'Green (G)' })
  const blue = page.getByRole('slider', { name: 'Blue (B)' })
  await expect(red).toHaveValue('255')
  await expect(green).toHaveValue('0')
  await expect(blue).toHaveValue('0')
  await green.fill('255')
  expect(await readPixel(page, 180, 88)).toEqual([255, 255, 0])
  await blue.fill('255')
  expect(await readPixel(page, 180, 132)).toEqual([255, 255, 255])
  await red.fill('0')
  await green.fill('0')
  await blue.fill('0')
  await expect(page.getByText('No light', { exact: true })).toBeVisible()
  expect(await greyProblems(page)).toEqual([])
})

test('half screen brightness gives byte 146 from a file value of 200', async ({ page }) => {
  await page.goto('./step/numbers-not-brightness/?lang=en')
  await page.getByRole('slider', { name: 'Screen brightness' }).fill('50')
  expect((await readPixel(page, 108, 88))[0]).toBe(146)
  await expect(readout(page).first()).toContainText('R 200')
})

test('the tone curve readout tracks emitted light rather than code value', async ({ page }) => {
  await page.goto('./step/tone-curve/?lang=en')
  const slider = page.getByRole('slider', { name: 'Encoded value' })
  for (const [value, percent] of [[128, 22], [188, 50], [255, 100], [0, 0]]) {
    await slider.fill(String(value))
    await expect(readout(page)).toHaveText(`${value} gives ${percent}%`)
  }
})
