import { afterEach, expect, it } from 'vitest'
import { setLang } from './lang'
import { keepLinkLanguage } from './link-language'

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
  keepLinkLanguage(lifetime.signal)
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
