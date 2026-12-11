import { expect, it } from 'vitest'
import { referenceLight } from '../../colour/spectral'
import { paper, printXyz } from '../../print/model'
import { litPrint } from './light'

it('scales a modelled print in linear light and gives black with the lamp off', () => {
  const stock = paper('glossy')
  const xyz = printXyz(stock, [0.2, 0.4, 0.6], referenceLight())
  const full = litPrint(stock, xyz, 1)
  expect(full[0]).toBeGreaterThan(0)
  expect(litPrint(stock, xyz, 0.25)).toEqual(full.map((channel) => channel * 0.25))
  expect(litPrint(stock, xyz, 0)).toEqual([0, 0, 0])
})
