import { expect, it } from 'vitest'
import { referenceLight } from '../../colour/spectral'
import { paper, paperBlack, paperWhite } from '../../print/model'
import { densityReading } from './density'

it('reports reflected luminance and its logarithmic density at full dye', () => {
  const stock = paper('glossy')
  const light = referenceLight()
  const white = paperWhite(stock, light)[1]
  const black = paperBlack(stock, light)[1]
  expect(densityReading(stock, 0).reflectance).toBeCloseTo(white)
  const reading = densityReading(stock, 1)
  expect(reading.reflectance).toBeCloseTo(black, 8)
  expect(reading.reflectance).toBeGreaterThan(0)
  expect(reading.density).toBeCloseTo(-Math.log10(black), 8)
})
