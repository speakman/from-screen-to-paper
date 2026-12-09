// The colour guard shared by the end-to-end tests: the interface is achromatic
// and nothing in it is lighter than #f2f2f2.
import type { Page } from '@playwright/test'

/**
 * Every colour the interface paints that is not a grey, or that is not fully
 * transparent and has a channel above 242: in the computed styles of all
 * elements and of their `::before` and `::after` where these exist (text,
 * text decoration, background, borders, outline, shadows, gradients, and the
 * fill and stroke of SVG elements) and, if `backdropOf` names an open popover
 * or dialog, of its backdrop. A demonstration's picture and a photograph are
 * pixels, not styles, and are not read here.
 */
export function greyProblems(page: Page, backdropOf?: string): Promise<string[]> {
  return page.evaluate((backdropOf) => {
    // Properties that hold exactly one colour.
    const single = [
      'background-color',
      'color',
      'text-decoration-color',
      'border-top-color',
      'border-right-color',
      'border-bottom-color',
      'border-left-color',
      'outline-color',
    ]
    // Properties that hold any number of colours among other values, or none.
    const several = ['box-shadow', 'text-shadow', 'background-image']
    const svgPaint = ['fill', 'stroke']
    const RGB = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/g
    // A colour the browser gives in another notation cannot be checked here, and is reported.
    const OTHER_NOTATION = /\b(?:color|lab|lch|oklab|oklch|hsla?|hwb|color-mix)\(/

    const found: string[] = []
    const checkColour = (where: string, colour: RegExpMatchArray) => {
      const [, r, g, b, alpha] = colour
      const transparent = alpha !== undefined && Number(alpha) === 0
      const tooLight = Math.max(Number(r), Number(g), Number(b)) > 242
      if (r !== g || g !== b || (tooLight && !transparent)) found.push(`${where}: ${colour[0]}`)
    }
    const check = (label: string, style: CSSStyleDeclaration, isSvg: boolean) => {
      for (const property of single) {
        const value = style.getPropertyValue(property)
        const match = new RegExp(`^${RGB.source}$`).exec(value)
        if (match) checkColour(`${label} ${property}`, match)
        else found.push(`${label} ${property}: ${value}`)
      }
      for (const property of [...several, ...(isSvg ? svgPaint : [])]) {
        const value = style.getPropertyValue(property)
        if (OTHER_NOTATION.test(value)) found.push(`${label} ${property}: ${value}`)
        for (const colour of value.matchAll(RGB)) checkColour(`${label} ${property}`, colour)
      }
    }
    for (const element of document.querySelectorAll('*')) {
      const label = element.outerHTML.slice(0, 60)
      const isSvg = element instanceof SVGElement
      check(label, getComputedStyle(element), isSvg)
      for (const pseudo of ['::before', '::after']) {
        const style = getComputedStyle(element, pseudo)
        if (style.getPropertyValue('content') !== 'none') check(`${label}${pseudo}`, style, isSvg)
      }
    }
    if (backdropOf) check(`${backdropOf}::backdrop`, getComputedStyle(document.querySelector(backdropOf)!, '::backdrop'), false)
    return found
  }, backdropOf)
}
