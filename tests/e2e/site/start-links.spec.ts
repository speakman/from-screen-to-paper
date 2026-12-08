import { expect, test } from '@playwright/test'
import { brokenInternalLinks } from '../fixture/links'

test('every link on the start page into the site answers 200', async ({ page }) => {
  await page.goto('./')
  expect(await page.locator('a[href]').count()).toBeGreaterThan(0)
  expect(await brokenInternalLinks(page, '/from-screen-to-paper/')).toEqual([])
})
