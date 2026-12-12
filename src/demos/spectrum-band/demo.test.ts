import { expect, test } from 'vitest'
import { spectrumRgb } from '../../ui/chromaticity'

test('the patch moves between yellow and blue with wavelength', () => {
  const [r, g, b] = spectrumRgb(580)
  expect(r).toBeGreaterThanOrEqual(g)
  expect(g).toBeGreaterThan(b)
  const [r2, g2, b2] = spectrumRgb(470)
  expect(b2).toBeGreaterThan(Math.max(r2, g2))
})

test('the CIE violet and deep-red endpoints project to the blue and red sRGB primaries', () => {
  expect(spectrumRgb(380)).toEqual([0, 0, 255])
  expect(spectrumRgb(640)).toEqual([255, 0, 0])
  expect(spectrumRgb(700)).toEqual([255, 0, 0])
})
