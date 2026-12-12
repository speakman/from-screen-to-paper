import { expect, test, type Page } from '@playwright/test'
import { greyProblems } from '../fixture/colours'
import { demoTexts, otherLanguageTexts } from '../fixture/languages'

const readout = (page: Page) => page.locator('[data-demo-controls] output')

test('the same numbers occupy three distinct Lab points', async ({ page }) => {
  await page.goto('./step/same-numbers/?lang=en')
  await expect(readout(page)).toContainText('61.60')
  await page.getByRole('radio', { name: 'Adobe RGB' }).click()
  await expect(readout(page)).toContainText('71.68')
  await page.getByRole('radio', { name: 'Display P3' }).click()
  await expect(readout(page)).toContainText('72.62')
  await page.locator('details.more summary').click()
  const samples = page.locator('.red-samples')
  await expect(samples.locator('.srgb')).toHaveCSS('background-color', 'rgb(255, 0, 0)')
  await expect(samples.locator('.p3')).toHaveCSS('background-color', 'color(display-p3 1 0 0)')
  expect((await greyProblems(page)).filter(problem => !problem.includes('class="srgb"') && !problem.includes('class="p3"'))).toEqual([])
})

test('choosing a space moves the point and survives a language change', async ({ page }) => {
  await page.goto('./step/colour-space/?lang=sv')
  await page.getByRole('radio', { name: 'Display P3' }).click()
  await expect(readout(page)).toContainText('72,62')
  await page.locator('button[data-set-lang="en"]').evaluate((button: HTMLButtonElement) => button.click())
  await expect(page.getByRole('radio', { name: 'Display P3' })).toHaveAttribute('aria-checked', 'true')
  await expect(readout(page)).toContainText('72.62')
  expect(await otherLanguageTexts(page, demoTexts('src/content/steps/colour-space.yaml'))).toEqual([])
})

test('Adobe RGB with or without the tag retains the same file numbers', async ({ page }) => {
  await page.goto('./step/embedded-profile/?lang=en')
  await expect(readout(page)).toContainText(/^R \d+/)
  const values = await readout(page).textContent()
  const rendered = () => page.locator('demo-host canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const correct = await rendered()
  await page.getByRole('radio', { name: 'Adobe RGB read as sRGB', exact: true }).click()
  await expect(readout(page)).toHaveText(values!)
  await expect(page.locator('demo-host [aria-live="polite"]')).toContainText('colours look duller')
  expect(await rendered()).not.toBe(correct)
})

test('profile links are selectable by keyboard and the paper choice updates the lab link', async ({ page }) => {
  await page.goto('./step/profile-chain/?lang=en')
  const first = page.getByRole('radio', { name: 'Camera processing' })
  await first.focus()
  await first.press('ArrowRight')
  const screen = page.getByRole('radio', { name: 'Display profile' })
  await expect(screen).toBeFocused()
  await screen.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Lab profile' })).toBeFocused()
  await expect(page.locator('[data-link="lab"][data-highlighted]')).toBeVisible()
  await page.goto('./step/lab-profile/?lang=en')
  await expect(page.locator('[data-link="lab"][data-highlighted]')).toContainText('Glossy paper profile')
  await page.getByRole('radio', { name: 'Matte' }).click()
  await expect(page.locator('[data-link="lab"][data-highlighted]')).toContainText('Matte paper profile')
})
