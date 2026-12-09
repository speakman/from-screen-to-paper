import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { STORAGE_KEY } from '../../../src/lib/store'
import { greyProblems } from './colours'

type Bilingual = { sv: string; en: string }
const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, Bilingual>
const fixture = (path: string) => parse(readFileSync(`tests/fixtures/content/${path}`, 'utf8'))

const base = '/from-screen-to-paper/'
// The fixture's steps in course order: the start step, then module `alpha` in step order.
const order = ['intro', 'one', 'two', 'three'] as const
const titles = Object.fromEntries(order.map((id) => [id, (fixture(`steps/${id}.yaml`).title as Bilingual).sv]))
const checklist = fixture('checklists/display-settings.yaml') as { groups: { items: Bilingual[] }[] }

const step = (id: string) => `./step/${id}/`
const nextLink = (page: Page) => page.locator('.step-nav a[rel="next"]')
const previousLink = (page: Page) => page.locator('.step-nav a[rel="prev"]')

/** Collects the uncaught errors of the page, for a test to expect none. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

test.use({ locale: 'sv-SE' })

test.describe('moving between steps', () => {
  test('Next names the next step and leads there; Previous returns', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto(step('intro'))
    await expect(previousLink(page)).toHaveCount(0)
    await expect(nextLink(page)).toContainText(titles.one!)
    await nextLink(page).click()
    await expect(page).toHaveURL(new RegExp(`${base}step/one/$`))

    await nextLink(page).click()
    await expect(page).toHaveURL(new RegExp(`${base}step/two/$`))
    await nextLink(page).click()
    await expect(page).toHaveURL(new RegExp(`${base}step/three/$`))
    await expect(nextLink(page)).toHaveCount(0)

    await expect(previousLink(page)).toContainText(ui['nav.previous']!.sv)
    await previousLink(page).click()
    await expect(page).toHaveURL(new RegExp(`${base}step/two/$`))
    expect(errors).toEqual([])
  })

  test('Next from one names two, a stub, which still leads on to three', async ({ page }) => {
    await page.goto(step('one'))
    await expect(nextLink(page)).toContainText(titles.two!)
    await nextLink(page).click()
    await expect(page).toHaveURL(new RegExp(`${base}step/two/$`))
    await expect(nextLink(page)).toContainText(titles.three!)
  })

  test('ArrowRight and ArrowLeft on the page go to the next and previous step', async ({ page }) => {
    await page.goto(step('one'))
    await page.locator('body').press('ArrowRight')
    await expect(page).toHaveURL(new RegExp(`${base}step/two/$`))
    await page.locator('body').press('ArrowLeft')
    await expect(page).toHaveURL(new RegExp(`${base}step/one/$`))
  })

  test('arrow keys inside a toolbar, also in a shadow root, stay with it', async ({ page }) => {
    await page.goto(step('one'))
    await page.evaluate(() => {
      const host = document.createElement('div')
      const toolbar = document.createElement('div')
      toolbar.setAttribute('role', 'toolbar')
      const button = document.createElement('button')
      button.id = 'shadow-button'
      toolbar.append(button)
      host.attachShadow({ mode: 'open' }).append(toolbar)
      document.querySelector('article')!.append(host)
      button.focus()
    })
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(300)
    await expect(page).toHaveURL(new RegExp(`${base}step/one/$`))
  })

  test('ArrowRight in a range input moves the input, not the page', async ({ page }) => {
    await page.goto(step('one'))
    await page.evaluate(() => {
      const input = document.createElement('input')
      input.type = 'range'
      input.id = 'probe-range'
      document.querySelector('article')!.append(input)
    })
    const input = page.locator('#probe-range')
    await input.focus()
    await input.press('ArrowRight')
    await expect(input).toHaveValue('51')
    await page.waitForTimeout(300)
    await expect(page).toHaveURL(new RegExp(`${base}step/one/$`))
  })
})

/** A tap where the project has touch, a click otherwise. */
async function press(target: Locator, hasTouch: boolean): Promise<void> {
  await (hasTouch ? target.tap() : target.click())
}

