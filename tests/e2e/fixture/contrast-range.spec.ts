// The contrast-range demonstration on the test blocks (white, mid-grey and
// black, 600 × 400, each block a third of the width), whose pixels are known:
// the screen shows the file unchanged, a paper puts the file's white on the
// paper's white and its black on the paper's black at the stored level, and
// the wedge under the picture is drawn through the same map.
import { execFileSync } from 'node:child_process'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { luminance, type Vec3 } from '../../../src/colour/spaces'
import { srgbEncode } from '../../../src/colour/transfer'
import { STORAGE_KEY } from '../../../src/lib/store'
import { demoTexts, otherLanguageTexts } from './languages'
import { overflowProblems } from './overflow'

const messages = demoTexts('tests/fixtures/content/steps/contrast-range.yaml')

const stepPath = './step/contrast-range/'
const controls = (page: Page) => page.locator('[data-demo-controls]')
const photo = (page: Page) => page.locator('demo-host .photo-view canvas')
const wedge = (page: Page) => page.locator('demo-host canvas.wedge')
const option = (page: Page, id: string) => controls(page).locator(`[data-option="${id}"]`)
const note = (page: Page, key: string) => controls(page).locator('p.note', { hasText: messages[key]!.sv })
const label = (page: Page) => page.locator('.work .simulation-label')

/** The full file's width: the view has drawn the full photograph. */
const FULL_WIDTH = 600
const LEVEL = 0.4

async function storePaperTest(page: Page, level: number): Promise<void> {
  const state = { visited: [], paperTest: { level, brighterThanScreen: false, takenAt: '2026-12-09T00:00:00.000Z' } }
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, JSON.stringify(state)] as const)
}

/** Opens the step and waits until the picture shows the full file. */
async function open(page: Page, query = ''): Promise<void> {
  await page.goto(`${stepPath}${query}`)
  await expect(photo(page)).toHaveCount(1)
  await expect.poll(() => photo(page).evaluate((c: HTMLCanvasElement) => c.width)).toBe(FULL_WIDTH)
}

async function choose(page: Page, id: string): Promise<void> {
  await option(page, id).click()
  await expect(option(page, id)).toHaveAttribute('aria-checked', 'true')
}

/** The most frequent colour, as bytes, in the middle of block `block` (0 white, 1 grey, 2 black), clear of its edges. */
function blockColour(canvas: Locator, block: number): Promise<number[]> {
  return canvas.evaluate((c: HTMLCanvasElement, block) => {
    const third = c.width / 3
    const { data } = c.getContext('2d')!.getImageData(Math.round(third * block + third * 0.25), Math.round(c.height * 0.25), Math.round(third * 0.5), Math.round(c.height * 0.5))
    const counts = new Map<number, number>()
    for (let i = 0; i < data.length; i += 4) {
      const key = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const [mode] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]!
    return [(mode >> 16) & 255, (mode >> 8) & 255, mode & 255]
  }, block)
}

/** The colour, as bytes, at the middle of patch `patch` of the wedge's eleven. */
function patchColour(canvas: Locator, patch: number): Promise<number[]> {
  return canvas.evaluate((c: HTMLCanvasElement, patch) => {
    const x = Math.floor(((patch + 0.5) * c.width) / 11)
    const { data } = c.getContext('2d')!.getImageData(x, Math.floor(c.height / 2), 1, 1)
    return [data[0]!, data[1]!, data[2]!]
  }, patch)
}

const decode = (byte: number) => {
  const e = byte / 255
  return e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4
}
const luminanceOf = (bytes: number[]) => luminance(bytes.map(decode) as Vec3)

/** Linear sRGB of each paper's bare white and full black at the level, from the print model. */
const ends = JSON.parse(execFileSync('node_modules/.bin/tsx', ['tests/e2e/fixture/print-ends.ts', String(LEVEL)], { encoding: 'utf8' })) as Record<
  string,
  { white: Vec3; black: Vec3 }
>

/** The bytes the print model gives for the bare paper or its full black on `id`, under the reference light, at the level. */
function expectedBytes(id: string, end: 'white' | 'black'): number[] {
  return ends[id]![end].map((v) => Math.round(255 * srgbEncode(Math.min(1, Math.max(0, v)))))
}

function expectBytesNear(actual: number[], expected: number[], what: string): void {
  for (let c = 0; c < 3; c++) expect(Math.abs(actual[c]! - expected[c]!), `${what} channel ${c}: ${actual} against ${expected}`).toBeLessThanOrEqual(1)
}

test.use({ locale: 'sv-SE' })

test("the screen shows the file unchanged; a paper puts its white on the paper's white and its black on the paper's black", async ({ page }) => {
  await storePaperTest(page, LEVEL)
  await open(page)
  expect(await blockColour(photo(page), 0)).toEqual([255, 255, 255])
  const screenBlack = await blockColour(photo(page), 2)
  expect(screenBlack).toEqual([0, 0, 0])

  const blacks: Record<string, number> = { screen: luminanceOf(screenBlack) }
  for (const id of ['glossy', 'matte'] as const) {
    await choose(page, id)
    const white = await blockColour(photo(page), 0)
    expectBytesNear(white, expectedBytes(id, 'white'), `${id} white`)
    // The bare paper's luminance is the level, in linear light.
    expect(luminanceOf(white) / LEVEL, `${id} white`).toBeGreaterThanOrEqual(0.98)
    expect(luminanceOf(white) / LEVEL, `${id} white`).toBeLessThanOrEqual(1.02)
    const black = await blockColour(photo(page), 2)
    expectBytesNear(black, expectedBytes(id, 'black'), `${id} black`)
    blacks[id] = luminanceOf(black)
  }
  expect(blacks.glossy!).toBeGreaterThan(blacks.screen!)
  expect(blacks.matte!).toBeGreaterThan(blacks.glossy!)

  await choose(page, 'screen')
  expect(await blockColour(photo(page), 0)).toEqual([255, 255, 255])
  expect(await blockColour(photo(page), 2)).toEqual([0, 0, 0])
})

