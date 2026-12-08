import { describe, expect, it } from 'vitest'
import { bradford, WHITE_D50, WHITE_D65 } from './adapt'
import { mul, mulMat } from './spaces'

describe('Bradford adaptation', () => {
  it('maps the source white onto the destination white', () => {
    const d50 = mul(bradford(WHITE_D65, WHITE_D50), WHITE_D65)
    d50.forEach((v, i) => expect(v).toBeCloseTo(WHITE_D50[i], 6))
  })

  it('is undone by the reverse adaptation', () => {
    const round = mulMat(bradford(WHITE_D50, WHITE_D65), bradford(WHITE_D65, WHITE_D50))
    round.forEach((v, i) => expect(v).toBeCloseTo([1, 0, 0, 0, 1, 0, 0, 0, 1][i], 12))
  })
})
