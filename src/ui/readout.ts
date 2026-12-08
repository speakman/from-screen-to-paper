// A labelled value in tabular figures, announced politely to screen readers
// whenever it changes. A caller updates it when a value is committed, not on
// every drag event: the range input already announces its own value. Setting
// the text it already shows changes nothing, so a redraw is not announced again.
import type { Text } from './text'

let count = 0

export function createReadout(label: Text): { el: HTMLElement; set(text: string): void; refresh(): void } {
  const el = document.createElement('p')
  el.className = 'readout'
  const name = document.createElement('span')
  name.className = 'readout-label'
  name.id = `readout-label-${++count}`
  const output = document.createElement('output')
  output.setAttribute('aria-live', 'polite')
  output.setAttribute('aria-labelledby', name.id)
  el.append(name, ' ', output)

  const refresh = (): void => {
    name.textContent = label()
  }
  refresh()

  return {
    el,
    set(text: string) {
      if (output.textContent !== text) output.textContent = text
    },
    refresh,
  }
}
