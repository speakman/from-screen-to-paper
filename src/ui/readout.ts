// A labelled result in tabular figures, announced politely to screen readers
// whenever it changes. A caller updates it when a value is committed, not on
// every drag event: the range input already announces its own value. Setting
// the text it already shows changes nothing, so a redraw is not announced again.
// The first text it is given, usually while the page loads, is not announced:
// the output becomes a live region only once it holds that text. A readout
// that has nothing to say at first is given an empty text, so that the first
// result it shows later is announced.
//
// A short reading (such as "≈3×") can be shown large beside the sentence as its
// figure. The figure is hidden from assistive technology, because the sentence
// already says it.
import type { Text } from './text'

let count = 0

export function createReadout(label: Text): { el: HTMLElement; set(text: string, figure?: string): void; refresh(): void } {
  const el = document.createElement('p')
  el.className = 'readout'
  const name = document.createElement('span')
  name.className = 'readout-label'
  name.id = `readout-label-${++count}`
  const shownFigure = document.createElement('span')
  shownFigure.className = 'readout-figure'
  shownFigure.setAttribute('aria-hidden', 'true')
  shownFigure.hidden = true
  const output = document.createElement('output')
  output.setAttribute('aria-labelledby', name.id)
  el.append(name, ' ', shownFigure, output)

  const refresh = (): void => {
    name.textContent = label()
  }
  refresh()

  return {
    el,
    set(text: string, figure?: string) {
      shownFigure.hidden = figure === undefined
      shownFigure.textContent = figure ?? ''
      if (output.textContent !== text) output.textContent = text
      output.setAttribute('aria-live', 'polite')
    },
    refresh,
  }
}
