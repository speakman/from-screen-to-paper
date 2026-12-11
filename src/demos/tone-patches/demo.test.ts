import { expect, it } from 'vitest'
import { patchValue } from './demo'

it('uses exact four-level steps outward from black or white', () => {
  const indices = Array.from({ length: 9 }, (_, i) => i)
  expect(indices.map(i => patchValue(false, i))).toEqual([0, 4, 8, 12, 16, 20, 24, 28, 32])
  expect(indices.map(i => patchValue(true, i))).toEqual([255, 251, 247, 243, 239, 235, 231, 227, 223])
})
