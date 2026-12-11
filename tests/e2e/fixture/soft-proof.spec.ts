// The soft-proof demonstration on the test blocks (white, mid-grey and black,
// 600 × 400, each block a third of the width), whose pixels are known: the
// screen shows the file unchanged; the print on lustre paper with paper-white
// simulation off puts the file's white on the screen's white, and with it on
// puts it on the paper's white, in its own tint, at the stored level.
import { execFileSync } from 'node:child_process'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { luminance, type Vec3 } from '../../../src/colour/spaces'
import { srgbEncode } from '../../../src/colour/transfer'
import { STORAGE_KEY } from '../../../src/lib/store'
import { demoTexts } from './languages'
import { overflowProblems } from './overflow'

const messages = demoTexts('tests/fixtures/content/steps/soft-proof.yaml')

const stepPath = './step/soft-proof/'
const controls = (page: Page) => page.locator('[data-demo-controls]')
const photo = (page: Page) => page.locator('demo-host .photo-view canvas')
const option = (page: Page, id: string) => controls(page).locator(`[data-option="${id}"]`)
const toggle = (page: Page) => controls(page).getByRole('switch', { name: messages['paper-white']!.sv })
const note = (page: Page, key: string) => controls(page).locator('p.note', { hasText: messages[key]!.sv })
const label = (page: Page) => page.locator('.work .simulation-label')
const stage = (page: Page) => page.locator('demo-host .demo-stage')

/** The full file's width: the view has drawn the full photograph. */
const FULL_WIDTH = 600
const LEVEL = 0.4

async function storePaperTest(page: Page, level: number, brighterThanScreen = false): Promise<void> {
  const state = { visited: [], paperTest: { level, brighterThanScreen, takenAt: '2026-12-09T00:00:00.000Z' } }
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

async function setPaperWhite(page: Page, on: boolean): Promise<void> {
  if ((await toggle(page).getAttribute('aria-checked')) !== String(on)) await toggle(page).click()
  await expect(toggle(page)).toHaveAttribute('aria-checked', String(on))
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

const decode = (byte: number) => {
  const e = byte / 255
  return e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4
}
const luminanceOf = (bytes: number[]) => luminance(bytes.map(decode) as Vec3)

/** Linear sRGB of each paper's bare white and full black, from the print model: under the lamp at the level, and adapted to the paper at level 1. */
const ends = (level: number, adaptation: string) =>
  JSON.parse(execFileSync('node_modules/.bin/tsx', ['tests/e2e/fixture/print-ends.ts', String(level), adaptation], { encoding: 'utf8' })) as Record<
    string,
    { white: Vec3; black: Vec3 }
  >
const underLamp = ends(LEVEL, 'lamp').lustre!
const adaptedToPaper = ends(1, 'paper').lustre!

const toBytes = (linear: Vec3) => linear.map((v) => Math.round(255 * srgbEncode(Math.min(1, Math.max(0, v)))))

function expectBytesNear(actual: number[], expected: number[], what: string): void {
  for (let c = 0; c < 3; c++) expect(Math.abs(actual[c]! - expected[c]!), `${what} channel ${c}: ${actual} against ${expected}`).toBeLessThanOrEqual(1)
}

test.use({ locale: 'sv-SE' })

test("the screen view is the photograph's own pixels", async ({ page }) => {
  await open(page)
  // The file decoded by the same browser, drawn at its own size, against every pixel of the view.
  const differences = await photo(page).evaluate(async (c: HTMLCanvasElement) => {
    const bitmap = await createImageBitmap(await (await fetch('../../photos/test-blocks.jpg')).blob())
    const own = document.createElement('canvas')
    own.width = bitmap.width
    own.height = bitmap.height
    const ctx = own.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    const expected = ctx.getImageData(0, 0, own.width, own.height).data
    const shown = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let differing = 0
    for (let i = 0; i < expected.length; i++) if (expected[i] !== shown[i]) differing++
    return { size: [own.width, own.height, c.width, c.height], differing }
  })
  expect(differences).toEqual({ size: [600, 400, 600, 400], differing: 0 })
})

test("without paper white the print's white is the screen's white and its black the paper's; nothing goes beyond the screen", async ({ page }) => {
  await storePaperTest(page, 0.99)
  await open(page)
  await choose(page, 'print')
  await setPaperWhite(page, false)
  const white = await blockColour(photo(page), 0)
  expectBytesNear(white, [255, 255, 255], 'white')
  expectBytesNear(await blockColour(photo(page), 2), toBytes(adaptedToPaper.black), 'black')
  // A match near the screen's white makes no difference here: the level is the screen's.
  await expect(stage(page)).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'too-bright')).toBeHidden()
})

