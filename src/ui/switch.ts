// A switch for something that is on or off, as a native button with the role
// `switch`: its label, then a track with a knob. On, the track is filled with
// ink and a light knob stands at its right; off, the track is sunk and a dark
// knob stands at its left. The whole row is the target, and the keyboard works
// it as a button. Disabled, it keeps its state for when it is enabled again.
import type { Text } from './text'

export function createSwitch(o: { label: Text; value: boolean; onChange(on: boolean): void }): {
  el: HTMLButtonElement
  value: boolean
  disabled: boolean
  refresh(): void
} {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'switch'
  el.setAttribute('role', 'switch')

  const label = document.createElement('span')
  label.className = 'switch-label'
  const track = document.createElement('span')
  track.className = 'switch-track'
  track.setAttribute('aria-hidden', 'true')
  const knob = document.createElement('span')
  knob.className = 'switch-knob'
  track.append(knob)
  el.append(label, track)

  let value = o.value
  const show = (): void => {
    el.setAttribute('aria-checked', String(value))
  }

  el.addEventListener('click', () => {
    value = !value
    show()
    o.onChange(value)
  })

  const refresh = (): void => {
    label.textContent = o.label()
    show()
  }
  refresh()

  return {
    el,
    get value() {
      return value
    },
    /** Sets the state without reporting it. */
    set value(on: boolean) {
      value = on
      show()
    },
    get disabled() {
      return el.disabled
    },
    set disabled(off: boolean) {
      el.disabled = off
    },
    refresh,
  }
}
