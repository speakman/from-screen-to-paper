import { expect, it } from 'vitest'
import { WHITE_D65 } from '../../colour/adapt'
import { xyzToLab } from '../../colour/lab'
import { mul, SRGB_TO_XYZ } from '../../colour/spaces'
import { srgbDecode } from '../../colour/transfer'
import { toneScaled } from '../../print/mapping'
import { histogram } from '../histogram/pixels'
import { liftTable, shadowLimit } from './shadows'

const generated = Uint8ClampedArray.from([10, 10, 10, 255, 60, 60, 60, 255])

it('finds the highest grey less than 3 L* above matte black', () => {
  const edge = shadowLimit('matte', 3)
  expect(edge).toBe(28)
  const paperBlack = toneScaled('matte', 0, 0, 0)[0]
  expect(paperBlack).toBeCloseTo(24.6, 1)
  expect(toneScaled('matte', edge / 255, edge / 255, edge / 255)[0] - paperBlack).toBeLessThan(3)
  const screenLinear = srgbDecode(edge / 255)
  const screen = xyzToLab(mul(SRGB_TO_XYZ, [screenLinear, screenLinear, screenLinear]), WHITE_D65)[0]
  expect(screen).toBeGreaterThan(7)
})

it('moves the dark test pixels out of the near-black band at full lift', () => {
  const totalBelow = (lift: number) => histogram(generated, liftTable(lift)).bins.slice(0, 29).reduce((sum, n) => sum + n, 0)
  expect(totalBelow(0)).toBe(1)
  expect(totalBelow(1)).toBe(0)
})
