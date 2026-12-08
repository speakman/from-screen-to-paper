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
