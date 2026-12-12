import { expect, test, type Page } from '@playwright/test'
import { matchAmounts } from '../../../src/demos/metamer-match/demo'
import { greyProblems } from '../fixture/colours'
import { demoTexts, otherLanguageTexts } from '../fixture/languages'

const picture = (page: Page) => page.locator('demo-host canvas')
const readout = (page: Page) => page.locator('[data-demo-controls] output')

test('wavelength changes the approximate patch and keeps its value across languages', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('./step/spectrum/?lang=sv')
  const slider = page.getByRole('slider', { name: 'Våglängd' })
  await expect(slider).toHaveAttribute('min', '380')
  await expect(slider).toHaveAttribute('max', '700')
  await expect(slider).toHaveAttribute('step', '1')
  const patch = () => picture(page).evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(180, 95, 1, 1).data])
  await slider.press('Home')
  expect(await patch()).toEqual([0, 0, 255, 255])
  await slider.press('End')
  expect(await patch()).toEqual([255, 0, 0, 255])
  await slider.fill('580')
  const [r, g, b] = await patch()
  expect(r!).toBeGreaterThanOrEqual(g!)
  expect(g!).toBeGreaterThan(b!)
  await slider.fill('470')
  const blue = await patch()
  expect(blue[2]).toBeGreaterThan(Math.max(blue[0]!, blue[1]!))
  await expect(readout(page)).toHaveText('470 nm')
  await expect(page.locator('article .notice')).toBeVisible()
  await slider.focus()
  await page.locator('button[data-set-lang="en"]').evaluate((button: HTMLButtonElement) => button.click())
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  const englishSlider = page.getByRole('slider', { name: 'Wavelength' })
  await expect(englishSlider).toBeFocused()
  await expect(englishSlider).toHaveValue('470')
  expect(await otherLanguageTexts(page, demoTexts('src/content/steps/spectrum.yaml'))).toEqual([])
  expect(await greyProblems(page)).toEqual([])
  await page.locator('button[data-set-lang="sv"]').evaluate((button: HTMLButtonElement) => button.click())
  await expect(page.locator('html')).toHaveAttribute('lang', 'sv')
  await expect(slider).toBeFocused()
  await expect(slider).toHaveValue('470')
  expect(errors).toEqual([])
})

test('the cone response bars have the expected ordering at three wavelengths', async ({ page }) => {
  await page.goto('./step/three-cones/?lang=en')
  const slider = page.getByRole('slider', { name: 'Wavelength' })
  async function responses(nm: number): Promise<number[]> {
    await slider.fill(String(nm))
    const text = await readout(page).nth(1).textContent()
    return [...text!.matchAll(/(\d+)%/g)].map(match => Number(match[1]))
  }
  const [l450, m450, s450] = await responses(450)
  expect(s450!).toBeGreaterThan(Math.max(l450!, m450!))
  const [l540, m540, s540] = await responses(540)
  expect(m540!).toBeGreaterThanOrEqual(l540!)
  expect(l540!).toBeGreaterThan(s540!)
  const [l620, m620, s620] = await responses(620)
  expect(l620!).toBeGreaterThan(Math.max(m620!, s620!))
})

test('matching cone responses get a check mark while the spectrum curves remain different', async ({ page }) => {
  await page.goto('./step/metamers/?lang=en')
  await page.getByRole('slider', { name: 'Red light' }).fill(matchAmounts[0].toFixed(1))
  await page.getByRole('slider', { name: 'Green light' }).fill(matchAmounts[1].toFixed(1))
  await expect(readout(page)).toContainText('✓ Match')
  const equal = await picture(page).evaluate((c: HTMLCanvasElement) => {
    const context = c.getContext('2d')!
    const left = context.getImageData(4, 161, 170, 91).data
    const right = context.getImageData(186, 161, 170, 91).data
    return left.every((value, i) => value === right[i])
  })
  expect(equal).toBe(false)
  expect(await greyProblems(page)).toEqual([])
})

test('the wider preset covers more and a corner moves with keys and a pointer', async ({ page }) => {
  await page.goto('./step/almost-all/?lang=en')
  const share = async () => parseFloat((await readout(page).textContent())!)
  const srgb = await share()
  expect(srgb).toBeGreaterThan(30)
  expect(srgb).toBeLessThan(40)
  await page.getByRole('radio', { name: 'Wide-gamut display (P3)' }).click()
  const p3 = await share()
  expect(p3).toBeGreaterThan(srgb)
  const diagram = picture(page)
  await diagram.focus()
  await diagram.press('ArrowLeft')
  expect(await share()).not.toBe(p3)
  const before = await share()
  await diagram.click({ position: { x: 70, y: 120 } })
  expect(await share()).not.toBe(before)
})

test('a tap on the spectrum track updates the wavelength readout', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'Touch WebKit regression')
  await page.goto('./step/spectrum/?lang=sv')
  const track = page.getByRole('slider')
  await expect(track).toBeVisible()
  const before = await track.inputValue()
  const box = (await track.boundingBox())!
  await track.tap({ position: { x: box.width * 0.2, y: box.height / 2 } })
  await expect(track).not.toHaveValue(before)
  await expect(readout(page)).toHaveText(`${await track.inputValue()} nm`)
})
