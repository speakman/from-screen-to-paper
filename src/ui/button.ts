// A plain action button with a text label, for a demonstration's one-off action
// (such as "the paper is brighter even at full brightness").
import type { Text } from './text'

export function createButton(label: Text, onClick: () => void): { el: HTMLButtonElement; refresh(): void } {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'action'
  el.addEventListener('click', onClick)

  const refresh = (): void => {
    el.textContent = label()
  }
  refresh()

  return { el, refresh }
}