test("the wedge's darkest patch is the picture's black in every view, and lighter on matte than on glossy", async ({ page }) => {
  await storePaperTest(page, LEVEL)
  await open(page)
  const darkest: Record<string, number[]> = {}
  for (const id of ['screen', 'glossy', 'matte'] as const) {
    if (id !== 'screen') await choose(page, id)
    darkest[id] = await patchColour(wedge(page), 0)
    expect(darkest[id], id).toEqual(await blockColour(photo(page), 2))
    // Darkest first: every patch is lighter than the one before it, or as light.
    const patches: number[] = []
    for (let i = 0; i < 11; i++) patches.push(luminanceOf(await patchColour(wedge(page), i)))
    for (let i = 1; i < 11; i++) expect(patches[i]!, `${id} patch ${i}`).toBeGreaterThanOrEqual(patches[i - 1]!)
    expect(patches[10]!, id).toBeGreaterThan(patches[0]!)
    const lightness = patches.map(y => y > (6 / 29) ** 3 ? 116 * Math.cbrt(y) - 16 : (29 / 3) ** 3 * y)
    const count = lightness.slice(1).filter((value, i) => Math.abs(value - lightness[i]!) >= 1).length
    await expect(controls(page).locator('output')).toHaveText(new RegExp(` ${count} av 10\\.$`))
  }
  expect(luminanceOf(darkest.matte!)).toBeGreaterThan(luminanceOf(darkest.glossy!))
})

test('the simulation label and the notes of a print show only while a paper is chosen', async ({ page }) => {
  await open(page)
  const stage = page.locator('demo-host .demo-stage')
  await expect(label(page)).toBeHidden()
  await expect(note(page, 'print.assumed')).toBeHidden()
  await expect(stage).toHaveAttribute('data-over-range', 'false')
  for (const id of ['glossy', 'matte'] as const) {
    await choose(page, id)
    await expect(label(page), id).toBeVisible()
    await expect(note(page, 'print.assumed'), id).toBeVisible()
    await expect(note(page, 'print.lower-bound'), id).toBeHidden()
    await expect(note(page, 'print.too-bright'), id).toBeHidden()
  }
  await choose(page, 'screen')
  await expect(label(page)).toBeHidden()
  await expect(note(page, 'print.assumed')).toBeHidden()
})

test('with a match near the screen white, a paper goes beyond the screen, hatched and so noted; the screen does not', async ({ page }) => {
  await storePaperTest(page, 0.99)
  await open(page)
  const stage = page.locator('demo-host .demo-stage')
  await choose(page, 'glossy')
  await expect(stage).toHaveAttribute('data-over-range', 'true')
  await expect(note(page, 'print.too-bright')).toBeVisible()
  // What was announced is not left behind in Swedish after a switch to English, and back.
  for (const lang of ['en', 'sv'] as const) {
    await page.locator(`button[data-set-lang="${lang}"]`).evaluate((button) => (button as HTMLButtonElement).click())
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    expect(await otherLanguageTexts(page, messages), lang).toEqual([])
  }
  await choose(page, 'screen')
  await expect(stage).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'print.too-bright')).toBeHidden()
})

test('the picture and the wedge under it stand on one surround, each with at least 12 px of it around, the wedge as wide as the picture', async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    const surround = (await page.locator('.surround').boundingBox())!
    const picture = (await photo(page).boundingBox())!
    const strip = (await wedge(page).boundingBox())!
    expect(picture.x - surround.x, `${width}: left`).toBeGreaterThanOrEqual(12)
    expect(surround.x + surround.width - (picture.x + picture.width), `${width}: right`).toBeGreaterThanOrEqual(12)
    expect(picture.y - surround.y, `${width}: above`).toBeGreaterThanOrEqual(12)
    expect(strip.y - (picture.y + picture.height), `${width}: between`).toBeGreaterThanOrEqual(12)
    expect(surround.y + surround.height - (strip.y + strip.height), `${width}: below`).toBeGreaterThanOrEqual(12)
    expect(Math.abs(strip.x - picture.x), `${width}: same left edge`).toBeLessThan(1)
    expect(Math.abs(strip.width - picture.width), `${width}: same width`).toBeLessThan(1)
    // Each patch is wider than 20 px, even on the narrowest phone.
    expect(strip.width / 11, `${width}: patch width`).toBeGreaterThan(20)
    await expect(wedge(page)).toHaveAttribute('role', 'img')
    await expect(wedge(page)).toHaveAttribute('aria-label', messages['wedge']!.sv)
  }
})

test('with the simulation label showing, nothing is wider than the window at 320 px, in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  for (const lang of ['sv', 'en'] as const) {
    await open(page, `?lang=${lang}`)
    await choose(page, 'matte')
    await expect(label(page)).toBeVisible()
    expect(await overflowProblems(page), lang).toEqual([])
  }
})
