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
    expect(r.el.textContent).toContain('Nivå')
    name = 'Level'
    r.refresh()
    expect(r.el.textContent).toContain('Level')
    expect(r.el.textContent).not.toContain('Nivå')
    expect(value.textContent).toBe('42 %')
  })
})
