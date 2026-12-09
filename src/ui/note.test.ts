import { describe, expect, it } from 'vitest'
import { createNote } from './note'

describe('createNote', () => {
  it('is a paragraph of class note that shows its text and follows it on refresh', () => {
    let name = 'Vanligt vitt papper.'
    const n = createNote(() => name)
    expect(n.el.tagName).toBe('P')
    expect(n.el.className).toBe('note')
    expect(n.el.textContent).toBe('Vanligt vitt papper.')
    expect(n.el.querySelector('a')).toBeNull()
    name = 'Plain white paper.'
    n.refresh()
    expect(n.el.textContent).toBe('Plain white paper.')
  })

  it('with a link, ends with a link to its address that follows its label on refresh', () => {
    let lang = 'sv'
    const n = createNote(
      () => (lang === 'sv' ? 'Antagen nivå.' : 'Assumed level.'),
      { href: '/base/step/paper-test/', label: () => (lang === 'sv' ? 'Gör papperstestet' : 'Take the paper test') },
    )
    const link = n.el.querySelector('a')!
    expect(n.el.lastElementChild).toBe(link)
    expect(link.className).toBe('note-link')
    expect(link.getAttribute('href')).toBe('/base/step/paper-test/')
    expect(link.textContent).toBe('Gör papperstestet')
    expect(n.el.firstElementChild!.textContent).toBe('Antagen nivå.')
    lang = 'en'
    n.refresh()
    expect(link.textContent).toBe('Take the paper test')
    expect(n.el.firstElementChild!.textContent).toBe('Assumed level.')
    expect(n.el.querySelector('a')).toBe(link)
  })
})
