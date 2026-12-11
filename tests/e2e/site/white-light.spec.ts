import { expect, test, type Locator, type Page } from '@playwright/test'

test.use({ locale: 'sv-SE' })

const open = (page: Page, step: string) => page.goto(`./step/${step}/?lang=sv`)
const canvas = (page: Page) => page.locator('[data-stage] canvas')
const controls = (page: Page) => page.locator('[data-demo-controls]')
const choice = (page: Page, id: string) => controls(page).locator(`[data-option="${id}"]`)

function pixel(view: Locator, x: number, y: number): Promise<number[]> {
  return view.evaluate((element, [x, y]) =>
    Array.from((element as HTMLCanvasElement).getContext('2d')!.getImageData(x!, y!, 1, 1).data).slice(0, 3), [x, y])
}

test('the Kelvin slider starts at a neutral display white and moves from yellowish to bluish', async ({ page }) => {
  await open(page, 'kelvin')
  const input = controls(page).getByRole('slider')
  await expect(input).toHaveValue('6504')
  const neutral = await pixel(canvas(page), 20, 20)
  expect(Math.max(...neutral) - Math.min(...neutral)).toBeLessThanOrEqual(1)
  await controls(page).locator('[data-stop="2700"]').click()
  const [r, g, b] = await pixel(canvas(page), 20, 20)
  expect(r!).toBeGreaterThan(g!)
  expect(g!).toBeGreaterThan(b!)
  await input.press('End')
  const [red, , blue] = await pixel(canvas(page), 20, 20)
  expect(blue!).toBeGreaterThan(red!)
})

test('the afterimage is manual with reduced motion, and the comparison patches are pixel-identical', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install()
  await open(page, 'eye-adapts')
  await expect(controls(page).getByRole('button', { name: 'Visa grått' })).toBeVisible()
  const warm = await pixel(canvas(page), 20, 20)
  await page.clock.runFor(21000)
  expect(await pixel(canvas(page), 20, 20)).toEqual(warm)
  await controls(page).getByRole('button', { name: 'Visa grått' }).click()
  expect(await pixel(canvas(page), 20, 20)).toEqual([168, 168, 168])
  await choice(page, 'compare').click()
  expect(await pixel(canvas(page), 80, 90)).toEqual(await pixel(canvas(page), 260, 90))
  expect(await pixel(canvas(page), 20, 20)).not.toEqual(await pixel(canvas(page), 200, 20))
})

test('the afterimage countdown advances once the learner starts it', async ({ page }) => {
  await page.clock.install()
  await open(page, 'eye-adapts')
  await controls(page).getByRole('button', { name: 'Starta nedräkning' }).click()
  await expect(page.locator('[data-stage-caption]')).toContainText('kvar')
  await page.clock.runFor(21000)
  await expect(page.locator('[data-stage-caption]')).toHaveText('Fältet är nu neutralgrått.')
  expect(await pixel(canvas(page), 20, 20)).toEqual([168, 168, 168])
})

test('the grey patch neutralises with the reference setting and after tapping it', async ({ page, hasTouch }) => {
  await open(page, 'white-balance')
  const photo = canvas(page)
  await expect(photo).toHaveJSProperty('width', 1600)
  const patch = () => pixel(photo, 712, 1238)
  const spread = (values: number[]) => Math.max(...values) - Math.min(...values)
  expect(spread(await patch())).toBeLessThanOrEqual(3)
  const temp = controls(page).getByRole('slider', { name: 'Temperatur' })
  await temp.press('End')
  const [hotR, , hotB] = await patch()
  expect(hotR!).toBeGreaterThan(hotB!)
  await temp.press('Home')
  const [coldR, , coldB] = await patch()
  expect(coldB!).toBeGreaterThan(coldR!)
  const picker = page.locator('.photo-pick')
  const pickAt = async (x: number, y: number) => {
    const box = (await picker.boundingBox())!
    const point = { position: { x: (x + 0.5) / 1600 * box.width, y: (y + 0.5) / 1379 * box.height } }
    await (hasTouch ? picker.tap(point) : picker.click(point))
  }
  await pickAt(712, 1238)
  expect(spread(await patch())).toBeLessThanOrEqual(3)
  const greyAfterPick = await patch()
  await temp.press('ArrowRight')
  await temp.press('ArrowLeft')
  expect(await patch()).toEqual(greyAfterPick)

  const redPatch = () => pixel(photo, 715, 1120)
  const redBeforePick = await redPatch()
  const settings = await controls(page).getByRole('slider').evaluateAll(inputs => inputs.map(input => (input as HTMLInputElement).value))
  await pickAt(715, 1120)
  await expect(controls(page).locator('output')).toContainText('Reglagens omfång räcker inte')
  expect(await controls(page).getByRole('slider').evaluateAll(inputs => inputs.map(input => (input as HTMLInputElement).value))).toEqual(settings)
  expect(await redPatch()).toEqual(redBeforePick)
  await temp.press('ArrowRight')
  const redAfterNudge = await redPatch()
  expect(Math.max(...redAfterNudge.map((value, i) => Math.abs(value - redBeforePick[i]!)))).toBeLessThanOrEqual(2)
  await expect(controls(page).locator('output')).toContainText('R ')
  await controls(page).getByRole('button', { name: 'Använd den grå referensrutan' }).click()
  expect(spread(await patch())).toBeLessThanOrEqual(3)
  const marker = await picker.locator('.photo-marker').evaluate(marker => {
    const { left, top } = (marker as HTMLElement).style
    return [parseFloat(left), parseFloat(top)]
  })
  expect(marker[0]).toBeCloseTo(712.5 / 1600 * 100)
  expect(marker[1]).toBeCloseTo(1238.5 / 1379 * 100)
})

test('changing the red hue leaves the two lighting examples alone', async ({ page }) => {
  await open(page, 'two-kinds-of-warm')
  const colours = () => pixel(canvas(page).first(), 20, 20)
  const reference = () => canvas(page).last().evaluate((element) => (element as HTMLCanvasElement).toDataURL())
  const paperBefore = await reference()
  const range = controls(page).getByRole('slider')
  const middle = await colours()
  await range.press('Home')
  expect(await colours()).not.toEqual(middle)
  const cool = await colours()
  await range.press('End')
  expect(await colours()).not.toEqual(cool)
  expect(await reference()).toBe(paperBefore)
})

test('the perfect white patch stays neutral in the room and takes on the warm cast beside the screen', async ({ page }) => {
  await open(page, 'viewing-light')
  const white = () => pixel(canvas(page), 130, 140)
  for (const id of ['warm', 'neutral', 'reference', 'led']) {
    await choice(page, id).click()
    await expect(choice(page, id)).toHaveAttribute('aria-checked', 'true')
    const sample = await white()
    expect(Math.max(...sample) - Math.min(...sample)).toBeLessThanOrEqual(1)
  }
  await choice(page, 'warm').click()
  await choice(page, 'screen').click()
  const [r, g, b] = await white()
  expect(r!).toBeGreaterThan(g!)
  expect(g!).toBeGreaterThan(b!)
  await expect(page.locator('.work .simulation-label')).toBeVisible()
})
