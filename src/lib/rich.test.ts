import { describe, expect, it } from 'vitest'
import { countWords, renderRich, strayMarkup, termIds } from './rich'

const sample = 'Ett [[paper-white|vitt papper]] här'

describe('countWords', () => {
  it('counts the visible words of a marked term', () => {
    expect(countWords(sample)).toBe(4)
  })

  it('ignores punctuation that stands alone and extra whitespace', () => {
    expect(countWords('  Ljus – och\n\nfärg.  ')).toBe(3)
  })
})

describe('termIds', () => {
  it('lists the marked term ids', () => {
    expect(termIds(sample)).toEqual(['paper-white'])
    expect(termIds('[[a|x]] och [[b|y]]')).toEqual(['a', 'b'])
  })
})

describe('strayMarkup', () => {
  it('finds brackets that do not form a term', () => {
    expect(strayMarkup(sample)).toBe(false)
    expect(strayMarkup('ett [[paper-white]] här')).toBe(true)
  })
})

describe('renderRich', () => {
  it('escapes HTML', () => {
    expect(renderRich('<b>', 'sv')).toContain('&lt;b&gt;')
  })

  it('renders a term as a button that names the term and the language', () => {
    expect(renderRich(sample, 'sv')).toBe(
      '<p>Ett <button type="button" class="term" data-term="paper-white" data-l-term="sv">vitt papper</button> här</p>',
    )
  })

  it('splits paragraphs on blank lines', () => {
    expect(renderRich('One\nline.\n\nTwo.', 'en')).toBe('<p>One line.</p><p>Two.</p>')
  })
})
