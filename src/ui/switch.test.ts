import { describe, expect, it } from 'vitest'
import { createSwitch } from './switch'

function make(onChange: (on: boolean) => void = () => {}, label = () => 'Simulate', value = true) {
  return createSwitch({ label, value, onChange })
}

describe('createSwitch', () => {
  it('is a native button with role switch, named by its label, its state in aria-checked', () => {
    const s = make()
    expect(s.el.tagName).toBe('BUTTON')
    expect(s.el.type).toBe('button')
    expect(s.el.getAttribute('role')).toBe('switch')
    expect(s.el.getAttribute('aria-checked')).toBe('true')
    expect(s.el.hasAttribute('aria-label')).toBe(false)
    expect(s.el.textContent).toBe('Simulate')
    expect(s.value).toBe(true)
    expect(make(() => {}, () => 'Off', false).el.getAttribute('aria-checked')).toBe('false')
  })

  it('turns over on a click and reports the new state', () => {
    const seen: boolean[] = []
    const s = make((on) => seen.push(on))
    s.el.click()
    expect(s.value).toBe(false)
    expect(s.el.getAttribute('aria-checked')).toBe('false')
    s.el.click()
    expect(s.value).toBe(true)
    expect(s.el.getAttribute('aria-checked')).toBe('true')
    expect(seen).toEqual([false, true])
  })

  it('draws its state as a track and a knob that the name leaves out', () => {
    const s = make()
    const track = s.el.querySelector('.switch-track')!
    expect(track.getAttribute('aria-hidden')).toBe('true')
    expect(track.querySelector('.switch-knob')).not.toBeNull()
    expect(track.textContent).toBe('')
  })

  it('when disabled is announced as such, ignores clicks and keeps its state for when it is enabled again', () => {
    const seen: boolean[] = []
    const s = make((on) => seen.push(on), () => 'Simulate', false)
    s.disabled = true
    expect(s.el.disabled).toBe(true)
    expect(s.disabled).toBe(true)
    s.el.click()
    expect(seen).toEqual([])
    expect(s.el.getAttribute('aria-checked')).toBe('false')
    s.disabled = false
    expect(s.el.disabled).toBe(false)
    s.el.click()
    expect(seen).toEqual([true])
  })

  it('sets its state without reporting it', () => {
    const seen: boolean[] = []
    const s = make((on) => seen.push(on))
    s.value = false
    expect(s.el.getAttribute('aria-checked')).toBe('false')
    expect(seen).toEqual([])
  })

  it('reads its label again on refresh', () => {
    let text = 'Simulera'
    const s = make(() => {}, () => text)
    text = 'Simulate'
    s.refresh()
    expect(s.el.textContent).toBe('Simulate')
    expect(s.el.querySelector('.switch-track')).not.toBeNull()
  })
})
