import { expect, test, type Locator, type Page } from '@playwright/test'
import sharp from 'sharp'
import { srgbDecode } from '../../../src/colour/transfer'

test.use({ locale: 'sv-SE' })

const width = 40
const height = 10
const open = (page: Page, step: string) => page.goto(`./step/${step}/?lang=sv`)
const image = (page: Page) => page.locator('[data-stage] .photo-view canvas')
const picker = (page: Page) => page.locator('[data-stage] .photo-pick')
const controls = (page: Page) => page.locator('[data-demo-controls]')
const readout = (page: Page) => controls(page).locator('output')

/** An exact-pixel image overrides the normal JPEG response, using the same view and decoder. */
async function useBands(page: Page, name: string, bands: readonly (readonly number[])[]): Promise<void> {
  const values = Buffer.alloc(width * height * 3)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      values.set(bands[Math.floor(x * bands.length / width)]!, 3 * (y * width + x))
    }
  }
  const body = await sharp(values, { raw: { width, height, channels: 3 } }).png().toBuffer()
  await page.route(`**/photos/${name}.jpg`, (route) => route.fulfill({ contentType: 'image/png', body }))
}

function sample(view: Locator, x: number): Promise<number[]> {
  return view.evaluate((element, column) =>
    Array.from((element as HTMLCanvasElement).getContext('2d')!.getImageData(column, 5, 1, 1).data).slice(0, 3), x)
}

async function pick(page: Page, x: number, hasTouch: boolean): Promise<void> {
  const point = picker(page)
  const bounds = await point.boundingBox()
  const options = { position: { x: (x + 0.5) * bounds!.width / width, y: bounds!.height / 2 } }
  await (hasTouch ? point.tap(options) : point.click(options))
}

test('photo sampling names the exact bin and one stop doubles the unclipped linear value', async ({ page, hasTouch }) => {
  await useBands(page, 'snow', [[0, 0, 0], [10, 10, 10], [60, 60, 60], [60, 60, 60]])
  await open(page, 'histogram')
  const photo = image(page)
  await expect(photo).toHaveJSProperty('width', width)
  const exposure = controls(page).getByRole('slider')
  for (let i = 0; i < 4; i++) await exposure.press('ArrowRight')
  const [red] = await sample(photo, 35)
  expect(srgbDecode(red! / 255)).toBeCloseTo(2 * srgbDecode(60 / 255), 3)
  await pick(page, 35, hasTouch)
  await expect(readout(page)).toHaveText(`Ton ${red} har 200 pixlar.`)
  const graph = page.locator('[data-stage]').getByRole('slider', { name: /histogrammet/ })
  await expect(graph).toHaveAttribute('aria-valuenow', String(red))
  await graph.press('Home')
  await expect(readout(page)).toHaveText('Ton 0 har 100 pixlar.')
  const [markRed, markGreen, markBlue] = await sample(photo, 5)
  expect(markRed!).toBeGreaterThan(markGreen!)
  expect(markGreen!).toBeGreaterThan(markBlue!)
})

test('the warning marks fully clipped pixels and keeps samples with one unequal channel unchanged', async ({ page }) => {
  await useBands(page, 'snow', [[0, 0, 0], [255, 255, 255], [255, 254, 255], [1, 0, 0]])
  await open(page, 'clipping')
  const photo = image(page)
  await expect(photo).toHaveJSProperty('width', width)
  await controls(page).getByRole('switch', { name: 'Visa klippning' }).click()
  expect(await sample(photo, 5)).toEqual([39, 89, 255])
  expect(await sample(photo, 15)).toEqual([255, 39, 39])
  expect(await sample(photo, 25)).toEqual([255, 254, 255])
  expect(await sample(photo, 35)).toEqual([1, 0, 0])
  await expect(readout(page)).toContainText('100 helt svarta pixlar och 100 helt vita pixlar.')
})

test('a shadow lift takes the darkest available test pixels outside the matte band', async ({ page }) => {
  await useBands(page, 'forest-path', [[10, 10, 10], [60, 60, 60]])
  await open(page, 'shadows-in-print')
  await expect(image(page)).toHaveJSProperty('width', width)
  await expect(readout(page)).toContainText('från 0 till 28')
  const lift = controls(page).getByRole('slider')
  await lift.press('ArrowRight')
  await expect(readout(page)).toContainText('50,0 % av pixlarna')
  await lift.press('End')
  await expect(readout(page)).toContainText('0,0 % av pixlarna')
})

test('the eyedropper distinguishes equal channel values and a dominant red channel', async ({ page, hasTouch }) => {
  await useBands(page, 'hands', [[120, 120, 120], [130, 120, 110]])
  await open(page, 'eyedropper')
  await expect(image(page)).toHaveJSProperty('width', width)
  await pick(page, 5, hasTouch)
  await expect(readout(page)).toHaveText('R 120, G 120, B 120. Lika kanalvärden')
  await pick(page, 25, hasTouch)
  await expect(readout(page)).toHaveText('R 130, G 120, B 110. Rött har högst värde')
})
