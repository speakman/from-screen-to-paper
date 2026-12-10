// The room-light demonstration on the test blocks (white, mid-grey and black,
// 600 × 400, each block a third of the width), whose pixels are known: the
// screen's picture never changes, the print scales with the light in linear
// light, and the notes follow the stored paper test.
import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { STORAGE_KEY } from '../../../src/lib/store'
import { minTarget } from './geometry'
import { overflowProblems } from './overflow'

type Bilingual = { sv: string; en: string }
const messages = parse(readFileSync('tests/fixtures/content/steps/room-light.yaml', 'utf8')).demo.messages as Record<string, Bilingual>

const stepPath = './step/room-light/'
const controls = (page: Page) => page.locator('[data-demo-controls]')
const canvases = (page: Page) => page.locator('demo-host .photo-view canvas')
const screenCanvas = (page: Page) => canvases(page).nth(0)
const printCanvas = (page: Page) => canvases(page).nth(1)
const stop = (page: Page, value: number) => controls(page).locator(`[data-stop="${value}"]`)
const note = (page: Page, key: string) => controls(page).locator('p.note', { hasText: messages[key]!.sv })

/** The full file's width: both views have drawn the full photograph. */
const FULL_WIDTH = 600

/** Stores a paper test before the page loads. */
async function storePaperTest(page: Page, level: number, brighterThanScreen: boolean): Promise<void> {
  const state = { visited: [], paperTest: { level, brighterThanScreen, takenAt: '2026-12-09T00:00:00.000Z' } }
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, JSON.stringify(state)] as const)
}

/** Opens the step and waits until both pictures show the full file. */
async function open(page: Page): Promise<void> {
  await page.goto(stepPath)
  await expect(canvases(page)).toHaveCount(2)
  for (const canvas of [screenCanvas(page), printCanvas(page)]) {
    await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width)).toBe(FULL_WIDTH)
  }
}

/** Moves the slider to a stop, which draws the full file. */
async function toStop(page: Page, value: number): Promise<void> {
  await stop(page, value).click()
  await expect(stop(page, value)).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => printCanvas(page).evaluate((c: HTMLCanvasElement) => c.width)).toBe(FULL_WIDTH)
}

/** A hash of every pixel of a canvas. */
function pixelHash(canvas: Locator): Promise<string> {
  return canvas.evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
    let h = 2166136261
    for (const byte of data) h = Math.imul(h ^ byte, 16777619)
    return `${c.width}×${c.height}:${(h >>> 0).toString(16)}`
  })
}

/**
 * The relative luminance, in linear light, of the most frequent colour in the
 * middle of block `block` (0 white, 1 grey, 2 black): a region inside the block,
 * clear of its edges, where the hatching's dark stripes are the less frequent colour.
 */
function blockLuminance(canvas: Locator, block: number): Promise<number> {
  return canvas.evaluate((c: HTMLCanvasElement, block) => {
    const third = c.width / 3
    const x0 = Math.round(third * block + third * 0.25)
    const w = Math.round(third * 0.5)
    const y0 = Math.round(c.height * 0.25)
    const h = Math.round(c.height * 0.5)
    const { data } = c.getContext('2d')!.getImageData(x0, y0, w, h)
    const counts = new Map<number, number>()
    for (let i = 0; i < data.length; i += 4) {
      const key = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const [mode] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]!
    const decode = (v: number) => {
      const e = v / 255
      return e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4
    }
    const [r, g, b] = [(mode >> 16) & 255, (mode >> 8) & 255, mode & 255].map(decode)
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }, block)
}

/** The largest channel, 0..255, of the most frequent colour in the middle of block `block`. */
function blockMaxChannel(canvas: Locator, block: number): Promise<number> {
  return canvas.evaluate((c: HTMLCanvasElement, block) => {
    const third = c.width / 3
    const { data } = c.getContext('2d')!.getImageData(Math.round(third * block + third * 0.25), Math.round(c.height * 0.25), Math.round(third * 0.5), Math.round(c.height * 0.5))
    const counts = new Map<number, number>()
    for (let i = 0; i < data.length; i += 4) {
      const key = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const [mode] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]!
    return Math.max((mode >> 16) & 255, (mode >> 8) & 255, mode & 255)
  }, block)
}

/** The share of the white block's pixels drawn in the hatching's dark tone. */
function hatchedShare(canvas: Locator): Promise<number> {
  return canvas.evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, 0, Math.floor(c.width / 3), c.height)
    let dark = 0
    for (let i = 0; i < data.length; i += 4) if (data[i]! < 40 && data[i + 1]! < 40 && data[i + 2]! < 40) dark++
    return dark / (data.length / 4)
  })
}

test.use({ locale: 'sv-SE' })

test("the screen's picture is the same, pixel for pixel, at −2, 0 and +3 stops", async ({ page }) => {
  await open(page)
  const hashes: string[] = []
  for (const value of [-2, 0, 3]) {
    await toStop(page, value)
    hashes.push(await pixelHash(screenCanvas(page)))
  }
  expect(hashes[1]).toBe(hashes[0])
  expect(hashes[2]).toBe(hashes[0])
  // The print did change, so the stops were applied.
  expect(await pixelHash(printCanvas(page))).not.toBe(hashes[0])
})

