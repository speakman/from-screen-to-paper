import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { setLang } from '../i18n/lang'
import { defineHost, kindOf } from './host'
import type { Demo, DemoEnv, DemoParts } from './types'

const ui = parse(readFileSync('src/content/ui.yaml', 'utf8')) as Record<string, { sv: string; en: string }>
const failedText = ui['demo.failed']!

// A fake demonstration that records what the host gives it; a test may replace `mount`'s behaviour.
let mounted: { parts: DemoParts; params: unknown; env: DemoEnv } | undefined
const redraw = vi.fn()
const record = (parts: DemoParts, params: unknown, env: DemoEnv) => {
  mounted = { parts, params, env }
  return { redraw }
}
const mount = vi.fn(record)
const fake: Demo<unknown> = { mount }

const messages = {
  title: { sv: 'Titel', en: 'Title' },
  count: { sv: '{n} stycken', en: '{n} items' },
}
// The `demo.*` texts of ui.yaml, without the prefix, as the page hands them over.
const shared = {
  'photo.failed': { sv: 'Bilden kunde inte laddas.', en: 'The picture could not be loaded.' },
  'print.level': { sv: 'Nivå {n}', en: 'Level {n}' },
}

/** A step page as the site renders it: the step, the stage on its surround with the host, the caption under it, and the controls area. */
function page(kind: string, data: unknown = { params: { start: 0.25 }, messages, shared }): HTMLElement {
  document.body.innerHTML = `
    <article data-step="one">
      <div class="work">
        <div class="surround">
          <div class="stage" data-stage data-demo="${kind}">
            <demo-host data-kind="${kind}">
              <script type="application/json">${JSON.stringify(data)}</script>
              <p data-demo-failed hidden><span data-l="sv">${failedText.sv}</span><span data-l="en">${failedText.en}</span></p>
            </demo-host>
          </div>
        </div>
        <div class="stage-caption" data-stage-caption></div>
        <p class="simulation-label"><span data-l="sv">Simulering — visar skillnaden, inte exakt resultat</span><span data-l="en">Simulation — shows the difference, not the exact result</span></p>
      </div>
      <div class="controls"><div data-demo-controls></div></div>
    </article>`
  return document.querySelector('demo-host')!
}

const controlsArea = () => document.querySelector<HTMLElement>('[data-demo-controls]')!
const captionArea = () => document.querySelector<HTMLElement>('[data-stage-caption]')!
const failure = () => document.querySelector<HTMLElement>('[data-demo-failed]')!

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
  mount.mockReset()
  mount.mockImplementation(record)
  redraw.mockReset()
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('kindOf', () => {
  it('names the folder of a demonstration', () => {
    expect(kindOf('./room-light/demo.ts')).toBe('room-light')
  })
})

