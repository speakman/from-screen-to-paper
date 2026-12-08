// The colour guard shared by the fixture tests: the interface is achromatic and never pure white.
import type { Page } from '@playwright/test'

/**
 * Every colour on the page that is not a grey, and every opaque pure white
 * background: in the computed styles of all elements and, if `backdropOf` names
 * an open popover or dialog, of its backdrop.
 */
export function greyProblems(page: Page, backdropOf?: string): Promise<string[]> {
  return page.evaluate((backdropOf) => {
    const properties = [
      'background-color',
      'color',
      'border-top-color',
      'border-right-color',
      'border-bottom-color',
      'border-left-color',
      'outline-color',
    ]
    const found: string[] = []
    const check = (label: string, style: CSSStyleDeclaration) => {
      for (const property of properties) {
        const value = style.getPropertyValue(property)
        const match = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(value)
        if (!match) {
          found.push(`${label} ${property}: ${value}`)
          continue
        }
        const [, r, g, b, alpha] = match
        const opaqueWhite = r === '255' && g === '255' && b === '255' && (alpha === undefined || alpha === '1')
        if (r !== g || g !== b || (property === 'background-color' && opaqueWhite)) {
          found.push(`${label} ${property}: ${value}`)
        }
      }
    }
    for (const element of document.querySelectorAll('*')) {
      check(element.outerHTML.slice(0, 60), getComputedStyle(element))
    }
    if (backdropOf) check(`${backdropOf}::backdrop`, getComputedStyle(document.querySelector(backdropOf)!, '::backdrop'))
    return found
  }, backdropOf)
}
