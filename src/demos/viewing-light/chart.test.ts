import { expect, it } from 'vitest'
import { WHITE_D65 } from '../../colour/adapt'
import { labToLch, xyzToLab } from '../../colour/lab'
import { mul, SRGB_TO_XYZ } from '../../colour/spaces'
import { paper } from '../../print/model'
import { chartColours, lamps } from './chart'

const stock = paper('glossy')
it('lamp adaptation makes the perfect reference neutral, keeping the actual paper tint', () => {
  for (const id of lamps) {
    const patches = chartColours(stock, id, 'lamp')
    const white = patches.reference
    expect(Math.max(...white) - Math.min(...white)).toBeLessThan(1 / 255)
    expect(patches.paper).not.toEqual(white)
  }
})

it('makes the reference warm against screen white at 2700 K without clipping', () => {
  const patches = chartColours(stock, 'warm', 'screen')
  const [r, g, b] = patches.reference
  expect(r).toBeGreaterThan(g)
  expect(g).toBeGreaterThan(b)
  expect(Object.values(patches).flat().every((value) => value >= 0 && value <= 1)).toBe(true)
})

it('renders less blue chroma under the warm lamp than under the reference light', () => {
  const chroma = (id: 'warm' | 'reference') =>
    labToLch(xyzToLab(mul(SRGB_TO_XYZ, chartColours(stock, id, 'lamp').blue), WHITE_D65))[1]
  expect(chroma('warm')).toBeLessThan(chroma('reference'))
})
