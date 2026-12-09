// Tests of the two colour guards themselves: each finds what it is meant to find.
// They run on a page of the fixture site emptied of its content, so that its
// stylesheet (and its `::backdrop` rule) applies but nothing else is painted.
import { expect, test, type Page } from '@playwright/test'
import { greyProblems } from './colours'
import { pixelProblems } from './pixels'

/** Opens step `one`, empties its body and adds `html` and the style rules `css`. */
async function emptyPage(page: Page, html = '', css = ''): Promise<void> {
  await page.goto('./step/one/')
  await page.evaluate(
    ({ html, css }) => {
      document.body.innerHTML = html
      const style = document.createElement('style')
      style.textContent = css
      document.head.append(style)
    },
    { html, css },
  )
}

test.describe('the style guard greyProblems', () => {
  test('finds nothing on the emptied page', async ({ page }) => {
    await emptyPage(page)
    expect(await greyProblems(page)).toEqual([])
  })

  const cases = [
    { name: 'a chromatic text colour', css: '#probe { color: rgb(255, 0, 0) }', found: 'color: rgb(255, 0, 0)' },
    { name: 'a background lighter than 242', css: '#probe { background: #f4f4f4 }', found: 'background-color: rgb(244, 244, 244)' },
    { name: 'a red shadow', css: '#probe { box-shadow: 0 0 4px rgb(255, 0, 0) }', found: 'box-shadow: rgb(255, 0, 0)' },
    {
      name: 'a light colour in a gradient',
      css: '#probe { background-image: linear-gradient(rgb(26, 26, 26), rgb(250, 250, 250)) }',
      found: 'background-image: rgb(250, 250, 250)',
    },
    { name: 'a red border on ::before', css: "#probe::before { content: ''; border: 1px solid rgb(255, 0, 0) }", found: '::before border-top-color: rgb(255, 0, 0)' },
    { name: 'a #fafafa background on ::after', css: "#probe::after { content: ''; background: #fafafa }", found: '::after background-color: rgb(250, 250, 250)' },
    { name: 'a red text shadow', css: '#probe { text-shadow: 1px 1px rgb(255, 0, 0) }', found: 'text-shadow: rgb(255, 0, 0)' },
    {
      name: 'a red text decoration',
      css: '#probe { text-decoration: underline rgb(255, 0, 0) }',
      found: 'text-decoration-color: rgb(255, 0, 0)',
    },
  ]
  for (const { name, css, found } of cases) {
    test(`reports ${name}`, async ({ page }) => {
      await emptyPage(page, '<p id="probe">Text</p>', css)
      expect(await greyProblems(page)).toContainEqual(expect.stringContaining(found))
    })
  }

  test('reports a red fill of an SVG element', async ({ page }) => {
    await emptyPage(page, '<svg id="probe" width="10" height="10"><rect width="10" height="10" fill="rgb(255, 0, 0)" /></svg>')
    expect(await greyProblems(page)).toContainEqual(expect.stringContaining('fill: rgb(255, 0, 0)'))
  })

  test('does not report a fully transparent white', async ({ page }) => {
    await emptyPage(page, '<p id="probe">Text</p>', '#probe { background: rgb(255 255 255 / 0); box-shadow: 0 0 4px rgb(255 255 255 / 0) }')
    expect(await greyProblems(page)).toEqual([])
  })
})

test.describe('the pixel guard pixelProblems', () => {
  const blocks = (top: number) => `
    <div id="light" style="position: fixed; left: 40px; top: ${top}px; width: 30px; height: 30px; background: #f4f4f4"></div>
    <div id="red" style="position: fixed; left: 120px; top: ${top}px; width: 30px; height: 30px; background: rgb(255, 0, 0)"></div>`
  const mask = '<div id="mask" style="position: fixed; left: 20px; top: 200px; width: 200px; height: 100px"></div>'
  const only = (problems: string[], colour: string) => problems.length > 0 && problems.every((line) => line.endsWith(colour))

  test('finds nothing on the emptied page', async ({ page }) => {
    await emptyPage(page, mask)
    expect(await pixelProblems(page, [page.locator('#mask')])).toEqual([])
  })

  test('reports a block lighter than 242 and a chromatic block outside the mask, each in its true colour', async ({ page }) => {
    await emptyPage(page, `${mask}${blocks(40)}`)
    await page.locator('#red').evaluate((element) => ((element as HTMLElement).hidden = true))
    const light = await pixelProblems(page, [page.locator('#mask')])
    expect(only(light, 'rgb(244, 244, 244)'), light.join('\n')).toBe(true)

    await page.locator('#red').evaluate((element) => ((element as HTMLElement).hidden = false))
    await page.locator('#light').evaluate((element) => ((element as HTMLElement).hidden = true))
    const red = await pixelProblems(page, [page.locator('#mask')])
    expect(only(red, 'rgb(255, 0, 0)'), red.join('\n')).toBe(true)
  })

  test('does not read the same blocks inside a masked element', async ({ page }) => {
    await emptyPage(page, `${mask}${blocks(230)}`)
    expect(await pixelProblems(page, [page.locator('#mask')])).toEqual([])
  })
})