describe('<demo-host>', () => {
  it('mounts once with the parsed params and messages, a stage in the host, the controls area and the caption', async () => {
    const host = page('fake')
    await vi.waitFor(() => expect(mount).toHaveBeenCalledTimes(1))
    expect(mounted!.params).toEqual({ start: 0.25 })
    expect(host.contains(mounted!.parts.stage)).toBe(true)
    expect(mounted!.parts.controls).toBe(controlsArea())
    expect(mounted!.parts.caption).toBe(captionArea())
    expect(mounted!.env.t('title')).toBe('Titel')
  })

  it('redraws on a language change, without mounting again', async () => {
    await mountedEnv()
    const before = redraw.mock.calls.length
    setLang('en')
    expect(redraw).toHaveBeenCalledTimes(before + 1)
    expect(mount).toHaveBeenCalledTimes(1)
  })

  it('refreshes the controls made through env on a language change, before redraw', async () => {
    const env = await mountedEnv()
    const slider = env.slider({
      min: 0,
      max: 1,
      step: 0.1,
      value: 0.5,
      label: () => env.t('title'),
      decrease: () => env.t('title'),
      increase: () => env.t('title'),
      onInput() {},
    })
    const view = env.segmented({ options: [{ id: 'a', label: () => env.t('title') }], value: 'a', label: () => env.t('title'), onChange() {} })
    const readout = env.readout(() => env.t('title'))
    const reset = env.reset(() => env.t('title'), () => {})
    const button = env.button(() => env.t('title'), () => {})
    const note = env.note(() => env.t('title'))
    const toggle = env.toggle({ label: () => env.t('title'), value: true, onChange() {} })
    const input = slider.el.querySelector('input')!
    const seen: string[] = []
    redraw.mockImplementation(() =>
      seen.push(
        [
          input.getAttribute('aria-label'),
          view.el.getAttribute('aria-label'),
          readout.el.textContent,
          reset.el.textContent,
          button.el.textContent,
          note.el.textContent,
          toggle.el.textContent,
        ].join('|'),
      ),
    )
    setLang('en')
    expect(note.el.matches('p.note')).toBe(true)
    expect(seen).toEqual(['Title|Title|Title |Title|Title|Title|Title'])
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

  it('gives a shared demonstration text in the current language, with placeholders filled', async () => {
    const env = await mountedEnv()
    expect(env.shared('photo.failed')).toBe('Bilden kunde inte laddas.')
    expect(env.shared('print.level', { n: 2 })).toBe('Nivå 2')
    document.documentElement.lang = 'en'
    expect(env.shared('photo.failed')).toBe('The picture could not be loaded.')
    expect(env.shared('print.level', { n: 2 })).toBe('Level 2')
  })

  it('throws, naming the kind and the key, for a missing shared text or a placeholder without a value', async () => {
    const env = await mountedEnv()
    expect(() => env.shared('nope')).toThrow(/fake/)
    expect(() => env.shared('nope')).toThrow(/demo\.nope/)
    // A step message is not a shared text, nor the other way round.
    expect(() => env.shared('title')).toThrow(/title/)
    expect(() => env.t('photo.failed')).toThrow(/photo\.failed/)
    expect(() => env.shared('print.level')).toThrow(/\{n\}/)
  })

  it('fails when the page hands over no shared texts', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    page('fake', { params: {}, messages })
    await vi.waitFor(() => expect(failure().hidden).toBe(false))
    expect(mount).not.toHaveBeenCalled()
    expect(String(error.mock.calls[0])).toContain('shared')
  })

  it('throws, naming the kind and the key, for a missing message', async () => {
    const env = await mountedEnv()
    expect(() => env.t('nope')).toThrow(Error)
    expect(() => env.t('nope')).toThrow(/fake/)
    expect(() => env.t('nope')).toThrow(/nope/)
  })

  it('throws, naming the kind, the key and the placeholder, for a placeholder without a value', async () => {
    const env = await mountedEnv()
    for (const vars of [undefined, { m: 1 }]) {
      expect(() => env.t('count', vars)).toThrow(/fake/)
      expect(() => env.t('count', vars)).toThrow(/count/)
      expect(() => env.t('count', vars)).toThrow(/\{n\}/)
    }
  })

  it('formats in the notation of the current language', async () => {
    const env = await mountedEnv()
    expect(env.format(0.5, 1)).toBe('0,5')
    expect(env.format(2, 2)).toBe('2,00')
    expect(env.format(1 / 3)).toBe('0,333')
    expect(env.format(1e21)).not.toMatch(/e/i)
    document.documentElement.lang = 'en'
    expect(env.format(0.5, 1)).toBe('0.5')
    expect(env.format(1 / 3)).toBe('0.333')
    expect(env.format(1e-7)).toBe('0')
    expect(env.format(-0.001, 0)).toBe('0')
    expect(env.format(-0.0001)).toBe('0')
    expect(env.format(-0.5, 1)).toMatch(/^[-\u2212]0\.5$/)
  })

  it('gives the base-prefixed address of another step', async () => {
    const env = await mountedEnv()
    expect(env.stepHref('room-light')).toBe('/from-screen-to-paper/step/room-light/')
  })

  it('refreshes a part handed over with keep() on a language change, before redraw', async () => {
    const env = await mountedEnv()
    const order: string[] = []
    const part = { refresh: () => order.push('refresh') }
    expect(env.keep(part)).toBe(part)
    redraw.mockImplementation(() => order.push('redraw'))
    setLang('en')
    expect(order).toEqual(['refresh', 'redraw'])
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

  it('keeps the simulation label room from its first setSimulation call, on or off, and gives it up on failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const env = await mountedEnv()
    const surround = document.querySelector('.surround')!
    expect(surround.hasAttribute('data-simulation-room')).toBe(false)
    env.setSimulation(false)
    expect(surround.hasAttribute('data-simulation-room')).toBe(true)
    expect(surround.hasAttribute('data-simulated')).toBe(false)
    env.setSimulation(true)
    env.setSimulation(false)
    expect(surround.hasAttribute('data-simulation-room')).toBe(true)
    env.fail(new Error('gone'))
    expect(surround.hasAttribute('data-simulation-room')).toBe(false)
  })

  it('keeps a readout silent while the demonstration mounts, and lets it announce every text after, the first included', async () => {
    let early: ReturnType<DemoEnv['readout']> | undefined
    let late: ReturnType<DemoEnv['readout']> | undefined
    let given: DemoEnv | undefined
    mount.mockImplementation((parts, params, env) => {
      given = env
      early = env.readout(() => 'Antal')
      late = env.readout(() => 'Resultat')
      parts.controls.append(early.el, late.el)
      early.set('3 steg')
      // While mounting, neither is live.
      expect(early.el.querySelector('output')!.getAttribute('aria-live')).toBe('off')
      expect(late.el.querySelector('output')!.getAttribute('aria-live')).toBe('off')
      return record(parts, params, env)
    })
    page('fake')
    await vi.waitFor(() => expect(mount).toHaveBeenCalled())
    await vi.waitFor(() => expect(early!.el.querySelector('output')!.getAttribute('aria-live')).toBe('polite'))
    // The text set while mounting is in place; the first text of the other, set later, is written into a live region.
    expect(early!.el.querySelector('output')!.textContent).toBe('3 steg')
    expect(late!.el.querySelector('output')!.getAttribute('aria-live')).toBe('polite')
    late!.set('Papperet är ljusare')
    expect(late!.el.querySelector('output')!.textContent).toBe('Papperet är ljusare')
    // A readout made after mount is live from the start.
    expect(given!.readout(() => 'X').el.querySelector('output')!.getAttribute('aria-live')).toBe('polite')
  })

  it('announces through one polite live region', async () => {
    const env = await mountedEnv()
    env.announce('first')
    env.announce('second')
    const regions = document.querySelectorAll('demo-host [aria-live="polite"]')
    expect(regions).toHaveLength(1)
    expect(regions[0]!.textContent).toBe('second')
  })

  it('clears the live region on a language change, before redraw, without announcing again', async () => {
    const env = await mountedEnv()
    const region = document.querySelector('demo-host [aria-live="polite"]')!
    env.announce('Papperets vita')
    const seen: string[] = []
    redraw.mockImplementation(() => seen.push(region.textContent ?? ''))
    setLang('en')
    expect(seen).toEqual([''])
    expect(region.textContent).toBe('')
  })

  it('reads prefers-reduced-motion and gives base-prefixed asset paths', async () => {
    const env = await mountedEnv()
    expect(typeof env.reducedMotion).toBe('boolean')
    expect(env.asset('/photos/a.jpg')).toBe('/from-screen-to-paper/photos/a.jpg')
  })

  for (const kind of ['missing', 'broken']) {
    it(`shows the failure text and logs the error once for ${kind === 'missing' ? 'an unknown kind' : 'a loader that rejects'}`, async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      page(kind)
      await vi.waitFor(() => expect(failure().hidden).toBe(false))
      expect(failure().textContent).toContain(failedText.sv)
      expect(failure().textContent).toContain(failedText.en)
      expect(error).toHaveBeenCalledTimes(1)
      expect(String(error.mock.calls[0])).toContain(kind)
      expect(String(error.mock.calls[0])).toContain(kind === 'missing' ? 'no demonstration of this kind' : 'network down')
    })
  }

  it('leaves nothing behind when mount throws', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    let env: DemoEnv | undefined
    const onLangChangeListener = vi.fn()
    mount.mockImplementation((parts, _params, given) => {
      env = given
      parts.stage.append(document.createElement('canvas'))
      parts.controls.append(given.slider({ min: 0, max: 1, step: 1, value: 0, label: () => 'L', decrease: () => '-', increase: () => '+', onInput() {} }).el)
      parts.caption.append(document.createElement('p'))
      given.setSimulation(true)
      document.addEventListener('langchange', onLangChangeListener, { signal: given.signal })
      throw new Error('mount broke')
    })
    const host = page('fake')
    await vi.waitFor(() => expect(failure().hidden).toBe(false))
    expect(host.querySelector('canvas, .demo-stage, [aria-live]')).toBeNull()
    expect(controlsArea().childElementCount).toBe(0)
    expect(captionArea().childElementCount).toBe(0)
    expect(document.querySelector('.surround')!.hasAttribute('data-simulated')).toBe(false)
    expect(env!.signal.aborted).toBe(true)
    setLang('en')
    expect(onLangChangeListener).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalledTimes(1)
    expect(String(error.mock.calls[0])).toContain('fake')
    expect(String(error.mock.calls[0])).toContain('mount broke')
  })

  it('stops the demonstration when redraw throws, logging once', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const env = await mountedEnv()
    redraw.mockImplementation(() => {
      throw new Error('redraw broke')
    })
    setLang('en')
    setLang('sv')
    expect(redraw).toHaveBeenCalledTimes(1)
    expect(error).toHaveBeenCalledTimes(1)
    expect(String(error.mock.calls[0])).toContain('fake')
    expect(String(error.mock.calls[0])).toContain('redraw broke')
    expect(failure().hidden).toBe(false)
    expect(document.querySelector('demo-host .demo-stage')).toBeNull()
    expect(env.signal.aborted).toBe(true)
  })

  const slider = (env: DemoEnv, onInput: () => void) =>
    env.slider({ min: 0, max: 1, step: 1, value: 0, label: () => 'L', decrease: () => '-', increase: () => '+', onInput })

  const stopsAfterOneLog = async (error: ReturnType<typeof vi.spyOn>, env: DemoEnv, message: string) => {
    expect(error).toHaveBeenCalledTimes(1)
    expect(String(error.mock.calls[0])).toContain('fake')
    expect(String(error.mock.calls[0])).toContain(message)
    expect(failure().hidden).toBe(false)
    expect(document.querySelector('demo-host .demo-stage')).toBeNull()
    expect(controlsArea().childElementCount).toBe(0)
    expect(env.signal.aborted).toBe(true)
    setLang('en')
    expect(redraw).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalledTimes(1)
  }

  it('stops the demonstration when a control callback throws', async () => {
    const cases: [string, (env: DemoEnv) => void][] = [
      [
        'onInput',
        (env) => {
          const s = slider(env, () => {
            throw new Error('onInput broke')
          })
          controlsArea().append(s.el)
          s.el.querySelector<HTMLButtonElement>('[data-step="up"]')!.click()
        },
      ],
      [
        'onCommit',
        (env) => {
          const s = env.slider({
            min: 0,
            max: 1,
            step: 1,
            value: 0,
            label: () => 'L',
            decrease: () => '-',
            increase: () => '+',
            onInput() {},
            onCommit() {
              throw new Error('onCommit broke')
            },
          })
          s.el.querySelector<HTMLButtonElement>('[data-step="up"]')!.click()
        },
      ],
      [
        'onChange',
        (env) => {
          const view = env.segmented({
            options: [
              { id: 'a', label: () => 'A' },
              { id: 'b', label: () => 'B' },
            ],
            value: 'a',
            label: () => 'V',
            onChange() {
              throw new Error('onChange broke')
            },
          })
          view.el.querySelector<HTMLButtonElement>('[data-option="b"]')!.click()
        },
      ],
      [
        'onReset',
        (env) => {
          env
            .reset(
              () => 'R',
              () => {
                throw new Error('onReset broke')
              },
            )
            .el.click()
        },
      ],
      [
        'toggle onChange',
        (env) => {
          env
            .toggle({
              label: () => 'S',
              value: false,
              onChange() {
                throw new Error('toggle onChange broke')
              },
            })
            .el.click()
        },
      ],
      [
        'onClick',
        (env) => {
          env
            .button(
              () => 'B',
              () => {
                throw new Error('onClick broke')
              },
            )
            .el.click()
        },
      ],
    ]
    for (const [name, use] of cases) {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      redraw.mockReset()
      document.documentElement.lang = 'sv'
      const env = await mountedEnv()
      expect(() => use(env)).not.toThrow()
      await stopsAfterOneLog(error, env, `${name} broke`)
      error.mockRestore()
      mount.mockClear()
    }
  })

  it('stops the demonstration when it calls env.fail()', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const env = await mountedEnv()
    controlsArea().append(slider(env, () => {}).el)
    env.fail(new Error('photo did not load'))
    env.fail(new Error('second report'))
    await stopsAfterOneLog(error, env, 'photo did not load')
  })

  describe('on a resize', () => {
    let observe: (width: number) => void
    let frames: FrameRequestCallback[]

    beforeEach(() => {
      frames = []
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            observe = (width) => callback([{ contentRect: { width } } as ResizeObserverEntry], this as unknown as ResizeObserver)
          }
          observe() {}
          disconnect() {}
        },
      )
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
      vi.stubGlobal('cancelAnimationFrame', () => {})
    })

    const runFrames = () => frames.splice(0).forEach((cb) => cb(0))

    it('redraws once per frame after the width changes, and not for an unchanged width', async () => {
      await mountedEnv()
      observe(300) // the size it was mounted at
      runFrames()
      expect(redraw).not.toHaveBeenCalled()

      observe(400)
      observe(500)
      runFrames()
      expect(redraw).toHaveBeenCalledTimes(1)

      observe(500)
      runFrames()
      expect(redraw).toHaveBeenCalledTimes(1)

      observe(320)
      runFrames()
      expect(redraw).toHaveBeenCalledTimes(2)
      expect(mount).toHaveBeenCalledTimes(1)
    })
  })
})
