import { expect, it } from 'vitest'
import { srgbDecode } from '../../colour/transfer'
import { exposure, histogram, toneBand, warnings } from '../histogram-pixels'

const generated = Uint8ClampedArray.from([
  0, 0, 0, 255, 10, 10, 10, 255, 10, 10, 10, 255,
  60, 60, 60, 255, 255, 255, 255, 255, 255, 254, 255, 255, 1, 0, 0, 255,
])

it('counts all 256 bins from encoded pixels', () => {
  const tones = histogram(generated, exposure(0).bytes)
  expect(tones.bins).toHaveLength(256)
  expect(tones.bins[10]).toBe(2)
  expect(tones.bins[60]).toBe(1)
  expect(tones.bins.reduce((sum, n) => sum + n, 0)).toBe(7)
  expect(toneBand(10, 10, 10)).toBe(10)
})

it('doubles every unclipped linear value at one stop', () => {
  const table = exposure(1)
  for (let i = 0; i <= 187; i++) expect(table.linear[i]).toBe(srgbDecode(i / 255) * 2)
  expect(table.linear[255]).toBe(1)
})

it('warns only when all output channels are at a clipping endpoint', () => {
  expect(warnings(255, 255, 255)).toBe('white')
  expect(warnings(0, 0, 0)).toBe('black')
  expect(warnings(255, 254, 255)).toBeUndefined()
  expect(warnings(1, 0, 0)).toBeUndefined()
  const tones = histogram(generated, exposure(0).bytes)
  expect([tones.blocked, tones.blown]).toEqual([1, 1])
})
