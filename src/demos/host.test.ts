import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { setLang } from '../i18n/lang'
import { defineHost, kindOf } from './host'
import type { Demo, DemoEnv } from './types'

const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, { sv: string; en: string }>
const failedText = ui['demo.failed']!

// A fake demonstration that records what the host gives it.
let mounted: { root: HTMLElement; params: unknown; env: DemoEnv } | undefined
const redraw = vi.fn()
const mount = vi.fn((root: HTMLElement, params: unknown, env: DemoEnv) => {
  mounted = { root, params, env }
  return { redraw }
})
const fake: Demo<unknown> = { mount }

const messages = {
  title: { sv: 'Titel', en: 'Title' },
  count: { sv: '{n} stycken', en: '{n} items' },
}

/** A step page as the site renders it: the step, the stage on its surround, and the host. */
function page(kind: string, data: unknown = { params: { start: 0.25 }, messages }): HTMLElement {
  document.body.innerHTML = `
    <article data-step="one">
      <div class="surround">
        <p class="simulation-label"><span data-l="sv">Simulerat tryck</span><span data-l="en">Simulated print</span></p>
        <div class="stage" data-stage data-demo="${kind}">
          <demo-host data-kind="${kind}">
            <script type="application/json">${JSON.stringify(data)}</script>
            <p data-demo-failed hidden><span data-l="sv">${failedText.sv}</span><span data-l="en">${failedText.en}</span></p>
          </demo-host>
        </div>
      </div>
    </article>`
  return document.querySelector('demo-host')!
}

async function mountedEnv(): Promise<DemoEnv> {
  page('fake')
  await vi.waitFor(() => expect(mount).toHaveBeenCalled())
  return mounted!.env
}

beforeAll(() => {
  defineHost({
    fake: async () => ({ default: fake }),
    broken: () => Promise.reject(new Error('network down')),
  })
})

beforeEach(() => {
  document.documentElement.lang = 'sv'
  mounted = undefined
  mount.mockClear()
  redraw.mockClear()
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('kindOf', () => {
  it('names the folder of a demonstration', () => {
    expect(kindOf('./room-light/demo.ts')).toBe('room-light')
  })
})

describe('<demo-host>', () => {
  it('mounts once with the parsed params and messages', async () => {
    const host = page('fake')
    await vi.waitFor(() => expect(mount).toHaveBeenCalledTimes(1))
    expect(mounted!.params).toEqual({ start: 0.25 })
    expect(host.contains(mounted!.root)).toBe(true)
    expect(mounted!.env.t('title')).toBe('Titel')
  })

  it('redraws on a language change, without mounting again', async () => {
    await mountedEnv()
    const before = redraw.mock.calls.length
    setLang('en')
    expect(redraw).toHaveBeenCalledTimes(before + 1)
    expect(mount).toHaveBeenCalledTimes(1)
  })

  it('aborts env.signal when the element is removed', async () => {
    const env = await mountedEnv()
    expect(env.signal.aborted).toBe(false)
    document.querySelector('demo-host')!.remove()
    expect(env.signal.aborted).toBe(true)
  })

  it('stops redrawing on language changes once removed', async () => {
    await mountedEnv()
    document.querySelector('demo-host')!.remove()
    const before = redraw.mock.calls.length
    setLang('en')
    expect(redraw).toHaveBeenCalledTimes(before)
  })

  it('gives the current language text of a message, with placeholders filled', async () => {
    const env = await mountedEnv()
    expect(env.lang).toBe('sv')
    expect(env.t('title')).toBe('Titel')
    expect(env.t('count', { n: 3 })).toBe('3 stycken')
    document.documentElement.lang = 'en'
    expect(env.lang).toBe('en')
    expect(env.t('title')).toBe('Title')
    expect(env.t('count', { n: 3 })).toBe('3 items')
  })

  it('throws, naming the kind and the key, for a missing message', async () => {
    const env = await mountedEnv()
    expect(() => env.t('nope')).toThrow(Error)
    expect(() => env.t('nope')).toThrow(/fake/)
    expect(() => env.t('nope')).toThrow(/nope/)
  })

  it('formats with a decimal comma in Swedish and a point in English', async () => {
    const env = await mountedEnv()
    expect(env.format(0.5, 1)).toBe('0,5')
    document.documentElement.lang = 'en'
    expect(env.format(0.5, 1)).toBe('0.5')
  })

  it('marks the step as used on the first interaction only', async () => {
    const env = await mountedEnv()
    const article = document.querySelector<HTMLElement>('[data-step]')!
    expect(article.hasAttribute('data-interacted')).toBe(false)
    env.interacted()
    expect(article.getAttribute('data-interacted')).toBe('')
    const observed: MutationRecord[] = []
    const observer = new MutationObserver((records) => observed.push(...records))
    observer.observe(article, { attributes: true })
    env.interacted()
    observed.push(...observer.takeRecords())
    observer.disconnect()
    expect(observed).toEqual([])
  })

  it('shows and hides the simulation label of its stage', async () => {
    const env = await mountedEnv()
    const surround = document.querySelector('.surround')!
    env.setSimulation(true)
    expect(surround.hasAttribute('data-simulated')).toBe(true)
    env.setSimulation(false)
    expect(surround.hasAttribute('data-simulated')).toBe(false)
  })

  it('announces through one polite live region', async () => {
    const env = await mountedEnv()
    env.announce('first')
    env.announce('second')
    const regions = document.querySelectorAll('demo-host [aria-live="polite"]')
    expect(regions).toHaveLength(1)
    expect(regions[0]!.textContent).toBe('second')
  })

  it('reads prefers-reduced-motion and gives base-prefixed asset paths', async () => {
    const env = await mountedEnv()
    expect(typeof env.reducedMotion).toBe('boolean')
    expect(env.asset('/photos/a.jpg')).toBe('/from-screen-to-paper/photos/a.jpg')
  })

  for (const kind of ['missing', 'broken']) {
    it(`shows the failure text and logs the error once for ${kind === 'missing' ? 'an unknown kind' : 'a loader that rejects'}`, async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const host = page(kind)
      const failed = host.querySelector<HTMLElement>('[data-demo-failed]')!
      await vi.waitFor(() => expect(failed.hidden).toBe(false))
      expect(failed.textContent).toContain(failedText.sv)
      expect(failed.textContent).toContain(failedText.en)
      expect(error).toHaveBeenCalledTimes(1)
      expect(String(error.mock.calls[0])).toContain(kind === 'missing' ? 'missing' : 'network down')
    })
  }
})
