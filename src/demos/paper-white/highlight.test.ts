import { expect, it } from 'vitest'
import { referenceLight } from '../../colour/spectral'
import { paper, paperWhite } from '../../print/model'
import { highlight } from './highlight'

it('has the paper white at zero dye and never exceeds it as dye is added', () => {
  const reference = paper('glossy')
  for (const tilt of [-0.08, 0, 0.08]) {
    const tinted = { ...reference, base: { ...reference.base, tilt } }
    const white = paperWhite(tinted, referenceLight())
    expect(highlight(tinted, 0)).toEqual(white)
    for (const amount of [0.01, 0.1, 0.5, 1]) {
      highlight(tinted, amount).forEach((value, i) => expect(value).toBeLessThanOrEqual(white[i]!))
    }
  }
})
