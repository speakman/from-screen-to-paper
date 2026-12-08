// The only markup in content text: `[[term-id|visible words]]` marks a term,
// so that each language can inflect it freely, and a blank line separates
// paragraphs. Everything else is plain text.

const TERM = /\[\[([^\]|]+)\|([^\]]+)\]\]/g

/** Number of words a reader sees; a marked term counts as its visible words. */
export function countWords(text: string): number {
  const visible = text.replace(TERM, (_, _id: string, words: string) => words)
  return visible.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length
}

/** Ids of the terms marked in the text, in order of appearance. */
export function termIds(text: string): string[] {
  return [...text.matchAll(TERM)].map((match) => match[1].trim())
}

/** Text left over as markup once every well-formed term is removed, if any. */
export function strayMarkup(text: string): boolean {
  const rest = text.replace(TERM, '')
  return rest.includes('[[') || rest.includes(']]')
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/** HTML for a text: paragraphs in `<p>`, terms as buttons that open their definition. */
export function renderRich(text: string, lang: 'sv' | 'en'): string {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => {
      let html = ''
      let last = 0
      for (const match of paragraph.matchAll(TERM)) {
        html += escapeHtml(paragraph.slice(last, match.index))
        const id = escapeHtml(match[1].trim())
        html += `<button type="button" class="term" data-term="${id}" data-l-term="${lang}">${escapeHtml(match[2])}</button>`
        last = match.index + match[0].length
      }
      html += escapeHtml(paragraph.slice(last))
      return `<p>${html.replace(/\s+/g, ' ').trim()}</p>`
    })
    .join('')
}
