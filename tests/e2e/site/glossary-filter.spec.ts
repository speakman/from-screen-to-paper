import { expect, test } from '@playwright/test'
import { countLiveTexts } from '../fixture/live'

test('filters the glossary in the selected language and restores every term on clearing', async ({ page }) => {
  const said = await countLiveTexts(page)
  await page.goto('./glossary/?lang=sv')
  const rows = page.locator('[data-glossary] > li:visible')
  const count = await rows.count()
  const input = page.locator('input[type="search"]')
  await input.fill('luminans')
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toHaveAttribute('id', 'luminance')
  await page.locator('[data-set-lang="en"]').click()
  await expect(rows).toHaveCount(0)
  await expect(page.locator('[data-no-matches]')).toBeVisible()
  await expect.poll(said).toBe(1)
  await input.fill('')
  await expect(rows).toHaveCount(count)
  await expect(page.locator('[data-no-matches]')).toBeEmpty()
})

test('finds course abbreviations in either language', async ({ page }) => {
  await page.goto('./glossary/?lang=sv')
  const rows = page.locator('[data-glossary] > li:visible')
  const input = page.locator('input[type="search"]')
  await input.fill('hdr')
  await expect(rows).toHaveCount(1)
  await expect(rows).toHaveAttribute('id', 'hdr')
  await page.locator('[data-set-lang="en"]').click()
  await expect(rows).toHaveAttribute('id', 'hdr')
  await input.fill('PPI')
  await expect(rows).toHaveCount(1)
  await expect(rows).toHaveAttribute('id', 'pixels-per-inch')
})
