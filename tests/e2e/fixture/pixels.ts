// The pixel guard: what the browser actually paints is grey and never lighter than #f2f2f2.
import type { Locator, Page } from '@playwright/test'

/** At most this many problems are listed; one is enough to fail. */
const LIMIT = 20

/** A rectangle in the pixels of a screenshot: left, top, right and bottom, the right and bottom excluded. */
type Area = [number, number, number, number]

/**
 * The pixels of a PNG screenshot that are chromatic (red, green and blue differ
 * by more than 2) or lighter than 242 in a channel, as at most twenty lines of
 * position and colour. Pixels inside one of the `skip` areas are not read.
 */
export function pngProblems(page: Page, png: Buffer, skip: Area[] = []): Promise<string[]> {
  return page.evaluate(
    async ({ png, limit, skip }) => {
      const blob = await (await fetch(`data:image/png;base64,${png}`)).blob()
      const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none' })
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const context = canvas.getContext('2d')!
      context.drawImage(bitmap, 0, 0)
      const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height)
      const found: string[] = []
      for (let i = 0; i < data.length && found.length < limit; i += 4) {
        const pixel = i / 4
        const x = pixel % bitmap.width
        const y = Math.floor(pixel / bitmap.width)
        if (skip.some(([left, top, right, bottom]) => x >= left && x < right && y >= top && y < bottom)) continue
        const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
        if (Math.max(r, g, b) - Math.min(r, g, b) > 2 || Math.max(r, g, b) > 242) {
          found.push(`(${x}, ${y}): rgb(${r}, ${g}, ${b})`)
        }
      }
      return found
    },
    { png: png.toString('base64'), limit: LIMIT, skip },
  )
}

/**
 * The problem pixels of a screenshot of the viewport, leaving out the boxes of
 * the elements of `mask` (such as a demonstration's picture). The screenshot is
 * taken without Playwright's own mask: that is drawn in a popover, whose
 * backdrop the site darkens, which would darken the whole screenshot.
 */
export async function pixelProblems(page: Page, mask: Locator[]): Promise<string[]> {
  const png = await page.screenshot()
  const scale = await page.evaluate(() => devicePixelRatio)
  const boxes = await Promise.all(mask.map(async (locator) => Promise.all((await locator.all()).map((element) => element.boundingBox()))))
  const skip = boxes.flat().flatMap((box): Area[] =>
    box
      ? [[Math.floor(box.x * scale), Math.floor(box.y * scale), Math.ceil((box.x + box.width) * scale), Math.ceil((box.y + box.height) * scale)]]
      : [],
  )
  return pngProblems(page, png, skip)
}
