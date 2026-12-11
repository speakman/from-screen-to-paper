// The glossary and the about page of the real course, and the footer that
// links them with the start page. What they list is read from the content
// files, so that a term or a photograph added later is checked as well.
import { readdirSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { greyProblems } from '../fixture/colours'
import { positionKeepsToTitle, splitWords } from '../fixture/geometry'
import { untaggedTexts } from '../fixture/languages'
import { belowBar, entryAtTop, expectKeptAfterSwitch, scrollUnderBar, settled } from '../fixture/glossary-place'
import { brokenInternalLinks } from '../fixture/links'
import { overflowProblems, widerGlyphs } from '../fixture/overflow'
import { langButton, smallTargets, ui } from '../fixture/start-checks'

type Bilingual = { sv: string; en: string }
type Lang = 'sv' | 'en'
type Term = { id: string; status: string; term: Bilingual; menuLabel?: string; definition?: Bilingual; introducedIn: string }
type Photo = { title: string; creator: string; licence: string; sourcePage: string }

/** Every YAML file of a content folder, each with its id. */
function entries<T>(folder: string): (T & { id: string })[] {
  const dir = `src/content/${folder}`
  return readdirSync(dir)
    .filter((file) => file.endsWith('.yaml'))
    .map((file) => ({ id: file.replace(/\.yaml$/, ''), ...(parse(readFileSync(`${dir}/${file}`, 'utf8')) as T) }))
}

const terms = entries<Term>('terms')
const photos = entries<Photo>('photos')
const modules = entries<{ part: string; order: number }>('modules')
const steps = entries<{ module: string; order: number; title: Bilingual }>('steps')

/** A step's number as the course shows it, such as `4.1`; '' for the start step. */
function stepNumber(id: string): string {
  const step = steps.find((entry) => entry.id === id)!
  const module = modules.find((entry) => entry.id === step.module)!
  return module.part === 'start' ? '' : `${module.order}.${step.order}`
}

const base = '/from-screen-to-paper/'
const issues = 'https://github.com/speakman/from-screen-to-paper/issues'
const pages = [
  { name: 'the glossary', path: './glossary/', title: 'nav.glossary' },
  { name: 'the about page', path: './about/', title: 'nav.about' },
]

const footLinks = (page: Page) => page.locator('.site-foot a')
const entry = (page: Page) => page.locator('.glossary-terms > li')
/** The term's name in `lang`, as each entry heads itself, in the order shown. */
const shownNames = (page: Page, lang: Lang) => page.locator(`.glossary-terms > li h2 [data-l="${lang}"] dfn`).allTextContents()
const sorted = (names: string[], lang: Lang) => [...names].sort(new Intl.Collator(lang).compare)

test.use({ locale: 'sv-SE' })

test('on every ready step, at 320 and 390 px, the position, its dot and its numbers, keeps to the last word of the module title, in both languages', async ({ page }) => {
  const ready = entries<{ status: string }>('steps').filter((step) => step.status === 'ready')
  expect(ready.length).toBeGreaterThan(0)
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 })
    for (const { id } of ready) {
      for (const lang of ['sv', 'en'] as const) {
        await page.goto(`./step/${id}/?lang=${lang}`)
        expect(await positionKeepsToTitle(page), `${id} ${lang} ${width}`).toBe(true)
      }
    }
  }
})

test('the footer of the start page, the glossary and the about page links to the other two', async ({ page }) => {
  const expected = [
    { path: './', links: ['glossary/', 'about/'], names: ['nav.glossary', 'nav.about'] },
    { path: './glossary/', links: ['', 'about/'], names: ['nav.start', 'nav.about'] },
    { path: './about/', links: ['', 'glossary/'], names: ['nav.start', 'nav.glossary'] },
  ]
  for (const { path, links, names } of expected) {
    await page.goto(path)
    await expect(footLinks(page), path).toHaveCount(links.length)
    expect(await footLinks(page).evaluateAll((all) => all.map((link) => link.getAttribute('href'))), path).toEqual(links.map((link) => `${base}${link}`))
    for (const [i, key] of names.entries()) await expect(footLinks(page).nth(i), path).toHaveText(ui[key]!.sv, { useInnerText: true })
    await expect(page.locator('.site-foot'), path).toContainText(ui['footer.note']!.sv)
  }
})

