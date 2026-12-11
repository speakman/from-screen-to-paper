import { expect, test } from 'vitest'
import { hatchGamutWarning } from './mask'

test('hatches blue beyond glossy paper and leaves the in-gamut grey block alone', () => {
  const width = 60
  const height = 30
  const encoded = Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) =>
    ([0, 0, 255, 255, 128, 128, 128, 255])[(i % (width * 4)) < width * 2 ? i % 4 : 4 + i % 4]!,
  )
  const original = encoded.slice()
  const { pixels, marked } = hatchGamutWarning({ width, height, encoded }, 'glossy')
  expect(marked).toBe(width * height / 2)
  expect(Array.from(pixels.slice(0, 4))).toEqual([26, 26, 26, 255])
  expect(Array.from(pixels.slice(4, 8))).toEqual([0, 0, 255, 255])
  expect(Array.from(pixels.slice(120, 124))).toEqual([128, 128, 128, 255])
  expect(encoded).toEqual(original)
})
