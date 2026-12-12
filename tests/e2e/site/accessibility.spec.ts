import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'
import type Axe from 'axe-core'

const modules = createRequire(import.meta.url)
const released = Boolean(process.env.PLAYWRIGHT_SITE_URL) || process.env.RELEASED === 'true'
const ids = (dir: string) => readdirSync(dir).filter(name => name.endsWith('.yaml')).map(name => name.slice(0, -5))
const routes = [
  './', './glossary/', './about/', './troubleshooting/',
  ...ids('src/content/symptoms').map(id => `./troubleshooting/${id}/`),
  ...ids('src/content/steps').map(id => `./step/${id}/`),
]

for (const path of routes) {
  test(`accessible content and controls on ${path}`, async ({ page, baseURL }, info) => {
    test.skip(info.project.name !== 'chromium', 'One accessibility-tree audit per page')
    await page.setViewportSize({ width: 390, height: 844 })
    const url = new URL(path, baseURL)
    const outside: string[] = []
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== url.origin) outside.push(request.url())
    })
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    expect(page.url()).toBe(url.href)
    if (released) await expect(page.locator('.wip-note, meta[name="robots"][content*="noindex" i]')).toHaveCount(0)
    if (await page.locator('demo-host').count()) {
      await expect(page.locator('[data-demo-controls] > *').first()).toBeVisible()
    }
    await page.addScriptTag({ path: modules.resolve('axe-core/axe.min.js') })
    const violations = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: typeof Axe }).axe
      const result = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })
      return result.violations.map(v => ({ id: v.id, elements: v.nodes.map(n => n.target) }))
    })
    expect(violations).toEqual([])
    expect(outside).toEqual([])
  })
}

for (const id of ids('src/content/steps')) {
  test(`keyboard navigation through ${id}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'One keyboard walk per step')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`./step/${id}/`)
    const hasDemo = await page.locator('demo-host').count() > 0
    if (hasDemo) await expect(page.locator('[data-demo-controls] > *').first()).toBeVisible()
    let operated = false
    for (let n = 0; n < 100; n++) {
      await page.keyboard.press('Tab')
      const focused = page.locator(':focus')
      if (await page.locator('.step-nav :focus').count()) {
        expect(operated || !hasDemo).toBe(true)
        return
      }
      if (!operated && await page.locator('[data-stage] .photo-pick:focus').count()) {
        await page.keyboard.press('ArrowRight')
        await page.keyboard.press('Enter')
        operated = true
      }
      if (!operated && await page.locator('[data-demo-controls] :is(button,input):focus').count()) {
        const arrow = await focused.evaluate(el => el.matches('[role=radio], input[type=range]'))
        await page.keyboard.press(arrow ? 'ArrowRight' : 'Space')
        operated = true
      }
    }
    throw new Error('Keyboard navigation did not reach the step navigation')
  })
}
