// The pixel guard: what the browser actually paints is grey and never lighter than #f2f2f2.
import type { Locator, Page } from '@playwright/test'

/** At most this many problems are listed; one is enough to fail. */
const LIMIT = 20

/**
 * The pixels of a PNG screenshot that are chromatic (red, green and blue differ
 * by more than 2) or lighter than 242 in a channel, as at most twenty lines of
 * position and colour.
 */
export function pngProblems(page: Page, png: Buffer): Promise<string[]> {
  return page.evaluate(
    async ({ png, limit }) => {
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
        const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
        if (Math.max(r, g, b) - Math.min(r, g, b) > 2 || Math.max(r, g, b) > 242) {
          const pixel = i / 4
          found.push(`(${pixel % bitmap.width}, ${Math.floor(pixel / bitmap.width)}): rgb(${r}, ${g}, ${b})`)
        }
      }
      return found
    },
    { png: png.toString('base64'), limit: LIMIT },
  )
}

/**
 * The problem pixels of a screenshot of the viewport, with the elements of
 * `mask` (such as a demonstration's picture) covered in the surround's grey.
 */
export async function pixelProblems(page: Page, mask: Locator[]): Promise<string[]> {
  return pngProblems(page, await page.screenshot({ mask, maskColor: '#777777' }))
}
