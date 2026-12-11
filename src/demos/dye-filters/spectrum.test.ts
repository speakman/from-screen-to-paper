import { expect, it } from 'vitest'
import { GRID_START, GRID_STEP, referenceLight } from '../../colour/spectral'
import { paper, paperBlack, paperWhite } from '../../print/model'
import { filteredLight } from './spectrum'

const light = referenceLight()
const stock = paper('matte')
const at = (nm: number) => (nm - GRID_START) / GRID_STEP

it('cyan absorbs red much more strongly than blue', () => {
  const { incoming, remaining } = filteredLight(stock, [1, 0, 0])
  expect(remaining[at(640)]! / incoming[at(640)]!).toBeLessThan(0.15)
  expect(remaining[at(450)]! / incoming[at(450)]!).toBeGreaterThan(0.6)
})

it('goes from the modelled bare paper to the modelled full black', () => {
  expect(filteredLight(stock, [0, 0, 0]).xyz).toEqual(paperWhite(stock, light))
  expect(filteredLight(stock, [1, 1, 1]).xyz).toEqual(paperBlack(stock, light))
})