test.describe('the glossary', () => {
  test('lists every term file once under its id, with both names, its definition and a link to the step that introduces it', async ({ page }) => {
    await page.goto('./glossary/')
    expect((await entry(page).evaluateAll((all) => all.map((item) => item.id))).sort()).toEqual(terms.map((term) => term.id).sort())
    for (const term of terms) {
      const item = page.locator(`[id="${term.id}"]`)
      await expect(item.locator('h2')).toHaveText(`${term.term.sv} · ${term.term.en}`, { useInnerText: true })
      if (term.status === 'ready') await expect(item).toContainText(term.definition!.sv)
      if (term.menuLabel) await expect(item).toContainText(term.menuLabel)
      const link = item.getByRole('link')
      await expect(link).toHaveCount(1)
      await expect(link).toHaveAttribute('href', `${base}step/${term.introducedIn}/`)
      const title = steps.find((step) => step.id === term.introducedIn)!.title
      await expect(link).toHaveText(`${stepNumber(term.introducedIn)} ${title.sv}`.trim(), { useInnerText: true })
      await expect(item).toContainText(ui['term.introduced-in']!.sv)
    }
  })

  test('is sorted by the collation of the language shown, and sorted again when the language changes', async ({ page }) => {
    await page.goto('./glossary/')
    const names = (lang: Lang) => terms.map((term) => term.term[lang])
    expect(await shownNames(page, 'sv')).toEqual(sorted(names('sv'), 'sv'))
    await langButton(page, 'en').click()
    await expect.poll(() => shownNames(page, 'en')).toEqual(sorted(names('en'), 'en'))
    await langButton(page, 'sv').click()
    await expect.poll(() => shownNames(page, 'sv')).toEqual(sorted(names('sv'), 'sv'))
    await page.goto('./glossary/?lang=en')
    await expect.poll(() => shownNames(page, 'en')).toEqual(sorted(names('en'), 'en'))
  })

  // The last term in each language, so that reaching it takes a scroll; a narrow window with large, wide text makes the sticky bar tall.
  for (const lang of ['sv', 'en'] as const) {
    for (const { width, height, style } of [
      { width: 390, height: 600, style: '' },
      { width: 320, height: 600, style: `html { font-size: 200% } ${widerGlyphs}` },
    ]) {
      test(`in ${lang} at ${width} px${style ? ' with large, wide text' : ''}, an address with a term's id scrolls to that term, clear of the sticky bar, and marks it`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height })
        const id = terms.toSorted((a, b) => new Intl.Collator(lang).compare(a.term[lang], b.term[lang])).at(-1)!.id
        // The style is in the page as served, so that it is in force before the page scrolls.
        if (style) {
          await page.route('**/glossary/?lang=*', async (route) => {
            const response = await route.fetch()
            const body = (await response.text()).replace('</head>', `<style>${style}</style></head>`)
            await route.fulfill({ response, body })
          })
        }
        await page.goto(`./glossary/?lang=${lang}#${id}`)
        const item = page.locator(`[id="${id}"]`)
        const header = page.locator('.site-header')
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
        await expect
          .poll(async () => {
            const box = (await item.boundingBox())!
            const bar = (await header.boundingBox())!
            return box.y >= bar.y + bar.height && box.y < height
          })
          .toBe(true)
        expect(await item.evaluate((element) => element.matches(':target'))).toBe(true)
        // Marked: drawn differently from an entry not addressed, in greys only.
        const look = (element: Element) => {
          const style = getComputedStyle(element)
          return `${style.boxShadow} ${style.backgroundColor} ${style.outlineStyle}`
        }
        const otherId = await entry(page).evaluateAll((all, id) => all.find((item) => item.id !== id)!.id, id)
        expect(await item.evaluate(look)).not.toBe(await page.locator(`[id="${otherId}"]`).evaluate(look))
        expect(await greyProblems(page)).toEqual([])
      })
    }
  }

  test.describe('a language switch keeps the reader\'s place', () => {
    const ids = (lang: Lang) => terms.toSorted((a, b) => new Intl.Collator(lang).compare(a.term[lang], b.term[lang])).map((term) => term.id)
    const order = (page: Page) => () => entry(page).evaluateAll((all) => all.map((item) => item.id))
    const [sv, en] = [ui['lang.name']!.sv, ui['lang.name']!.en]

    // A narrow window, and the same with large, wide text, where the list is many windows long.
    for (const { width, style } of [
      { width: 390, style: '' },
      { width: 320, style: `html { font-size: 200% } ${widerGlyphs}` },
    ]) {
      test.describe(`at ${width} px${style ? ' with large, wide text' : ''}`, () => {
        test.beforeEach(async ({ page }) => {
          await page.setViewportSize({ width, height: 600 })
          if (!style) return
          await page.route('**/glossary/?lang=*', async (route) => {
            const response = await route.fetch()
            const body = (await response.text()).replace('</head>', `<style>${style}</style></head>`)
            await route.fulfill({ response, body })
          })
        })

        test('soft proofing, addressed by its fragment in Swedish, stays where it was over sv, en, sv', async ({ page }) => {
          await page.goto('./glossary/?lang=sv#soft-proof')
          await settled(page)
          const below = await belowBar(page, 'soft-proof')
          await expectKeptAfterSwitch(page, en, 'en', 'soft-proof', below, order(page), ids('en'))
          await expectKeptAfterSwitch(page, sv, 'sv', 'soft-proof', below, order(page), ids('sv'))
        })

        test('luminance, addressed by its fragment in English, stays clear of the bar and where it was after a switch to Swedish', async ({ page }) => {
          await page.goto('./glossary/?lang=en#luminance')
          await settled(page)
          const below = await belowBar(page, 'luminance')
          expect(below).toBeGreaterThanOrEqual(0)
          await expectKeptAfterSwitch(page, sv, 'sv', 'luminance', below, order(page), ids('sv'))
        })

        // Luminance is third in Swedish and fourth in English; the round trips switch three times.
        for (const [first, second] of [
          ['sv', 'en'],
          ['en', 'sv'],
        ] as const) {
          test(`on a page opened in ${first} and scrolled to luminance without a fragment, luminance stays where it was over ${first}, ${second}, ${first}, ${second}`, async ({ page }) => {
            await page.goto(`./glossary/?lang=${first}`)
            await scrollUnderBar(page, 'luminance')
            await settled(page)
            const { id, below } = await entryAtTop(page)
            expect(id).toBe('luminance')
            for (const lang of [second, first, second]) {
              await expectKeptAfterSwitch(page, ui['lang.name']![lang], lang, id, below, order(page), ids(lang))
            }
          })
        }

        test('at the top of the page, the page stays at the top', async ({ page }) => {
          await page.goto('./glossary/?lang=sv')
          expect(await settled(page)).toBe(0)
          await langButton(page, 'en').click()
          await expect.poll(order(page)).toEqual(ids('en'))
          expect(await settled(page)).toBe(0)
        })
      })
    }
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('is readable in Swedish, in the Swedish order', async ({ page }) => {
      await page.goto('./glossary/')
      await expect(page.locator('h1')).toHaveText(ui['nav.glossary']!.sv, { useInnerText: true })
      expect(await shownNames(page, 'sv')).toEqual(sorted(terms.map((term) => term.term.sv), 'sv'))
    })
  })
})

