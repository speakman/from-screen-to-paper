import { describe, expect, it } from 'vitest'
import { createSegmented } from './segmented'

type View = 'plain' | 'simulated' | 'both'

function make(onChange: (id: View) => void = () => {}, label = () => 'View') {
  return createSegmented<View>({
    options: [
      { id: 'plain', label: () => 'Plain' },
      { id: 'simulated', label: () => 'Simulated' },
      { id: 'both', label: () => 'Both' },
    ],
    value: 'plain',
    label,
    onChange,
  })
}

const radios = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[role="radio"]')]
const checked = (el: HTMLElement) => radios(el).filter((r) => r.getAttribute('aria-checked') === 'true')
const key = (target: HTMLElement, name: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))

describe('createSegmented', () => {
  it('is a labelled radio group with exactly one option checked', () => {
    const s = make()
    expect(s.el.getAttribute('role')).toBe('radiogroup')
    expect(s.el.getAttribute('aria-label')).toBe('View')
    expect(checked(s.el)).toHaveLength(1)
    expect(checked(s.el)[0]!.dataset.option).toBe('plain')
  })

  it('moves the choice with the arrow keys and wraps at both ends', () => {
    const seen: View[] = []
    const s = make((id) => seen.push(id))
    document.body.append(s.el)
    key(radios(s.el)[0]!, 'ArrowRight')
    expect(s.value).toBe('simulated')
    key(radios(s.el)[1]!, 'ArrowDown')
    expect(s.value).toBe('both')
    key(radios(s.el)[2]!, 'ArrowRight')
    expect(s.value).toBe('plain') // wraps forward
    key(radios(s.el)[0]!, 'ArrowLeft')
    expect(s.value).toBe('both') // wraps back
    key(radios(s.el)[2]!, 'ArrowUp')
    expect(s.value).toBe('simulated')
    expect(seen).toEqual(['simulated', 'both', 'plain', 'both', 'simulated'])
    expect(checked(s.el)).toHaveLength(1)
    expect(document.activeElement).toBe(radios(s.el)[1])
    s.el.remove()
  })

  it('keeps only the checked option in the tab order', () => {
    const s = make()
    key(radios(s.el)[0]!, 'ArrowRight')
    expect(radios(s.el).map((r) => r.tabIndex)).toEqual([-1, 0, -1])
  })

  it('prevents the arrow keys from doing anything else', () => {
    const s = make()
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    radios(s.el)[0]!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('chooses on click, and reports nothing when the chosen option is clicked again', () => {
    const seen: View[] = []
    const s = make((id) => seen.push(id))
    radios(s.el)[2]!.click()
    radios(s.el)[2]!.click()
    expect(s.value).toBe('both')
    expect(seen).toEqual(['both'])
    expect(checked(s.el).map((r) => r.dataset.option)).toEqual(['both'])
  })

  it('takes a value set from outside without reporting it', () => {
    const seen: View[] = []
    const s = make((id) => seen.push(id))
    s.value = 'simulated'
    expect(checked(s.el).map((r) => r.dataset.option)).toEqual(['simulated'])
    expect(seen).toEqual([])
  })

  it('refuses a value that is not one of the options, at creation and later', () => {
    expect(() =>
      createSegmented<View>({
        options: [{ id: 'plain', label: () => 'Plain' }],
        value: 'both',
        label: () => 'View',
        onChange() {},
      }),
    ).toThrow(/"both"/)
    const s = make()
    expect(() => {
      s.value = 'other' as View
    }).toThrow(/"other"/)
    expect(s.value).toBe('plain')
    expect(checked(s.el)).toHaveLength(1)
  })

  it('re-reads its labels on refresh', () => {
    let name = 'Vy'
    const s = make(() => {}, () => name)
    name = 'View'
    s.refresh()
    expect(s.el.getAttribute('aria-label')).toBe('View')
    expect(radios(s.el).map((r) => r.textContent)).toEqual(['Plain', 'Simulated', 'Both'])
  })
})
