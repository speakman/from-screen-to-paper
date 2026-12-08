import { describe, expect, it } from 'vitest'
import { createReset } from './reset'

describe('createReset', () => {
  it('is a button that calls back and follows the language on refresh', () => {
    let calls = 0
    let name = 'Börja om'
    const r = createReset(() => name, () => calls++)
    expect(r.el.type).toBe('button')
    expect(r.el.textContent).toContain('Börja om')
    r.el.click()
    expect(calls).toBe(1)
    name = 'Reset'
    r.refresh()
    expect(r.el.textContent).toContain('Reset')
    expect(r.el.textContent).not.toContain('Börja om')
  })
})
