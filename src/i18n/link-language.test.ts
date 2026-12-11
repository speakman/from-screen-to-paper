import { afterEach, expect, it, vi } from 'vitest'
import { setLang } from './lang'
import { keepLinkContext } from './link-language'

const base = '/from-screen-to-paper/'
const lifetime = new AbortController()

afterEach(() => {
  lifetime.abort()
  document.body.replaceChildren()
  history.replaceState(null, '', '/')
  localStorage.clear()
})

it('keeps the language of a shared URL on course links, including links added later', async () => {
  history.replaceState(null, '', base + '?lang=sv')
  document.documentElement.lang = 'sv'
  document.body.innerHTML = `
    <a id="lesson" href="${base}step/one/?via=sample#try">Lesson</a>
    <a id="skip" href="#main">Skip</a>
    <a id="download" href="${base}reference.jpg" download>Photo</a>
    <a id="external" href="https://example.org/">External</a>
  `
  keepLinkContext(lifetime.signal)
  const link = (id: string) => document.querySelector('#' + id)?.getAttribute('href')
  expect(link('lesson')).toBe(base + 'step/one/?via=sample&lang=sv#try')
  expect(link('skip')).toBe('#main')
  expect(link('download')).toBe(base + 'reference.jpg')
  expect(link('external')).toBe('https://example.org/')

  const resume = document.createElement('a')
  resume.href = base
  document.body.append(resume)
  resume.href = base + 'step/two/'
  await expect.poll(() => resume.getAttribute('href')).toBe(base + 'step/two/?lang=sv')

  setLang('en')
  expect(link('lesson')).toBe(base + 'step/one/?via=sample&lang=en#try')
  expect(resume.getAttribute('href')).toBe(base + 'step/two/?lang=en')
})

it('carries the active route to matching lesson links, even from a URL without a shared language', async () => {
  const controller = new AbortController()
  vi.resetModules()
  vi.stubEnv('BASE_URL', '/')
  const { keepLinkContext } = await import('./link-language')
  history.replaceState(null, '', '/step/two/?via=sample')
  document.body.innerHTML = `
    <template data-via="sample" data-route-steps="one two"></template>
    <a id="lesson" href="/step/one/#try">Lesson</a>
    <a id="outside" href="/step/three/">Outside the walk</a>
    <a id="leave" data-leave-via href="/step/two/">Leave the walk</a>
  `
  try {
    keepLinkContext(controller.signal)
    const link = (id: string) => document.querySelector('#' + id)?.getAttribute('href')
    expect(link('lesson')).toBe('/step/one/?via=sample#try')
    expect(link('outside')).toBe('/step/three/')
    expect(link('leave')).toBe('/step/two/')
    const note = document.createElement('a')
    note.href = '/step/one/'
    document.body.append(note)
    await expect.poll(() => note.getAttribute('href')).toBe('/step/one/?via=sample')
  } finally {
    controller.abort()
    vi.unstubAllEnvs()
  }
})