test("with paper white simulated and a stored level of 0.4, the print's white is the paper's, at that level and bluish", async ({ page }) => {
  await storePaperTest(page, LEVEL)
  await open(page)
  await choose(page, 'print')
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'true')
  const white = await blockColour(photo(page), 0)
  expect(Math.abs(luminanceOf(white) - LEVEL), `luminance of ${white}`).toBeLessThanOrEqual(0.02)
  expect(white[2]!, `${white}`).toBeGreaterThanOrEqual(white[0]!)
  expectBytesNear(white, toBytes(underLamp.white), 'white')
  expectBytesNear(await blockColour(photo(page), 2), toBytes(underLamp.black), 'black')
  // Turned off, the white goes back to the screen's; turned on again, to the paper's.
  await setPaperWhite(page, false)
  expectBytesNear(await blockColour(photo(page), 0), [255, 255, 255], 'white without paper white')
  await setPaperWhite(page, true)
  expectBytesNear(await blockColour(photo(page), 0), toBytes(underLamp.white), 'white with paper white again')
})

test('the simulation label shows in the print view only, with paper white simulated or not', async ({ page }) => {
  await open(page)
  await expect(label(page)).toBeHidden()
  await choose(page, 'print')
  await expect(label(page)).toBeVisible()
  await setPaperWhite(page, false)
  await expect(label(page)).toBeVisible()
  await choose(page, 'screen')
  await expect(label(page)).toBeHidden()
})

test('without a stored paper test the print view notes the assumed level while paper white is simulated', async ({ page }) => {
  await open(page)
  await expect(note(page, 'assumed')).toBeHidden()
  await choose(page, 'print')
  await expect(note(page, 'assumed')).toBeVisible()
  await expect(note(page, 'lower-bound')).toBeHidden()
  await setPaperWhite(page, false)
  await expect(note(page, 'assumed')).toBeHidden()
  await setPaperWhite(page, true)
  await choose(page, 'screen')
  await expect(note(page, 'assumed')).toBeHidden()
})

test('with paper brighter than the screen the print view notes the lower bound and stays within the screen', async ({ page }) => {
  await storePaperTest(page, 1, true)
  await open(page)
  await expect(note(page, 'lower-bound')).toBeHidden()
  await choose(page, 'print')
  await expect(note(page, 'lower-bound')).toBeVisible()
  await expect(note(page, 'assumed')).toBeHidden()
  await expect(stage(page)).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'too-bright')).toBeHidden()
})

test('with a match near the screen white, the white block goes beyond the screen with paper white simulated: noted and said once per entry; without paper white it is within the screen', async ({ page }) => {
  await storePaperTest(page, 0.99)
  await open(page)
  await page.evaluate(() => {
    const w = window as unknown as { announced: number }
    w.announced = 0
    new MutationObserver((records) => {
      for (const record of records) if (record.addedNodes.length > 0) w.announced++
    }).observe(document.querySelector('demo-host [aria-live="polite"]')!, { childList: true })
  })
  const announced = () => page.evaluate(() => (window as unknown as { announced: number }).announced)
  await choose(page, 'print')
  await expect(stage(page)).toHaveAttribute('data-over-range', 'true')
  await expect(note(page, 'too-bright')).toBeVisible()
  const live = page.locator('demo-host [aria-live="polite"]')
  await expect(live).toHaveText(`${messages['result.saved']!.sv} ${messages['too-bright']!.sv}`)
  expect(await announced()).toBe(1)
  await setPaperWhite(page, false)
  await expect(stage(page)).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'too-bright')).toBeHidden()
  await setPaperWhite(page, true)
  await expect(stage(page)).toHaveAttribute('data-over-range', 'true')
  expect(await announced()).toBe(3)
  await choose(page, 'screen')
  await expect(stage(page)).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'too-bright')).toBeHidden()
})

test('the picture stands alone on the surround with at least 12 px of it around', async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    await expect(page.locator('.surround canvas')).toHaveCount(1)
    const surround = (await page.locator('.surround').boundingBox())!
    const picture = (await photo(page).boundingBox())!
    expect(picture.x - surround.x, `${width}: left`).toBeGreaterThanOrEqual(12)
    expect(surround.x + surround.width - (picture.x + picture.width), `${width}: right`).toBeGreaterThanOrEqual(12)
    expect(picture.y - surround.y, `${width}: above`).toBeGreaterThanOrEqual(12)
    expect(surround.y + surround.height - (picture.y + picture.height), `${width}: below`).toBeGreaterThanOrEqual(12)
  }
})

test('with the simulation label showing, nothing is wider than the window at 320 px, in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  for (const lang of ['sv', 'en'] as const) {
    await open(page, `?lang=${lang}`)
    await choose(page, 'print')
    await expect(label(page)).toBeVisible()
    expect(await overflowProblems(page), lang).toEqual([])
  }
})
