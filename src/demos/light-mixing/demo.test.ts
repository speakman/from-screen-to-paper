import { expect, test } from 'vitest'
import { discColour } from './demo'

test('overlapping red and green give yellow and all three give white', () => {
  expect(discColour([255, 255, 0], 3, 1)).toEqual([255, 255, 0])
  expect(discColour([255, 255, 255], 7, 1)).toEqual([255, 255, 255])
})

test('half screen brightness scales linear light and leaves file values intact', () => {
  const file: [number, number, number] = [200, 100, 50]
  expect(discColour(file, 7, 0.5)[0]).toBe(146)
  expect(file[0]).toBe(200)
})
