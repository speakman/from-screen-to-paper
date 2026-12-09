import { describe, expect, it } from 'vitest'
import { fill } from './fill'

describe('fill', () => {
  it('replaces each placeholder in both languages, with one value or one per language', () => {
    const text = { sv: '{n} av {m}: {title}', en: '{n} of {m}: {title}' }
    expect(fill(text, { n: 2, m: '3', title: { sv: 'Två', en: 'Two' } })).toEqual({ sv: '2 av 3: Två', en: '2 of 3: Two' })
  })

  it('leaves a placeholder without a value, and inserts replacement patterns literally', () => {
    expect(fill({ sv: '{a} {b}', en: '{a} {b}' }, { a: '$& $1' })).toEqual({ sv: '$& $1 {b}', en: '$& $1 {b}' })
  })
})
