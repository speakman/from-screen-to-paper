// The start page of the fixture site: no photograph, a module with a stub
// among its steps, and a stored step that this build does not have.
import { expect, test } from '@playwright/test'
import { STORAGE_KEY } from '../../../src/lib/store'
import { continueLink, courseDoor, startPageChecks } from './start-checks'

const base = '/from-screen-to-paper/'

test.use({ locale: 'sv-SE' })

startPageChecks()

test('renders without a photograph in the hero', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('.hero h1')).toBeVisible()
  await expect(page.locator('.hero figure, .hero img')).toHaveCount(0)
})

test('module alpha counts its written steps and links to its two ready ones', async ({ page }) => {
  await page.goto('./')
  const rows = page.locator('.contents .modules > li')
  // Module alpha, then module demos.
  await expect(rows).toHaveCount(2)
  const row = rows.first()
  await expect(row).toContainText('2 av 3 steg skrivna')
  const links = row.getByRole('link')
  await expect(links).toHaveCount(2)
  expect(await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')))).toEqual([`${base}step/one/`, `${base}step/three/`])
})

test('the course door leads to the first step, and there is no continue link before a visit', async ({ page }) => {
  await page.goto('./')
  await expect(courseDoor(page)).toHaveAttribute('href', `${base}step/intro/`)
  await expect(continueLink(page)).toBeHidden()
})

test('after a visit to two, a stub, continues there', async ({ page }) => {
  await page.goto('./step/two/')
  await page.goto('./')
  await expect(continueLink(page)).toBeVisible()
  await expect(continueLink(page)).toHaveAttribute('href', `${base}step/two/`)
  // Step two is step 2 of module alpha, whose order is 1.
  await expect(continueLink(page)).toContainText('1.2 Två', { useInnerText: true })
})

test('gives no continue link for a stored step that this build does not have', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ lastStep: 'gone', visited: [] })), STORAGE_KEY)
  await page.goto('./')
  await expect(continueLink(page)).toBeHidden()
})

test('checks the stored step again when the page is shown from the back/forward cache', async ({ page }) => {
  await page.goto('./')
  await expect(continueLink(page)).toBeHidden()
  // What a visit to step three in another page leaves behind, then the event a restored page receives.
  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify({ lastStep: 'three', visited: ['three'] }))
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  }, STORAGE_KEY)
  await expect(continueLink(page)).toBeVisible()
  await expect(continueLink(page)).toHaveAttribute('href', `${base}step/three/`)
  await expect(continueLink(page)).toContainText('1.3 Tre', { useInnerText: true })
  await expect(continueLink(page)).not.toContainText('Två', { useInnerText: true })
})