test("the print's mid-grey is a quarter as bright, in linear light, at −2 stops as at 0", async ({ page }) => {
  await open(page)
  const atNow = await blockLuminance(printCanvas(page), 1)
  await toStop(page, -2)
  const atQuarter = await blockLuminance(printCanvas(page), 1)
  expect(atQuarter / atNow).toBeGreaterThanOrEqual(0.25 * 0.98)
  expect(atQuarter / atNow).toBeLessThanOrEqual(0.25 * 1.02)
})

test('at +3 stops with a stored level of 0.4 the print is over range, hatched and so noted', async ({ page }) => {
  await storePaperTest(page, 0.4, false)
  await open(page)
  const stage = page.locator('demo-host .demo-stage')
  await expect(stage).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'too-bright')).toBeHidden()
  expect(await hatchedShare(printCanvas(page))).toBe(0)
  await toStop(page, 3)
  await expect(stage).toHaveAttribute('data-over-range', 'true')
  // A third of each stripe period is dark.
  expect(await hatchedShare(printCanvas(page))).toBeGreaterThan(0.25)
  await expect(note(page, 'too-bright')).toBeVisible()
  await expect(note(page, 'assumed')).toBeHidden()
  await expect(note(page, 'lower-bound')).toBeHidden()
  await toStop(page, 0)
  await expect(stage).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'too-bright')).toBeHidden()
})

test('without a stored paper test the assumed level is noted, with a link to the paper test', async ({ page }) => {
  await open(page)
  await expect(note(page, 'assumed')).toBeVisible()
  const link = note(page, 'assumed').getByRole('link', { name: messages['assumed.link']!.sv })
  await expect(link).toHaveAttribute('href', '/from-screen-to-paper/step/paper-test/')
  // Firefox lays out in sixtieths of a pixel.
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(minTarget)
  await expect(note(page, 'lower-bound')).toBeHidden()
})

test('with paper brighter than the screen, the lower bound is noted and the white shows at screen white, unhatched', async ({ page }) => {
  await storePaperTest(page, 1, true)
  await open(page)
  await expect(note(page, 'lower-bound')).toBeVisible()
  await expect(note(page, 'assumed')).toBeHidden()
  // At "Now" the paper's white is as bright as the screen can show it: its largest channel full, none beyond.
  const stage = page.locator('demo-host .demo-stage')
  await expect(stage).toHaveAttribute('data-over-range', 'false')
  await expect(note(page, 'too-bright')).toBeHidden()
  expect(await hatchedShare(printCanvas(page))).toBe(0)
  const white = await blockLuminance(printCanvas(page), 0)
  expect(white).toBeGreaterThanOrEqual(0.9)
  expect(white).toBeLessThanOrEqual(1)
  expect(await blockMaxChannel(printCanvas(page), 0)).toBe(255)
  // A quarter stop up it is beyond the screen.
  await page.locator('[data-demo-controls] input[type="range"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(stage).toHaveAttribute('data-over-range', 'true')
  await expect(note(page, 'too-bright')).toBeVisible()
})

test('the two pictures stand side by side on the surround, each labelled under the stage', async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    const surround = (await page.locator('.surround').boundingBox())!
    const screen = (await screenCanvas(page).boundingBox())!
    const print = (await printCanvas(page).boundingBox())!
    expect(Math.abs(screen.y - print.y), `${width}: one row`).toBeLessThan(1)
    expect(print.x - (screen.x + screen.width), `${width}: surround between`).toBeGreaterThanOrEqual(12)
    expect(screen.x - surround.x, `${width}: surround left`).toBeGreaterThanOrEqual(12)
    expect(surround.x + surround.width - (print.x + print.width), `${width}: surround right`).toBeGreaterThanOrEqual(12)
    expect(screen.y - surround.y, `${width}: surround above`).toBeGreaterThanOrEqual(12)
    expect(surround.y + surround.height - (screen.y + screen.height), `${width}: surround below`).toBeGreaterThanOrEqual(12)

    const labels = page.locator('[data-stage-caption] > *')
    await expect(labels).toHaveText([messages['frame.screen']!.sv, messages['frame.print']!.sv])
    for (const [i, picture] of [screen, print].entries()) {
      const label = (await labels.nth(i).boundingBox())!
      expect(label.y, `${width}: label ${i} under the stage`).toBeGreaterThanOrEqual(surround.y + surround.height)
      const centre = label.x + label.width / 2
      expect(Math.abs(centre - (picture.x + picture.width / 2)), `${width}: label ${i} under its picture`).toBeLessThan(2)
    }
    await expect(page.locator('.work .simulation-label')).toBeVisible()
  }
})

test('with the simulation label showing, nothing is wider than the window at 320 px, in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  for (const lang of ['sv', 'en'] as const) {
    await page.goto(`${stepPath}?lang=${lang}`)
    await expect(canvases(page)).toHaveCount(2)
    await expect(page.locator('.work .simulation-label')).toBeVisible()
    expect(await overflowProblems(page), lang).toEqual([])
  }
})
