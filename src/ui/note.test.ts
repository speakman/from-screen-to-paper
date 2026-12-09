import { describe, expect, it } from 'vitest'
import { createNote } from './note'

describe('createNote', () => {
  it('is a paragraph of class note that shows its text and follows it on refresh', () => {
    let name = 'Vanligt vitt papper.'
    const n = createNote(() => name)
    expect(n.el.tagName).toBe('P')
    expect(n.el.className).toBe('note')
    expect(n.el.textContent).toBe('Vanligt vitt papper.')
    name = 'Plain white paper.'
    n.refresh()
    expect(n.el.textContent).toBe('Plain white paper.')
  })
})
