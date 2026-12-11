import { describe, expect, it } from 'vitest'
import { fill, PLACEHOLDER } from './fill'

describe('PLACEHOLDER', () => {
  it('matches a name in braces without spaces or braces, and gives the name', () => {
    const names = (text: string) => [...text.matchAll(PLACEHOLDER)].map((match) => match[1])
    expect(names('{n} of {paper-name}, {a.b}')).toEqual(['n', 'paper-name', 'a.b'])
    expect(names('{} {a b} {{x}}')).toEqual(['x'])
  })
})

describe('fill', () => {
  it('replaces each placeholder in both languages, with one value or one per language', () => {
    const text = { sv: '{n} av {m}: {title}', en: '{n} of {m}: {title}' }
    expect(fill(text, { n: 2, m: '3', title: { sv: 'Två', en: 'Two' } })).toEqual({ sv: '2 av 3: Två', en: '2 of 3: Two' })
  })

  it('fills every placeholder the content check and the host know, such as a kebab-case name', () => {
    expect(fill({ sv: '{step-title}', en: '{step-title}' }, { 'step-title': 'X' })).toEqual({ sv: 'X', en: 'X' })
  })

  it('leaves a placeholder without a value, and inserts replacement patterns literally', () => {
    expect(fill({ sv: '{a} {b}', en: '{a} {b}' }, { a: '$& $1' })).toEqual({ sv: '$& $1 {b}', en: '$& $1 {b}' })
  })
})
