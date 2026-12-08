import { describe, expect, it } from 'vitest'
import { createButton } from './button'

describe('createButton', () => {
  it('is a plain button with its label as its text, which calls back and follows the language on refresh', () => {
    let calls = 0
    let name = 'Papperet är ljusare'
    const b = createButton(() => name, () => calls++)
    expect(b.el.tagName).toBe('BUTTON')
    expect(b.el.type).toBe('button')
    expect(b.el.className).toBe('action')
    expect(b.el.textContent).toBe('Papperet är ljusare')
    b.el.click()
    expect(calls).toBe(1)
    name = 'The paper is brighter'
    b.refresh()
    expect(b.el.textContent).toBe('The paper is brighter')
  })
})
