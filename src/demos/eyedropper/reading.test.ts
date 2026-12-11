import { expect, it } from 'vitest'
import { rgbReading } from './reading'

it('reports equal values as neutral', () => {
  expect(rgbReading([120 / 255, 120 / 255, 120 / 255])).toEqual({ channels: [120, 120, 120], dominant: 'neutral' })
})

it('names the largest encoded channel without using a displayed colour', () => {
  expect(rgbReading([130 / 255, 120 / 255, 110 / 255])).toEqual({ channels: [130, 120, 110], dominant: 'red' })
})

it('names two channels when they tie above the third', () => {
  expect(rgbReading([70 / 255, 130 / 255, 130 / 255]).dominant).toBe('green-blue')
})
