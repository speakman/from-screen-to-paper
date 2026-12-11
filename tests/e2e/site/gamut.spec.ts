import { expect, test, type Locator, type Page } from '@playwright/test'
import sharp from 'sharp'

const stage = (page: Page) => page.locator('demo-host .demo-stage')
const option = (page: Page, id: string) => page.locator(`[data-demo-controls] [data-option="${id}"]`)
const pixel = (canvas: Locator, x: number, y: number) => canvas.evaluate((el: HTMLCanvasElement, [a, b]) =>
  Array.from(el.getContext('2d')!.getImageData(a, b, 1, 1).data.slice(0, 3)), [x, y] as const)

async function blueAndGrey(page: Page) {
  const width = 60
  const height = 30
  const input = Buffer.alloc(width * height * 3)
  for (let i = 0; i < width * height; i++) {
    const values = i % width < width / 2 ? [0, 0, 255] : [128, 128, 128]
    input.set(values, i * 3)
  }
  const body = await sharp(input, { raw: { width, height, channels: 3 } }).png().toBuffer()
  await page.route('**/photos/flowers.jpg', (route) => route.fulfill({ contentType: 'image/png', body }))
}

test('the gamut warning hatches the blue block but leaves the grey block alone', async ({ page }) => {
  await blueAndGrey(page)
  await page.goto('./step/out-of-gamut/')
  const canvas = stage(page).locator('canvas')
  await expect(canvas).toHaveAttribute('width', '60')
  await expect.poll(() => pixel(canvas, 0, 0)).toEqual([0, 0, 255])
  await page.getByRole('switch').click()
  await expect(stage(page)).toHaveAttribute('data-marked-pixels', '900')
  expect(await pixel(canvas, 0, 0)).toEqual([26, 26, 26])
  expect(await pixel(canvas, 30, 0)).toEqual([128, 128, 128])
})

test('the tulip warning follows the latest choice while its mask is prepared', async ({ page }) => {
  await page.goto('./step/out-of-gamut/?lang=sv')
  const toggle = page.getByRole('switch')
  await toggle.click()
  await toggle.click()
  await expect(stage(page)).toHaveAttribute('data-marked-pixels', '0')
  await toggle.click()
  await expect(page.locator('demo-host [aria-live="polite"]')).toContainText('kronblad')
  await expect.poll(async () => Number(await stage(page).getAttribute('data-marked-pixels'))).toBeGreaterThan(0)
  await page.locator('[data-set-lang=en]').click()
  await expect(page.locator('[data-demo-controls] .note')).toContainText('red tulip petals')
  await toggle.click()
  await expect(stage(page)).toHaveAttribute('data-marked-pixels', '0')
  await expect(page.locator('[data-demo-controls] .note')).toBeHidden()
})

test('picking an in-gamut colour removes the arrow from the colour map', async ({ page }) => {
  await blueAndGrey(page)
  await page.goto('./step/gamut-map/')
  const photograph = stage(page).locator('.photo-view canvas')
  const plot = stage(page).locator('canvas[data-arrow]')
  await expect(photograph).toHaveAttribute('width', '60')
  const picker = stage(page).getByRole('application')
  const bounds = await picker.boundingBox()
  if (!bounds) throw new Error('Photo picker has no bounds')
  await picker.click({ position: { x: bounds.width / 4, y: bounds.height / 2 } })
  await expect(plot).toHaveAttribute('data-arrow', 'true')
  await picker.click({ position: { x: bounds.width * 3 / 4, y: bounds.height / 2 } })
  await expect(plot).toHaveAttribute('data-arrow', 'false')
})

test('the paper-beyond-screen map hatches a region in neutral grey', async ({ page }) => {
  await page.goto('./step/and-vice-versa/')
  const plot = stage(page).locator('canvas[data-hatched-pixels]')
  await expect.poll(async () => Number(await plot.getAttribute('data-hatched-pixels'))).toBeGreaterThan(0)
  const grey = await plot.evaluate((canvas: HTMLCanvasElement) => {
    const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] === 156 && pixels[i + 1] === 156 && pixels[i + 2] === 156) return true
    }
    return false
  })
  expect(grey).toBe(true)
})

test('changing intent keeps the screen strip and changes the print strip', async ({ page }) => {
  await page.goto('./step/rendering-intents/')
  const canvases = stage(page).locator('canvas')
  await expect(stage(page)).toHaveAttribute('data-intent', 'relative')
  const screen = await pixel(canvases.nth(0), 515, 30)
  const relative = await pixel(canvases.nth(1), 515, 30)
  await option(page, 'perceptual').click()
  await expect(stage(page)).toHaveAttribute('data-intent', 'perceptual')
  expect(await pixel(canvases.nth(0), 515, 30)).toEqual(screen)
  expect(await pixel(canvases.nth(1), 515, 30)).not.toEqual(relative)
})