/** A tap or a click at a point of the window. */
async function pressAt(page: Page, x: number, y: number, hasTouch: boolean): Promise<void> {
  await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
}

test.describe('the module map', () => {
  test('is a sheet behind the map button on a narrow window, closing on Escape', async ({ page, hasTouch }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(step('two'))
    const map = page.locator('#module-map')
    await expect(map).toBeHidden()

    const button = page.getByRole('button', { name: ui['nav.map']!.sv })
    const close = map.getByRole('button', { name: ui['nav.close']!.sv })
    await press(button, hasTouch)
    await expect(map).toBeVisible()
    await expect(close).toBeFocused()
    await expect(map.locator('[data-step-ref]')).toHaveCount(order.length)
    await expect(map.locator('a[aria-current="page"]')).toHaveAttribute('href', `${base}step/two/`)

    await page.keyboard.press('Escape')
    await expect(map).toBeHidden()
    await expect(button).toBeFocused()

    await button.focus()
    await page.keyboard.press('Enter')
    await expect(map).toBeVisible()
    await expect(close).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(map).toBeHidden()
    await expect(button).toBeFocused()
  })

  test('on a narrow window, gives focus back to the map button when it closes by its close button or a tap outside', async ({
    page,
    hasTouch,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(step('two'))
    const map = page.locator('#module-map')
    const button = page.getByRole('button', { name: ui['nav.map']!.sv })
    const close = map.getByRole('button', { name: ui['nav.close']!.sv })

    await press(button, hasTouch)
    await expect(close).toBeFocused()
    await press(close, hasTouch)
    await expect(map).toBeHidden()
    await expect(button).toBeFocused()

    await press(button, hasTouch)
    await expect(close).toBeFocused()
    // Right of the sheet, which is at most 100vw - 2rem wide.
    await pressAt(page, 380, 600, hasTouch)
    await expect(map).toBeHidden()
    await expect(button).toBeFocused()
  })

  test('leaves focus in a term explanation opened from beside the sheet, which closes the map', async ({
    page,
    hasTouch,
  }) => {
    // Narrow enough for the map to be a sheet, wide enough for part of the page
    // to lie beside it. The fixture's only term begins its line, under the
    // sheet, so it is moved to the right for this test; only its place changes.
    await page.setViewportSize({ width: 900, height: 844 })
    await page.goto(step('one'))
    await page.addStyleTag({ content: 'button.term { position: relative; left: 420px; }' })
    const map = page.locator('#module-map')
    const term = page.locator('button.term:visible')
    const explanation = page.locator('[data-term-explanation="sample-term"]')

    await press(page.getByRole('button', { name: ui['nav.map']!.sv }), hasTouch)
    await expect(map).toBeVisible()
    const sheet = (await map.boundingBox())!
    const word = (await term.boundingBox())!
    expect(word.x, 'the term lies beside the sheet').toBeGreaterThan(sheet.x + sheet.width)

    // The map's `toggle` event comes after the explanation has opened and some
    // engines fire it later than others; the focus is checked once it is done.
    type Waiting = { mapClosed?: Promise<void> }
    await map.evaluate((element) => {
      ;(window as Waiting).mapClosed = new Promise((resolve) =>
        element.addEventListener('toggle', (event) => {
          if ((event as ToggleEvent).newState === 'closed') resolve()
        }),
      )
    })
    await press(term, hasTouch)
    await page.evaluate(() => (window as Waiting).mapClosed)
    await expect(map).toBeHidden()
    await expect(explanation).toBeVisible()
    await expect(explanation).toBeFocused()
  })

  test('on a narrow window, a link in the map still goes to its step', async ({ page, hasTouch }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(step('two'))
    const map = page.locator('#module-map')
    await press(page.getByRole('button', { name: ui['nav.map']!.sv }), hasTouch)
    await press(map.locator('[data-step-ref="three"] a'), hasTouch)
    await expect(page).toHaveURL(new RegExp(`${base}step/three/$`))
  })

  test('is a sidebar on a wide window', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(step('two'))
    await expect(page.locator('#module-map')).toBeVisible()
    await expect(page.getByRole('button', { name: ui['nav.map']!.sv })).toBeHidden()
  })

  test('marks the visited steps, by shape and in words', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(step('intro'))
    await page.goto(step('two'))
    const item = (id: string) => page.locator(`#module-map [data-step-ref="${id}"]`)
    await expect(item('intro')).toHaveAttribute('data-visited', '')
    await expect(item('two')).toHaveAttribute('data-visited', '')
    await expect(item('one')).not.toHaveAttribute('data-visited')
    const visited = new RegExp(ui['nav.visited']!.sv)
    await expect(item('intro').getByRole('link')).toHaveAccessibleName(visited)
    await expect(item('one').getByRole('link')).not.toHaveAccessibleName(visited)
  })
})

