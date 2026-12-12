import { describe, expect, it } from 'vitest'
import { createReadout } from './readout'

describe('createReadout', () => {
  it('keeps a luminance unit together without changing or repeating the announcement', () => {
    const r = createReadout(() => 'Luminans')
    const take = recordWrites(r)
    const text = 'Ungefär 25 cd/m² i räkneexemplet.'
    r.announceChanges()
    r.set(text)
    r.set(text)
    expect(r.el.querySelector('.readout-unit')?.textContent).toBe('cd/m²')
    expect(take()).toEqual([[text, true]])
  })

  it('shows its label and the value, which it announces politely once told to', () => {
    let name = 'Nivå'
    const r = createReadout(() => name)
    r.announceChanges()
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

  /** Each text written into the readout's output, with whether the output was live when it was written. */
  function recordWrites(r: ReturnType<typeof createReadout>) {
    const value = r.el.querySelector('output')!
    const written: [string, boolean][] = []
    const observer = new MutationObserver(() => {})
    observer.observe(value, { childList: true, attributes: true, attributeFilter: ['aria-live'] })
    let live = value.getAttribute('aria-live') === 'polite'
    return () => {
      for (const record of observer.takeRecords()) {
        if (record.type === 'childList' && record.addedNodes.length > 0) written.push([value.textContent ?? '', live])
        if (record.type === 'attributes') live = value.getAttribute('aria-live') === 'polite'
      }
      return written
    }
  }

  it('is silent until it is told to announce, then announces every change, the first included', () => {
    const r = createReadout(() => 'Nivå')
    const value = r.el.querySelector('output')!
    const take = recordWrites(r)
    r.set('42 %')
    take()
    // An output is a live region by its role (status); silent only when marked off.
    expect(value.getAttribute('aria-live')).toBe('off')
    r.announceChanges()
    r.set('43 %')
    expect(take()).toEqual([
      ['42 %', false],
      ['43 %', true],
    ])
  })

  it('is marked silent from its creation, since an output is a live region by its role', () => {
    expect(createReadout(() => 'Nivå').el.querySelector('output')!.getAttribute('aria-live')).toBe('off')
  })

  it('announces its very first text when it was told to announce before any', () => {
    const r = createReadout(() => 'Nivå')
    const take = recordWrites(r)
    r.announceChanges()
    r.set('42 %')
    expect(take()).toEqual([['42 %', true]])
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
