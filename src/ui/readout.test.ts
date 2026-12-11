import { describe, expect, it } from 'vitest'
import { createReadout } from './readout'

describe('createReadout', () => {
  it('shows its label and the value, which it announces politely', () => {
    let name = 'Nivå'
    const r = createReadout(() => name)
    r.set('42 %')
    const value = r.el.querySelector('output')!
    expect(value.textContent).toBe('42 %')
    expect(value.getAttribute('aria-live')).toBe('polite')
    const labelledBy = value.getAttribute('aria-labelledby')!
    expect(r.el.querySelector(`[id="${labelledBy}"]`)!.textContent).toBe('Nivå')
    expect(createReadout(() => 'x').el.querySelector('output')!.getAttribute('aria-labelledby')).not.toBe(labelledBy)
    expect(r.el.textContent).toContain('Nivå')
    name = 'Level'
    r.refresh()
    expect(r.el.textContent).toContain('Level')
    expect(r.el.textContent).not.toContain('Nivå')
    expect(value.textContent).toBe('42 %')
  })

  it('does not announce the first text it is given, and announces every later change', () => {
    const r = createReadout(() => 'Nivå')
    document.body.append(r.el)
    const value = r.el.querySelector('output')!
    // Each text written into the output, with whether the output was live when it was written.
    const written: [string, boolean][] = []
    const observer = new MutationObserver(() => {})
    observer.observe(value, { childList: true, attributes: true, attributeFilter: ['aria-live'] })
    const take = () => {
      for (const record of observer.takeRecords()) {
        if (record.type === 'childList' && record.addedNodes.length > 0) written.push([value.textContent ?? '', liveBefore])
        if (record.type === 'attributes') liveBefore = value.getAttribute('aria-live') === 'polite'
      }
    }
    let liveBefore = value.getAttribute('aria-live') === 'polite'
    r.set('42 %')
    take()
    r.set('43 %')
    take()
    observer.disconnect()
    r.el.remove()
    expect(written).toEqual([
      ['42 %', false],
      ['43 %', true],
    ])
    expect(value.getAttribute('aria-live')).toBe('polite')
  })

  it('announces the first non-empty text after an empty first one', () => {
    const r = createReadout(() => 'Nivå')
    const value = r.el.querySelector('output')!
    r.set('')
    expect(value.getAttribute('aria-live')).toBe('polite')
    r.set('42 %')
    expect(value.textContent).toBe('42 %')
  })

  it('leaves the value alone when it is set to the text it already shows, so that it is not announced again', () => {
    const r = createReadout(() => 'Nivå')
    r.set('42 %')
    const value = r.el.querySelector('output')!
    const shown = value.firstChild
    r.set('42 %')
    expect(value.firstChild).toBe(shown)
    r.set('43 %')
    expect(value.firstChild).not.toBe(shown)
    expect(value.textContent).toBe('43 %')
  })
})

describe('the figure of a readout', () => {
  const figure = (r: ReturnType<typeof createReadout>) => r.el.querySelector<HTMLElement>('.readout-figure')

  it('shows a short reading large beside the sentence, hidden from assistive technology', () => {
    const r = createReadout(() => 'Resultat')
    r.set('a', '≈3×')
    const shown = figure(r)!
    expect(shown.textContent).toBe('≈3×')
    expect(shown.getAttribute('aria-hidden')).toBe('true')
    expect(shown.hidden).toBe(false)
    expect(shown.contains(r.el.querySelector('output'))).toBe(false)
    expect(r.el.querySelector('output')!.textContent).toBe('a')
  })

  it('shows no figure when set without one, also after a figure was shown', () => {
    const r = createReadout(() => 'Resultat')
    r.set('a')
    expect(figure(r) === null || figure(r)!.hidden).toBe(true)
    r.set('a', '≈3×')
    r.set('a')
    expect(figure(r) === null || figure(r)!.hidden).toBe(true)
    expect(r.el.querySelector('output')!.textContent).toBe('a')
  })

  it('leaves the sentence alone when only the figure changes', () => {
    const r = createReadout(() => 'Resultat')
    r.set('a', '≈3×')
    const shown = r.el.querySelector('output')!.firstChild
    r.set('a', '≈4×')
    expect(r.el.querySelector('output')!.firstChild).toBe(shown)
    expect(figure(r)!.textContent).toBe('≈4×')
  })
})
