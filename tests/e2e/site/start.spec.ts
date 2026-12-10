// The start page of the real course: what it is and for whom, the two doors,
// the photograph, the contents with the steps written so far, and the link
// back to the last step visited.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { parse } from 'yaml'
import { minTarget } from '../fixture/geometry'
import { continueLink, courseDoor, heroPhoto, langButton, shown, startPageChecks, ui } from '../fixture/start-checks'

type Bilingual = { sv: string; en: string }
const content = (path: string) => parse(readFileSync(`src/content/${path}`, 'utf8'))
const photo = content('photos/forest-path.yaml') as { width: number; height: number; alt: Bilingual }
const paperTest = (content('steps/paper-test.yaml') as { title: Bilingual }).title
const roomLight = (content('steps/room-light.yaml') as { title: Bilingual }).title
const contrastRange = (content('steps/contrast-range.yaml') as { title: Bilingual }).title
const softProof = (content('steps/soft-proof.yaml') as { title: Bilingual }).title

const base = '/from-screen-to-paper/'
// Every module of parts A to C by its number, in course order.
const numbers = ['A1', 'A2', 'A3', 'B4', 'B5', 'B6', 'B7', 'C8', 'C9', 'C10', 'C11']

test.use({ locale: 'sv-SE' })

startPageChecks()

test('says what the course is and for whom', async ({ page }) => {
  await page.goto('./')
  for (const key of ['start.kicker', 'start.promise', 'start.audience']) await expect(shown(page, key, 'sv'), key).toBeVisible()
})

test('the course door is one link to the first step', async ({ page }) => {
  await page.goto('./')
  await expect(courseDoor(page)).toHaveAttribute('href', `${base}step/before-you-start/`)
  await expect(courseDoor(page)).toContainText(ui['start.learn']!.sv)
  // Named by its heading and its button text only, in the language shown.
  await expect(courseDoor(page)).toHaveAccessibleName(`${ui['start.learn']!.sv} ${ui['start.learn.go']!.sv}`)
  await langButton(page, 'en').click()
  await expect(courseDoor(page)).toHaveAccessibleName(`${ui['start.learn']!.en} ${ui['start.learn.go']!.en}`)
  await courseDoor(page).click()
  await expect(page).toHaveURL(new RegExp(`${base}step/before-you-start/$`))
})

test('the troubleshooting door is marked as coming, with no link and nothing to focus', async ({ page }) => {
  await page.goto('./')
  const door = page.locator('.door-problem')
  await expect(door).toBeVisible()
  await expect(door).toContainText(ui['start.problem']!.sv)
  await expect(door).toContainText(ui['state.coming']!.sv)
  expect(await door.evaluate((element) => element.tagName)).not.toBe('A')
  await expect(door).not.toHaveAttribute('tabindex')
  await expect(door).not.toHaveAttribute('aria-disabled')
  await expect(door.locator('a, button, input, select, textarea, [tabindex]')).toHaveCount(0)
})

test('the contents has the preliminary step, three parts and eleven modules in order', async ({ page }) => {
  await page.goto('./')
  const contents = page.locator('.contents')
  const start = contents.locator('.start-steps a')
  await expect(start).toHaveCount(1)
  await expect(start).toHaveAttribute('href', `${base}step/before-you-start/`)

  const headings = contents.locator('.part h3')
  await expect(headings).toHaveCount(3)
  for (const [i, letter] of ['A', 'B', 'C'].entries()) {
    await expect(headings.nth(i)).toContainText(ui[`part.${letter.toLowerCase()}`]!.sv)
    // Named as the course map heads the part.
    const heading = `${ui['part.label']!.sv.replace('{letter}', letter)} · ${ui[`part.${letter.toLowerCase()}`]!.sv}`
    await expect(headings.nth(i)).toHaveAccessibleName(heading)
  }

  const shownNumbers = await contents.locator('.modules > li > .number').allTextContents()
  expect(shownNumbers.map((text) => text.trim())).toEqual(numbers)
})

test('module B4 links to the paper test, the room light and the contrast range, C10 to soft proofing; every module without a ready step is coming', async ({ page }) => {
  await page.goto('./')
  const rows = page.locator('.contents .modules > li')
  await expect(rows).toHaveCount(11)
  for (const row of await rows.all()) {
    const number = (await row.locator('> .number').textContent())!.trim()
    if (number === 'B4') {
      const links = row.getByRole('link')
      await expect(links).toHaveCount(3)
      expect(await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')))).toEqual([
        `${base}step/paper-test/`,
        `${base}step/room-light/`,
        `${base}step/contrast-range/`,
      ])
      await expect(links.first()).toContainText(`4.1 ${paperTest.sv}`, { useInnerText: true })
      await expect(links.nth(1)).toContainText(`4.2 ${roomLight.sv}`, { useInnerText: true })
      await expect(links.last()).toContainText(`4.3 ${contrastRange.sv}`, { useInnerText: true })
      for (const link of await links.all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(minTarget)
    } else if (number === 'C10') {
      const links = row.getByRole('link')
      await expect(links).toHaveCount(1)
      await expect(links).toHaveAttribute('href', `${base}step/soft-proof/`)
      await expect(links).toContainText(`10.1 ${softProof.sv}`, { useInnerText: true })
      expect((await links.boundingBox())!.height).toBeGreaterThanOrEqual(minTarget)
    } else {
      await expect(row.getByRole('link'), number).toHaveCount(0)
      await expect(row, number).toContainText(ui['state.coming']!.sv)
    }
  }
})

test('the photograph has loaded from under the base path, with its size and an alt text in the language shown', async ({ page }) => {
  await page.goto('./')
  const image = heroPhoto(page)
  await expect(image).toHaveCount(1)
  await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  expect(new URL((await image.evaluate((element) => (element as HTMLImageElement).currentSrc))).pathname).toBe(`${base}photos/forest-path.jpg`)
  await expect(image).toHaveAttribute('width', String(photo.width))
  await expect(image).toHaveAttribute('height', String(photo.height))
  await expect(image).toHaveAttribute('alt', photo.alt.sv)
  await langButton(page, 'en').click()
  await expect(image).toHaveAttribute('alt', photo.alt.en)
  await langButton(page, 'sv').click()
  await expect(image).toHaveAttribute('alt', photo.alt.sv)
})

test('offers no continue link before a visit; after the paper test, continues there in either language', async ({ page }) => {
  await page.goto('./')
  await expect(continueLink(page)).toBeHidden()
  await page.goto('./step/paper-test/')
  await page.goto('./')
  const link = continueLink(page)
  await expect(link).toBeVisible()
  await expect(link).toContainText(ui['start.continue']!.sv)
  await expect(link).toContainText(`4.1 ${paperTest.sv}`, { useInnerText: true })
  await expect(link).toHaveAttribute('href', `${base}step/paper-test/`)
  await langButton(page, 'en').click()
  await expect(link).toContainText(`4.1 ${paperTest.en}`, { useInnerText: true })
  await expect(link).toContainText(ui['start.continue']!.en, { useInnerText: true })
  await link.click()
  await expect(page).toHaveURL(new RegExp(`${base}step/paper-test/$`))
})

test('sends no request outside the site', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  const outside: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== origin) outside.push(request.url())
  })
  await page.goto('./')
  await expect.poll(() => heroPhoto(page).evaluate((element) => (element as HTMLImageElement).complete)).toBe(true)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForLoadState('networkidle')
  expect(outside).toEqual([])
})
