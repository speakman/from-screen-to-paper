import { expect, test } from 'vitest'
import { coneResponse } from './demo'

test('different wavelengths favour different cones', () => {
  const [l450, m450, s450] = coneResponse(450)
  expect(s450).toBeGreaterThan(Math.max(l450, m450))
  const [l540, m540, s540] = coneResponse(540)
  expect(m540).toBeGreaterThanOrEqual(l540)
  expect(l540).toBeGreaterThan(s540)
  const [l620, m620, s620] = coneResponse(620)
  expect(l620).toBeGreaterThan(Math.max(m620, s620))
})
