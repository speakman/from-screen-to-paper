import { expect, test } from 'vitest'
import { spectrumRgb } from './demo'

test('the patch moves between yellow and blue with wavelength', () => {
  const [r, g, b] = spectrumRgb(580)
  expect(r).toBeGreaterThanOrEqual(g)
  expect(g).toBeGreaterThan(b)
  const [r2, g2, b2] = spectrumRgb(470)
  expect(b2).toBeGreaterThan(Math.max(r2, g2))
})
