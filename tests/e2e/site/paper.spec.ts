import { expect, test, type Locator, type Page } from '@playwright/test'
import { luminance, type Vec3 } from '../../../src/colour/spaces'
import { srgbDecode } from '../../../src/colour/transfer'

test.use({ locale: 'sv-SE' })

const open = (page: Page, step: string) => page.goto(`./step/${step}/?lang=sv`)
const controls = (page: Page) => page.locator('[data-demo-controls]')
const canvas = (page: Page) => page.locator('[data-stage] canvas')
const readout = (page: Page) => controls(page).locator('output')

function pixel(view: Locator, x = 20, y = 20): Promise<number[]> {
  return view.evaluate((element, [x, y]) =>
    Array.from((element as HTMLCanvasElement).getContext('2d')!.getImageData(x!, y!, 1, 1).data).slice(0, 3), [x, y])
}

const light = (rgb: number[]) => luminance(rgb.map((byte) => srgbDecode(byte / 255)) as Vec3)

test('at a quarter of the lamp light the drawn print has a quarter of the luminance, while the screen stays the same', async ({ page }) => {
  await open(page, 'paper-does-not-glow')
  const screen = canvas(page).first()
  const print = canvas(page).last()
  const screenBefore = await pixel(screen)
  const full = light(await pixel(print))
  // The assumed paper white is 0.4. The lightest patch reflects about 80% of it.
  expect(full).toBeCloseTo(0.32, 2)
  await controls(page).locator('[data-stop="0.25"]').click()
  expect(light(await pixel(print)) / full).toBeCloseTo(0.25, 2)
  expect(await pixel(screen)).toEqual(screenBefore)
  await controls(page).locator('[data-stop="0"]').click()
  expect(await pixel(print)).toEqual([0, 0, 0])
  expect(await pixel(screen)).toEqual(screenBefore)
  await expect(page.locator('.work .simulation-label')).toBeVisible()
})

test('the cyan slider leaves more of the short-wavelength blue light than the long-wavelength red light', async ({ page }) => {
  await open(page, 'dye-filters')
  const cyan = controls(page).getByRole('slider', { name: 'Cyan' })
  await cyan.focus()
  await cyan.press('End')
  await expect(readout(page)).toHaveText('Blått vid 450 nm: 61 %. Rött vid 640 nm: 4 %.')
  const tint = await pixel(canvas(page), 220, 285)
  expect(tint[0]).toBeLessThan(tint[1]!)
  expect(tint[0]).toBeLessThan(tint[2]!)
  await controls(page).getByRole('slider', { name: 'Magenta' }).press('End')
  await controls(page).getByRole('slider', { name: 'Gult' }).press('End')
  expect(light(await pixel(canvas(page), 220, 285))).toBeLessThan(light(tint))
})

test('each highlight matches its bare paper at zero dye and grows darker with dye', async ({ page }) => {
  await open(page, 'paper-white')
  const bare = canvas(page).first()
  const highlight = canvas(page).last()
  const dye = controls(page).getByRole('slider', { name: 'Färgämne i högdagern' })
  for (const id of ['cool', 'neutral', 'warm']) {
    await controls(page).locator(`[data-option="${id}"]`).click()
    await dye.press('Home')
    const white = await pixel(bare)
    expect(await pixel(highlight)).toEqual(white)
    await dye.press('End')
    expect(light(await pixel(highlight))).toBeLessThan(light(white))
    expect(await pixel(bare)).toEqual(white)
  }
})

test('full dye still reflects light, and the density reading and patch return on reset', async ({ page }) => {
  await open(page, 'black-is-not-black')
  const before = await pixel(canvas(page))
  const add = controls(page).getByRole('button', { name: 'Lägg på färgämne' })
  for (let i = 0; i < 5; i++) await add.click()
  await expect(add).toBeDisabled()
  await expect(readout(page)).toContainText('Reflekterar cirka 0,5 % av ljuset. Densitet 2,29.')
  const black = light(await pixel(canvas(page)))
  expect(black).toBeGreaterThan(0)
  expect(black).toBeLessThan(light(before))
  await controls(page).locator('button.reset').click()
  await expect(add).toBeEnabled()
  expect(await pixel(canvas(page))).toEqual(before)
})

test('each cross-section layer is named, and keyboard and pointer selections show their explanations', async ({ page, hasTouch }) => {
  await open(page, 'how-labs-print')
  const choices = controls(page).getByRole('radio')
  await expect(choices).toHaveCount(7)
  const names = ['Cyanlager', 'Magentalager', 'Gult lager', 'Fotopappersbas', 'Bläck', 'Beläggning', 'Bläckstrålepappersbas']
  for (const [i, name] of names.entries()) {
    await expect(choices.nth(i)).toHaveAccessibleName(name)
    await expect(choices.nth(i)).toHaveAttribute('aria-checked', 'true')
    if (i < names.length - 1) await choices.nth(i).press('ArrowRight')
  }
  await expect(readout(page)).toContainText('ger bläckstråleutskriften stadga')
  const photographic = canvas(page).first()
  const photoBox = (await photographic.boundingBox())!
  const topLayer = { position: { x: photoBox.width / 2, y: photoBox.height / 8 } }
  await (hasTouch ? photographic.tap(topLayer) : photographic.click(topLayer))
  await expect(choices.first()).toHaveAttribute('aria-checked', 'true')
  await expect(readout(page)).toContainText('bildar cyanfärgämne')
  const inkjet = canvas(page).last()
  const box = await inkjet.boundingBox()
  const point = { position: { x: box!.width / 2, y: box!.height / 2 } }
  await (hasTouch ? inkjet.tap(point) : inkjet.click(point))
  await expect(controls(page).getByRole('radio', { name: 'Beläggning' })).toHaveAttribute('aria-checked', 'true')
  await expect(readout(page)).toContainText('tar emot bläcket')
})
