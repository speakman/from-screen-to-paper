import { expect, it } from 'vitest'
import { D65_XY } from '../../colour/spaces'
import { lightXy, sheetRgb } from '../../ui/illuminant-sheet'

it('matches screen white exactly at D65 and separates warm from cool on either side', () => {
  expect(lightXy(6504)).toEqual(D65_XY)
  const atWhite = sheetRgb(6504)
  expect(Math.max(...atWhite) - Math.min(...atWhite)).toBeLessThan(1 / 255)
  const warm = sheetRgb(2700)
  expect(warm[0]).toBeGreaterThan(warm[1])
  expect(warm[1]).toBeGreaterThan(warm[2])
  const cool = sheetRgb(10000)
  expect(cool[2]).toBeGreaterThan(cool[0])
})