test.describe('the layout', () => {
  const widths = [
    { width: 320, fontSize: '' },
    { width: 1600, fontSize: '' },
    { width: 390, fontSize: '200%' },
  ]
  for (const { width, fontSize } of widths) {
    test(`never scrolls sideways at ${width} px${fontSize ? ' with the root font size doubled' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const path of ['./', ...order.map(step)]) {
        await page.goto(path)
        if (fontSize) await page.addStyleTag({ content: `html { font-size: ${fontSize} }` })
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
        expect(fits, path).toBe(true)
      }
    })
  }

  for (const width of [390, 1280]) {
    test(`uses only greys, none lighter than #f2f2f2, at ${width} px, with the map and every details open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const path of ['./', ...order.map(step)]) {
        await page.goto(path)
        await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(232, 232, 232)')
        await expect(page.locator('html')).toHaveCSS('accent-color', 'rgb(26, 26, 26)')
        const withMap = path !== './' && width < 1024
        if (withMap) await page.getByRole('button', { name: ui['nav.map']!.sv }).click()
        await page.locator('details').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)))
        const problems = await greyProblems(page, withMap ? '#module-map' : undefined)
        expect(problems, path).toEqual([])
      }
    })
  }

  for (const width of [390, 1280]) {
    test(`uses only greys, none lighter than #f2f2f2, at ${width} px with a term explanation open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(step('one'))
      await page.locator('button.term:visible').click()
      await expect(page.locator('[data-term-explanation]:popover-open')).toHaveCount(1)
      expect(await greyProblems(page)).toEqual([])
    })
  }
})

test.describe('content', () => {
  test('intro shows its checklist with the fixture groups and items', async ({ page }) => {
    await page.goto(step('intro'))
    const groups = page.locator('.checklist details')
    await expect(groups).toHaveCount(1)
    expect(checklist.groups).toHaveLength(1)
    await groups.first().locator('summary').click()
    const items = groups.first().locator('li')
    await expect(items).toHaveCount(2)
    expect(checklist.groups[0]!.items).toHaveLength(2)
    await expect(items.first()).toContainText(checklist.groups[0]!.items[0]!.sv)
  })

  test('three offers a download that resolves under the base path', async ({ page }) => {
    await page.goto(step('three'))
    const link = page.locator('a.download')
    await expect(link).toBeVisible()
    const path = await link.getAttribute('href')
    expect(path).toBe(`${base}downloads/reference.txt`)
    const response = await page.request.get(path!)
    expect(response.status()).toBe(200)
  })

  test('a stub shows its title and the stub note, and nothing of its draft content', async ({ page }) => {
    await page.goto(step('two'))
    await expect(page.locator('article h1')).toContainText(titles.two!)
    await expect(page.getByText(ui['stub.note']!.sv)).toBeVisible()
    await expect(page.locator('article .task, article .surround, article .text, [data-stage]')).toHaveCount(0)
    await nextLink(page).click()
    await expect(page).toHaveURL(new RegExp(`${base}step/three/$`))
  })

  test('the notice stays hidden until the step has been used', async ({ page }) => {
    await page.goto(step('one'))
    const notice = page.locator('.notice')
    await expect(notice).toBeHidden()
    await page.locator('article').evaluate((article) => article.setAttribute('data-interacted', ''))
    await expect(notice).toBeVisible()
  })

  test('a step with a demonstration has a stage with its host on the surround; one without has none', async ({ page }) => {
    await page.goto(step('one'))
    await expect(page.locator('.surround [data-stage][data-demo="probe"]')).toHaveCount(1)
    await expect(page.locator('[data-stage] > *')).toHaveCount(1)
    await expect(page.locator('[data-stage] > demo-host[data-kind="probe"]')).toHaveCount(1)
    for (const id of ['intro', 'three']) {
      await page.goto(step(id))
      await expect(page.locator('.surround, [data-stage]')).toHaveCount(0)
    }
  })
  test('the stage shows the simulation label only while a demonstration asks for it', async ({ page }) => {
    await page.goto(step('one'))
    const surround = page.locator('.surround')
    // The probe's own "simulated" option has the same words, so the label is found by its class.
    const label = page.locator('.work .simulation-label')
    await expect(label).toContainText(ui['simulation.label']!.sv)
    await expect(label).toBeHidden()
    await surround.evaluate((element) => element.setAttribute('data-simulated', ''))
    await expect(label).toBeVisible()
    await surround.evaluate((element) => element.removeAttribute('data-simulated'))
    await expect(label).toBeHidden()
  })
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the Swedish text is readable and a note says the demonstrations need JavaScript', async ({ page }) => {
    await page.goto(step('one'))
    await expect(page.locator('.text [data-l="sv"]').filter({ hasText: 'i en mening' })).toBeVisible()
    await expect(page.getByText(ui['noscript.note']!.sv)).toBeVisible()
  })
})

test('with JavaScript the note about JavaScript is hidden', async ({ page }) => {
  await page.goto(step('one'))
  const note = page.getByText(ui['noscript.note']!.sv)
  await expect(note).toHaveCount(1)
  await expect(note).toBeHidden()
})

test.describe('the skip link', () => {
  for (const path of ['./', step('one')]) {
    test(`is the first Tab stop on ${path} and moves focus to the main content`, async ({ page, browserName }) => {
      await page.goto(path)
      // WebKit moves to links with Tab only together with Alt, as Safari does by default.
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
      const skip = page.getByRole('link', { name: ui['nav.skip']!.sv })
      await expect(skip).toBeFocused()
      await expect(skip).toBeVisible()
      await page.keyboard.press('Enter')
      await expect(page.locator('#main')).toBeFocused()
    })
  }
})

test.describe('the start page', () => {
  test('offers no continue link before any step was visited', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('link', { name: ui['start.learn']!.sv })).toHaveAttribute('href', `${base}step/intro/`)
    await expect(page.getByRole('link', { name: ui['start.continue']!.sv })).toBeHidden()
  })

  test('after visiting two, continues there', async ({ page }) => {
    await page.goto(step('two'))
    await page.goto('./')
    const resume = page.getByRole('link', { name: ui['start.continue']!.sv })
    await expect(resume).toBeVisible()
    await expect(resume).toHaveAttribute('href', `${base}step/two/`)
  })

  test('ignores a stored step that does not exist', async ({ page }) => {
    await page.addInitScript(
      (key) => localStorage.setItem(key, JSON.stringify({ lastStep: 'gone', visited: [] })),
      STORAGE_KEY,
    )
    await page.goto('./')
    await expect(page.getByRole('link', { name: ui['start.continue']!.sv })).toBeHidden()
  })
})

test.describe('a build without RELEASED', () => {
  test('shows the work-in-progress note and is not indexed', async ({ page }) => {
    for (const path of ['./', step('intro')]) {
      await page.goto(path)
      await expect(page.getByText(ui['work-in-progress.note']!.sv)).toBeVisible()
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
    }
  })
})
