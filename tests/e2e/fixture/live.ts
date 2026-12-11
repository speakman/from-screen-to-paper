// What the page says to screen readers through its live regions.
import type { Page } from '@playwright/test'

/**
 * Counts, from the moment the page starts to load, every text written into an
 * element while that element, or one around it, is a live region (has an
 * `aria-live` other than `off`): what a screen reader would announce. A
 * region that holds its text before it becomes live announces nothing. Call
 * it before opening the page; the function it returns reads the count.
 */
export async function countLiveTexts(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const w = window as unknown as { liveTexts: number }
    w.liveTexts = 0
    const live = new WeakSet<Element>()
    const isLive = (element: Element) => element.matches('[aria-live]:not([aria-live="off"])')
    const inLive = (node: Node): boolean => {
      for (let element = node instanceof Element ? node : node.parentElement; element; element = element.parentElement) {
        if (live.has(element)) return true
      }
      return false
    }
    new MutationObserver((records) => {
      records.forEach((record, i) => {
        if (record.type === 'attributes') {
          const element = record.target as Element
          if (isLive(element)) live.add(element)
          else live.delete(element)
        } else if (record.type === 'characterData') {
          if (inLive(record.target) && record.target.textContent?.trim()) w.liveTexts++
        } else {
          if (inLive(record.target) && [...record.addedNodes].some((node) => node.textContent?.trim())) w.liveTexts++
          // An element that was live when it was inserted, unless a later record of this batch made it live.
          for (const node of record.addedNodes) {
            if (!(node instanceof Element)) continue
            for (const element of [node, ...node.querySelectorAll('[aria-live]')]) {
              const madeLiveLater = records.slice(i + 1).some((later) => later.type === 'attributes' && later.target === element)
              if (isLive(element) && !madeLiveLater) live.add(element)
            }
          }
        }
      })
    }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-live'] })
  })
  return () => page.evaluate(() => (window as unknown as { liveTexts: number }).liveTexts)
}
