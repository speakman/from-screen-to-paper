// The link guard shared by the start page tests: every link into the site leads somewhere.
import type { Page } from '@playwright/test'

/**
 * Every link on the page that points inside the site (same origin, under
 * `base`) and does not answer 200, as "<href>: <status>".
 */
export async function brokenInternalLinks(page: Page, base: string): Promise<string[]> {
  const hrefs = await page.locator('a[href]').evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href))
  const origin = new URL(page.url()).origin
  const internal = [...new Set(hrefs)].filter((href) => {
    const url = new URL(href)
    return url.origin === origin && url.pathname.startsWith(base)
  })
  const found: string[] = []
  for (const href of internal) {
    const response = await page.request.get(href)
    if (response.status() !== 200) found.push(`${href}: ${response.status()}`)
  }
  return found
}
