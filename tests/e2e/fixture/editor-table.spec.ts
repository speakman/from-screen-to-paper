import { expect, test } from '@playwright/test'

test('editor table shows the checked month, menu paths and caveats in both languages', async ({ page }) => {
  await page.goto('./step/three/?lang=sv')
  const table = page.locator('.editor-table')
  await expect(table).toContainText('2026-12')
  await table.getByText('Editor One', { exact: true }).filter({ visible: true }).click()
  await expect(table.getByText('Visa > Provfärger', { exact: true })).toBeVisible()
  await expect(table.getByText('Ett förbehåll.', { exact: true })).toBeVisible()
  await page.locator('[data-set-lang=en]').click()
  await expect(table.getByText('View > Proof Colors', { exact: true })).toBeVisible()
  await expect(table.getByText('A caveat.', { exact: true })).toBeVisible()
  await expect(table.getByText('Tool Three', { exact: true }).filter({ visible: true })).toBeVisible()
})