test.describe('the about page', () => {
  test('says what the tool is, that every print is a simulation of typical papers, that nothing is collected and how to remove what is stored', async ({ page }) => {
    await page.goto('./about/')
    for (const key of ['about.what.title', 'about.what.text', 'start.simulation.title', 'about.simulation.text', 'start.how.private.title', 'about.private.text']) {
      await expect(page.getByText(ui[key]!.sv, { exact: true }), key).toBeVisible()
    }
  })

  test('names every photograph with its title, creator and licence, and links to its source page', async ({ page }) => {
    await page.goto('./about/')
    const credits = page.locator('.credits > li')
    await expect(credits).toHaveCount(photos.length)
    for (const photo of photos) {
      const credit = credits.filter({ has: page.locator(`a[href="${photo.sourcePage}"]:visible`) })
      await expect(credit, photo.id).toHaveCount(1)
      await expect(credit.getByRole('link')).toHaveText(photo.title)
      await expect(credit).toContainText(ui['start.photo.credit']!.sv.replace('{creator}', photo.creator).replace('{licence}', photo.licence))
    }
  })

  test('says how to ask for a picture to be removed, with a link to the issues of the repository', async ({ page }) => {
    await page.goto('./about/')
    await expect(page.getByText(ui['about.removal.text']!.sv, { exact: true })).toBeVisible()
    const link = page.getByRole('link', { name: ui['about.removal.link']!.sv })
    await expect(link).toHaveAttribute('href', issues)
    // The only address outside the site on the page.
    const hrefs = await page.locator('a[href]:visible').evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).href))
    const outside = hrefs.filter((href) => new URL(href).origin !== new URL(page.url()).origin)
    expect(new Set(outside)).toEqual(new Set([issues, ...photos.map((photo) => photo.sourcePage)]))
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('is readable in Swedish', async ({ page }) => {
      await page.goto('./about/')
      for (const key of ['nav.about', 'about.what.text', 'about.removal.text']) await expect(page.getByText(ui[key]!.sv, { exact: true }), key).toBeVisible()
    })
  })
})

