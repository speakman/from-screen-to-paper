// A quiet line under the stage, for what a demonstration assumes: the
// conditions of a test, a value taken as given, "at least this bright". It is
// shown in secondary text with a small information mark; hide it with `el.hidden`.
import type { Text } from './text'

export function createNote(text: Text): { el: HTMLParagraphElement; refresh(): void } {
  const el = document.createElement('p')
  el.className = 'note'

  const refresh = (): void => {
    el.textContent = text()
  }
  refresh()

  return { el, refresh }
}
