import { expect, test } from 'vitest'
import { lightPercent } from './demo'

test.each([[0, 0], [128, 22], [188, 50], [255, 100]])('code %i gives %i per cent light', (code, expected) => {
  expect(lightPercent(code)).toBe(expected)
})
