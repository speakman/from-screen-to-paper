// A labelled result in tabular figures, announced politely to screen readers
// whenever it changes. A caller updates it when a value is committed, not on
// every drag event: the range input already announces its own value. Setting
// the text it already shows changes nothing, so a redraw is not announced again.
// An `<output>` is a live region by its role (status), so it starts marked
// `aria-live="off"`. It is silent until `announceChanges()` makes it polite: the
// host calls it once the demonstration has mounted, so that what a readout
// shows when the page loads is not announced, and every text set after that,
// the first included, is.
//
// A short reading (such as "≈3×") can be shown large beside the sentence as its
// figure. The figure is hidden from assistive technology, because the sentence
// already says it.
import type { Text } from './text'

let count = 0

// Browsers may break a unit at the slash. Keep short compound units intact
// without adding characters to the text read by assistive technology.
function reading(text: string): string | HTMLElement {
  const parts = text.split(/(?<!\S)(\p{L}{1,3}\/\p{L}{1,3}[²³]?[.,]?)(?=\s|$)/u)
  if (parts.length === 1) return text
  const sentence = document.createElement('span')
  parts.forEach((part, index) => {
    if (index % 2 === 0) return sentence.append(part)
    const unit = document.createElement('span')
    unit.className = 'readout-unit'
    unit.textContent = part
    sentence.append(unit)
  })
  return sentence
}

export function createReadout(label: Text): {
  el: HTMLElement
  set(text: string, figure?: string): void
  refresh(): void
  /** Makes the output a live region: from now on every text set is announced. */
  announceChanges(): void
} {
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
  output.setAttribute('aria-live', 'off')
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
      if (output.textContent !== text) output.replaceChildren(reading(text))
    },
    refresh,
    announceChanges() {
      output.setAttribute('aria-live', 'polite')
    },
  }
}
