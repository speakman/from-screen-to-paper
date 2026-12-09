// A quiet line under the stage, for what a demonstration assumes: the
// conditions of a test, a value taken as given, "at least this bright". It is
// shown in secondary text with a small information mark; hide it with `el.hidden`.
// With `link`, a link to another page follows the text, as a target of full size.
import type { Text } from './text'

export interface NoteLink {
  href: string
  label: Text
}

export function createNote(text: Text, link?: NoteLink): { el: HTMLParagraphElement; refresh(): void } {
  const el = document.createElement('p')
  el.className = 'note'
  const words = document.createElement('span')
  el.append(words)

  let anchor: HTMLAnchorElement | undefined
  let anchorLabel: HTMLSpanElement | undefined
  if (link) {
    anchor = document.createElement('a')
    anchor.className = 'note-link'
    anchor.href = link.href
    anchorLabel = document.createElement('span')
    const chevron = document.createElement('span')
    chevron.className = 'chevron'
    chevron.setAttribute('aria-hidden', 'true')
    anchor.append(anchorLabel, chevron)
    el.append(anchor)
  }

  const refresh = (): void => {
    words.textContent = text()
    if (anchorLabel && link) anchorLabel.textContent = link.label()
  }
  refresh()

  return { el, refresh }
}
