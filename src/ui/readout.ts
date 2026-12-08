// A labelled value in tabular figures, announced politely to screen readers
// whenever it changes.
import type { Text } from './text'

export function createReadout(label: Text): { el: HTMLElement; set(text: string): void; refresh(): void } {
  const el = document.createElement('p')
  el.className = 'readout'
  const name = document.createElement('span')
  name.className = 'readout-label'
  const output = document.createElement('output')
  output.setAttribute('aria-live', 'polite')
  el.append(name, ' ', output)

  const refresh = (): void => {
    name.textContent = label()
  }
  refresh()

  return {
    el,
    set(text: string) {
      output.textContent = text
    },
    refresh,
  }
}
