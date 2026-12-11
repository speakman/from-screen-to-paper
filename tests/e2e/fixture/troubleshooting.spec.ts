import { expect, test } from '@playwright/test'

test('the symptom walk keeps its language and returns from its last step', async ({ page }) => {
  await page.goto('./troubleshooting/sample/')
  await page.locator('.walk').click()
  await expect(page).toHaveURL(/step\/one\/\?via=sample$/)
  await expect(page.locator('.place')).toContainText('1')
  await page.goto('./step/one/?via=sample&lang=en')
  await page.locator('[data-set-lang="sv"]').click()
  await page.locator('.step-nav [rel="next"]').click()
  await expect(page).toHaveURL(/step\/two\/\?via=sample&lang=sv$/)
  await expect(page.locator('.place')).toContainText('2 av 2')
  await page.locator('.step-nav [rel="next"]').click()
  await expect(page).toHaveURL(/troubleshooting\/sample\/\?lang=sv$/)
  await page.goto('./step/one/?via=missing')
  await expect(page.locator('.place [data-route-title]')).toHaveCount(0)
  await expect(page.locator('.step-nav [rel="next"]')).toHaveAttribute('href', /step\/two\/$/)
})
