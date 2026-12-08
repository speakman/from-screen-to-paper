// The button that puts a demonstration back to where it started.
import type { Text } from './text'

export function createReset(label: Text, onReset: () => void): { el: HTMLButtonElement; refresh(): void } {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'reset'
  // A circular arrow before the label.
  el.innerHTML =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
  const name = document.createElement('span')
  el.append(name)
  el.addEventListener('click', onReset)

  const refresh = (): void => {
    name.textContent = label()
  }
  refresh()

  return { el, refresh }
}
