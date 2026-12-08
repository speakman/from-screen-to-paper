import { expect, test } from '@playwright/test'

const base = '/from-screen-to-paper/'

test('the start page is served under the base path', async ({ page }) => {
  const consoleErrors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  page.on('pageerror', (error) => consoleErrors.push(error.message))

  const stylesAndScripts: string[] = []
  page.on('request', (request) => {
    if (['stylesheet', 'script'].includes(request.resourceType())) {
      stylesAndScripts.push(request.url())
    }
  })

  const response = await page.goto('./')
  expect(response?.status()).toBe(200)
  expect(new URL(page.url()).pathname).toBe(base)

  await expect(page.locator('html')).toHaveAttribute('lang', /.+/)

  for (const url of stylesAndScripts) {
    expect(new URL(url).pathname.startsWith(base), url).toBe(true)
  }

  expect(consoleErrors).toEqual([])
})