test('no request leaves the site while visiting the start page, a step, the glossary and the about page', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  const outside: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== origin) outside.push(request.url())
  })
  for (const path of ['./', './step/paper-test/', './glossary/', './about/']) {
    await page.goto(path)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForLoadState('networkidle')
  }
  expect(outside).toEqual([])
})

for (const { name, path, title } of pages) {
  test.describe(name, () => {
    test('has a title per language, the language switch, the work-in-progress note once, and every text from content in either language', async ({ page }) => {
      await page.goto(path)
      const siteName = ui['site.name']!
      await expect(page).toHaveTitle(`${ui[title]!.sv} · ${siteName.sv}`)
      await expect(page.locator('h1')).toHaveText(ui[title]!.sv, { useInnerText: true })
      const note = page.getByText(ui['work-in-progress.note']!.sv)
      await expect(note).toHaveCount(1)
      await expect(note).toBeVisible()
      expect(await untaggedTexts(page), 'in Swedish').toEqual([])
      await langButton(page, 'en').click()
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      await expect(page).toHaveTitle(`${ui[title]!.en} · ${siteName.en}`)
      await expect(page.locator('h1')).toHaveText(ui[title]!.en, { useInnerText: true })
      expect(await untaggedTexts(page), 'in English').toEqual([])
      expect(await page.locator('[data-l="sv"]:visible').count(), 'Swedish left in English').toBe(0)
      await langButton(page, 'sv').click()
      await expect(page.locator('html')).toHaveAttribute('lang', 'sv')
      expect(await page.locator('[data-l="en"]:visible').count(), 'English left in Swedish').toBe(0)
    })

    test('every link into the site answers 200', async ({ page }) => {
      expect((await page.goto(path))!.ok()).toBe(true)
      expect(await brokenInternalLinks(page, base)).toEqual([])
    })

    for (const width of [320, 390, 1280]) {
      test(`uses only greys, none lighter than #f2f2f2, at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        expect((await page.goto(path))!.ok()).toBe(true)
        expect(await greyProblems(page)).toEqual([])
      })
    }

    for (const { width, fontSize } of [
      { width: 320, fontSize: '' },
      { width: 390, fontSize: '' },
      { width: 1280, fontSize: '' },
      { width: 320, fontSize: '200%' },
      { width: 390, fontSize: '200%' },
    ]) {
      test(`fits the window at ${width} px${fontSize ? ' with the root font size doubled' : ''}: no element wider than its box, no word broken, every target 44 px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        for (const lang of ['sv', 'en'] as const) {
          expect((await page.goto(`${path}?lang=${lang}`))!.ok(), lang).toBe(true)
          if (fontSize) await page.addStyleTag({ content: `html { font-size: ${fontSize} }` })
          expect(await overflowProblems(page), lang).toEqual([])
          expect(await splitWords(page, 'main h2, main a, .site-foot a'), lang).toEqual([])
          expect(await smallTargets(page), lang).toEqual([])
        }
      })
    }

    for (const width of [320, 390]) {
      test(`fits the window at ${width} px with the root font size doubled and every glyph widened: no element wider than its box`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        for (const lang of ['sv', 'en'] as const) {
          expect((await page.goto(`${path}?lang=${lang}`))!.ok(), lang).toBe(true)
          await page.addStyleTag({ content: `html { font-size: 200% } ${widerGlyphs}` })
          expect(await overflowProblems(page), lang).toEqual([])
        }
      })
    }
  })
}
